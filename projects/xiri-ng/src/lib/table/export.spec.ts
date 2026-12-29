import { describe, it, expect } from 'vitest';
import { strFromU8, unzipSync } from 'fflate';
import { XiriTableField } from '../raw-table/tabefield.interface';
import { XiriTableRow } from './tree.service';
import { exportSheet, toCsv, toXlsx } from './export';

const fields: XiriTableField[] = [ { id: 'n', name: 'Name' }, { id: 'p', name: 'Preis', format: 'number' }, { id: 'b', name: 'Aktion', format: 'buttons' } ];
const rows: XiriTableRow[] = [
	{ n: 'Äpfel; rot', p: [ '1.234,5', 1234.5 ], b: [] },
	{ n: '=HYPERLINK("x")', p: [ '-2', -2 ], b: [] },
	{ n: null, p: null, b: [] },
];

describe( 'table export', () => {
	it( 'exportSheet: Kopf, Rohzahl, ohne Button-Spalte', () =>
		expect( exportSheet( fields, rows ) ).toEqual( [ [ 'Name', 'Preis' ], [ 'Äpfel; rot', 1234.5 ], [ '=HYPERLINK("x")', -2 ], [ null, null ] ] ) );

	it( 'exportSheet: Chips als Label, mehrere Werte mit Komma', () =>
		expect( exportSheet( [ { id: 'c', name: 'Tags', format: 'chips' }, { id: 't', name: 'Zeilen', format: 'text2' } ],
			[ { c: [ { label: 'rot' }, { label: 'neu' } ], t: [ 'a', 'b' ] } ] ) ).toEqual( [ [ 'Tags', 'Zeilen' ], [ 'rot, neu', 'a, b' ] ] ) );

	// OpenUI-Spalten mit Text und Zahlen haben kein format 'number'; eine echte Zahl bleibt trotzdem Zahl.
	it( 'exportSheet: Zahl in Textspalte bleibt Zahl, Text bleibt Text', () =>
		expect( toCsv( exportSheet( [ { id: 'x', name: 'X' } ], [ { x: -2 }, { x: '-1+2' } ] ), false ) )
			.toBe( '\uFEFF"X"\n-2\n"\'-1+2"\n' ) );

	it( 'toCsv: BOM, Semikolon, Quoting, Formelschutz, Dezimalkomma', () =>
		expect( toCsv( exportSheet( fields, rows ), true ) ).toBe( '\uFEFF"Name";"Preis"\n"Äpfel; rot";1234,5\n"\'=HYPERLINK(""x"")";-2\n;\n' ) );

	// Liest ein Programm "," als Trenner, darf aus einem Text keine ungeschützte Formel-Zelle werden.
	it( 'toCsv: Text immer gequotet, auch mit Komma oder Tab', () =>
		expect( toCsv( [ [ 'a,=1+1', 'b\t=2' ] ], false ) ).toBe( '\uFEFF"a,=1+1";"b\t=2"\n' ) );

	it( 'toCsv: Punkt ohne Komma-Locale, Zeilenumbruch gequotet', () =>
		expect( toCsv( [ [ 'a\nb', 1.5 ] ], false ) ).toBe( '\uFEFF"a\nb";1.5\n' ) );

	// Eine Zahl ist keine Formel: im CSV ohne sichtbares Apostroph, auch mit Tausenderpunkt.
	it( 'toCsv: Text mit reiner Zahl ungeschützt', () =>
		expect( toCsv( [ [ '-12,50', '-1.234,56', '+1234', '-1e5' ] ], true ) ).toBe( '\uFEFF"-12,50";"-1.234,56";"+1234";"\'-1e5"\n' ) );

	it( 'toCsv: einzelnes "-" als Platzhalter ungeschützt', () =>
		expect( toCsv( [ [ '-', '+', '--' ] ], true ) ).toBe( '\uFEFF"-";"\'+";"\'--"\n' ) );

	// Eine xlsx-Textzelle ist nie eine Formel; ein Apostroph stünde nur sichtbar im Wert.
	it( 'toXlsx: Zahl als Zahl, Text ohne Apostroph', async () => {
		const files = unzipSync( new Uint8Array( await ( await toXlsx( [ [ '-Preis' ], [ 3.5 ], [ '-x' ], [ '-12,50' ] ] ) ).arrayBuffer() ) );
		const xml = Object.entries( files ).filter( ( [ name ] ) => name.endsWith( '.xml' ) ).map( ( [ , data ] ) => strFromU8( data ) ).join();
		expect( xml ).toContain( '<v>3.5</v>' );
		expect( xml ).toContain( '-x' );
		expect( xml ).toContain( '-12,50' );
		expect( xml ).not.toContain( '\'-' );
	} );
} );
