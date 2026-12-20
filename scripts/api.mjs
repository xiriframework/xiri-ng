// Öffentliche API der gebauten Bibliothek als sortierte Zeilenliste (api/xiri-ng.d.txt).
// release.sh bricht ab, wenn Zeilen der committeten Liste fehlen und kein Major ansteht.
//   node scripts/api.mjs write   Liste aus dist/ neu schreiben
//   node scripts/api.mjs check   fehlende Zeilen ausgeben, Exit 1 wenn welche fehlen
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join( dirname( fileURLToPath( import.meta.url ) ), '..' );
export const apiPath = join( root, 'api/xiri-ng.d.txt' );

// ponytail: zeilenbasiert. Member tragen Art und Name ihrer Top-Level-Deklaration als Präfix, aus dem
// Angular-Block (static ɵcmp/ɵdir/ɵpipe) zählen Selector, Input-Aliase, Outputs und die Menge der
// Pflicht-Inputs. Grenzen: Felder verschachtelter Objekttypen hängen nur an der äußeren Deklaration,
// Generics im Kopf werden nicht verglichen; ein neuer optionaler Parameter zählt als fehlende Zeile
// (dann bewusst `npm run api:update` committen).
const DECL = /^(?:abstract )?(class|interface|enum|namespace|type|function|const|let) (\w+)/;

export function normalize( dts ) {
	const lines = new Set();
	let decl = '';
	let ng = null; // offener Angular-Block: { input, required }
	for ( const raw of dts.replace( /\/\*[\s\S]*?\*\//g, '' ).split( '\n' ) ) {
		// Abgeleitete String-Unions ordnet der Compiler nicht stabil.
		const line = raw.trim().replace( /"[^"]*"(?: \| "[^"]*")+/g, u => u.split( ' | ' ).sort().join( ' | ' ) );
		if ( ng ) {
			const input = line.match( /^"([^"]+)": \{$/ );
			const prop = line.match( /^"(alias|required)": (.+);$/ );
			// Outputs: "Property": "öffentlicher Name"; Templates binden den öffentlichen Namen.
			const output = line.match( /^"[^"]+": "([^"]*)";$/ );
			if ( input ) {
				ng.input = input[ 1 ];
			} else if ( prop?.[ 1 ] === 'alias' ) {
				lines.add( `${ decl } :: input "${ ng.input }" alias ${ prop[ 2 ] }` );
			} else if ( prop?.[ 2 ] === 'true' ) {
				ng.required.push( ng.input );
			} else if ( output && !prop ) {
				lines.add( `${ decl } :: output "${ output[ 1 ] }"` );
			}
			if ( line.endsWith( '>;' ) ) {
				lines.add( `${ decl } :: required inputs [${ ng.required.sort().join( ', ' ) }]` );
				ng = null;
			}
			continue;
		}
		if ( !line || line.startsWith( '//' ) || line.startsWith( 'import ' ) || /^}[;,]?$/.test( line ) ) {
			continue;
		}
		const block = line.match( /^static ɵ(cmp|dir|pipe): [^<]*<\w+, "([^"]*)"/ );
		if ( block ) {
			lines.add( `${ decl } :: selector "${ block[ 2 ] }"` );
			if ( block[ 1 ] !== 'pipe' ) {
				ng = { input: '', required: [] };
				if ( line.endsWith( '>;' ) ) {
					lines.add( `${ decl } :: required inputs []` );
					ng = null;
				}
			}
			continue;
		}
		if ( /^private\b|^static ɵ/.test( line ) ) {
			continue;
		}
		const list = line.match( /^export (?:type )?\{(.*)\};?$/ );
		if ( list ) {
			for ( const name of list[ 1 ].split( ',' ) ) {
				lines.add( `export ${ name.trim() }` );
			}
			continue;
		}
		if ( /^\s/.test( raw ) ) {
			lines.add( `${ decl } :: ${ line }` );
			continue;
		}
		const head = line.replace( /^export /, '' ).replace( /^declare /, '' );
		const m = head.match( DECL );
		if ( !m ) {
			lines.add( head );
			continue;
		}
		decl = `${ m[ 1 ] } ${ m[ 2 ] }`;
		if ( line.startsWith( 'export ' ) ) {
			lines.add( `export ${ m[ 2 ] }` );
		}
		// Klassen und Interfaces: Kopf ohne extends/implements, sonst schlägt jedes neue implements an. extends eigene
		// Zeile: Entfernen verliert geerbte API, Hinzufügen nicht.
		lines.add( /^(class|interface|enum|namespace)$/.test( m[ 1 ] ) ? decl : head );
		const base = /^(class|interface)$/.test( m[ 1 ] ) && head.match( / extends (.+?)(?: implements .*)? \{$/ );
		if ( base ) {
			lines.add( `${ decl } :: extends ${ base[ 1 ] }` );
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
