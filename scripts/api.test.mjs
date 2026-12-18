// Prüft die Normalisierung der öffentlichen API, die release.sh gegen api/xiri-ng.d.txt vergleicht.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { missing, normalize } from './api.mjs';

const dts = `import * as i0 from "@angular/core";
/** Kommentar */
export declare class XiriFoo {
  private http;
  readonly label: i0.InputSignal<string>;
  // Zeilenkommentar
  load(url: string): void;
  static ɵfac: i0.ɵɵFactoryDeclaration<XiriFoo, never>;
}
export declare class XiriBar {
  load(url: string): void;
}
export type { XiriA, XiriB };
//# sourceMappingURL=x.d.ts.map`;

test( 'Member tragen ihre Deklaration, Rauschen fällt weg', () => {
	assert.deepEqual( normalize( dts ), [
		'export declare class XiriBar {',
		'export declare class XiriBar { :: load(url: string): void;',
		'export declare class XiriFoo {',
		'export declare class XiriFoo { :: load(url: string): void;',
		'export declare class XiriFoo { :: readonly label: i0.InputSignal<string>;',
		'export type { XiriA }',
		'export type { XiriB }',
	] );
} );

test( 'Kommentare und Reihenfolge ändern nichts', () => {
	const umgestellt = dts.replace( '/** Kommentar */', '/** anders */' ).replace( 'XiriA, XiriB', 'XiriB, XiriA' );
	assert.deepEqual( normalize( umgestellt ), normalize( dts ) );
} );

test( 'fehlende Zeilen: entfernter Member, nicht hinzugefügter', () => {
	const alt = normalize( dts );
	const neu = normalize( dts.replace( '  load(url: string): void;\n  static', '  static' ).replace( '}\nexport type', '  extra(): void;\n}\nexport type' ) );
	assert.deepEqual( missing( alt, neu ), [ 'export declare class XiriFoo { :: load(url: string): void;' ] );
} );

test( 'Reihenfolge abgeleiteter String-Unions ändert nichts', () => {
	const a = 'export declare class X {\n  mode: Signal<"vertical" | "horizontal">;\n}';
	assert.deepEqual( normalize( a ), normalize( a.replace( '"vertical" | "horizontal"', '"horizontal" | "vertical"' ) ) );
} );
