// Erzeugt projects/xiri-ng/src/lib/generated/xiri-data.ts aus dem JSON Schema von xiri-go
// (kopiert per npm run golden:sync nach projects/xiri-ng/src/testing/xiri.schema.json).
// Je $defs-Eintrag ein Interface Xiri<Name>Data, dazu XIRI_DATA_KEYS (bekannte data-Keys je Komponententyp).
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { compile } from 'json-schema-to-typescript';

const root = join( dirname( fileURLToPath( import.meta.url ) ), '..' );
export const schemaPath = join( root, 'projects/xiri-ng/src/testing/xiri.schema.json' );
export const targetPath = join( root, 'projects/xiri-ng/src/lib/generated/xiri-data.ts' );

const pascal = name => name.split( /[-_]/ ).map( p => p[ 0 ].toUpperCase() + p.slice( 1 ) ).join( '' );
const interfaceName = name => `Xiri${ pascal( name ) }Data`;
// Kein Komponententyp, sondern das data-Feld einer Komponente mit SetURL.
const NOT_A_TYPE = [ 'lazy' ];
// Kind-Komponenten verweisen auf #/$defs/component; jeder $defs-Eintrag wird allein kompiliert, daher ein fester TS-Typ.
const childComponents = node => JSON.parse( JSON.stringify( node ), ( _, v ) =>
	v?.$ref === '#/$defs/component' ? { tsType: 'Record<string, unknown>' } : v );

export async function generate( schema ) {
	const defs = Object.entries( schema.$defs ?? {} ).filter( ( [ name ] ) => name !== 'component' )
		.sort( ( [ a ], [ b ] ) => a.localeCompare( b ) );
	const parts = [ '// GENERIERT von npm run schema:types – nicht von Hand ändern. Quelle: xiri-go schema/xiri.schema.json' ];
	for ( const [ name, def ] of defs ) {
		const ts = await compile( { ...childComponents( def ), title: interfaceName( name ) }, interfaceName( name ), {
			bannerComment: '',
			additionalProperties: false,
			format: true,
			style: { useTabs: true, singleQuote: true, printWidth: 140 },
		} );
		parts.push( ts.trim() );
	}
	const keys = defs.filter( ( [ name ] ) => !NOT_A_TYPE.includes( name ) )
		.map( ( [ name, def ] ) => {
			const key = /^[a-z]+$/.test( name ) ? name : `'${ name }'`;
			return `\t${ key }: [ ${ Object.keys( def.properties ?? {} ).map( k => `'${ k }'` ).join( ', ' ) } ],`;
		} );
	parts.push( `/** Bekannte data-Keys je Komponententyp; Basis der Dev-Warnung bei unbekannten Feldern. */
export const XIRI_DATA_KEYS: Readonly<Record<string, readonly string[]>> = {
${ keys.join( '\n' ) }
};` );
	const lazyKeys = Object.keys( schema.$defs?.lazy?.properties ?? {} ).map( k => `'${ k }'` ).join( ', ' );
	parts.push( `/** data-Keys einer Komponente mit SetURL (Daten werden nachgeladen). */
export const XIRI_LAZY_KEYS: readonly string[] = [ ${ lazyKeys } ];` );
	return parts.join( '\n\n' ) + '\n';
}

if ( process.argv[ 1 ] === fileURLToPath( import.meta.url ) ) {
	writeFileSync( targetPath, await generate( JSON.parse( readFileSync( schemaPath, 'utf8' ) ) ) );
	console.log( `geschrieben: ${ targetPath }` );
}
