// Öffentliche API der gebauten Bibliothek als sortierte Zeilenliste (api/xiri-ng.d.txt).
// release.sh bricht ab, wenn Zeilen der committeten Liste fehlen und kein Major ansteht.
//   node scripts/api.mjs write   Liste aus dist/ neu schreiben
//   node scripts/api.mjs check   fehlende Zeilen ausgeben, Exit 1 wenn welche fehlen
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join( dirname( fileURLToPath( import.meta.url ) ), '..' );
export const apiPath = join( root, 'api/xiri-ng.d.txt' );

// ponytail: zeilenbasiert, je Member mit seiner Top-Level-Deklaration als Präfix. Grenze: Felder
// verschachtelter Objekttypen hängen nur an der äußeren Deklaration; ein neuer optionaler Parameter
// zählt als fehlende Zeile (dann bewusst `npm run api:update` committen).
export function normalize( dts ) {
	const lines = new Set();
	let decl = '';
	for ( const raw of dts.replace( /\/\*[\s\S]*?\*\//g, '' ).split( '\n' ) ) {
		// Abgeleitete String-Unions ordnet der Compiler nicht stabil.
		const line = raw.trim().replace( /"[^"]*"(?: \| "[^"]*")+/g, u => u.split( ' | ' ).sort().join( ' | ' ) );
		if ( !line || line.startsWith( '//' ) || line.startsWith( 'import ' ) || /^}[;,]?$/.test( line ) ) {
			continue;
		}
		if ( /^private\b|^static ɵ/.test( line ) ) {
			continue;
		}
		const list = line.match( /^export (type )?\{(.*)\};?$/ );
		if ( list ) {
			for ( const name of list[ 2 ].split( ',' ) ) {
				lines.add( `export ${ list[ 1 ] ?? '' }{ ${ name.trim() } }` );
			}
			continue;
		}
		if ( !/^\s/.test( raw ) ) {
			decl = line;
			lines.add( line );
		} else {
			lines.add( `${ decl } :: ${ line }` );
		}
	}
	return [ ...lines ].sort();
}

export function missing( before, after ) {
	const now = new Set( after );
	return before.filter( l => !now.has( l ) );
}

function built() {
	const dist = join( root, 'dist/xiri-ng' );
	const types = JSON.parse( readFileSync( join( dist, 'package.json' ), 'utf8' ) ).types;
	return normalize( readFileSync( join( dist, types ), 'utf8' ) );
}

if ( process.argv[ 1 ] === fileURLToPath( import.meta.url ) ) {
	const cmd = process.argv[ 2 ];
	if ( cmd === 'write' ) {
		writeFileSync( apiPath, built().join( '\n' ) + '\n' );
	} else if ( cmd === 'check' ) {
		const gone = missing( readFileSync( apiPath, 'utf8' ).split( '\n' ).filter( Boolean ), built() );
		if ( gone.length ) {
			console.error( `Öffentliche API verliert ${ gone.length } Zeile(n):\n${ gone.map( l => '  - ' + l ).join( '\n' ) }` );
			process.exit( 1 );
		}
	} else {
		console.error( 'usage: node scripts/api.mjs write|check' );
		process.exit( 2 );
	}
}
