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
  static ɵcmp: i0.ɵɵComponentDeclaration<XiriFoo, "xiri-foo", never, {
    "label": {
      "alias": "label";
      "required": true;
      "isSignal": true;
    };
    "hint": {
      "alias": "hint";
      "required": false;
      "isSignal": true;
    };
  }, {
    "changed": "changed";
  }, never, never, true, never>;
}
export declare class XiriBar {
  load(url: string): void;
}
export declare function xiriFn(a: string): number;
export type XiriMode = "a" | "b";
interface XiriA {
  x: string;
}
export type { XiriA, XiriB };
//# sourceMappingURL=x.d.ts.map`;

const gone = ( before, after ) => missing( normalize( before ), normalize( after ) );

test( 'Member tragen Art und Name ihrer Deklaration, Rauschen fällt weg', () => {
	assert.deepEqual( normalize( dts ), [
		'class XiriBar',
		'class XiriBar :: load(url: string): void;',
		'class XiriFoo',
		'class XiriFoo :: input "hint" alias "hint"',
		'class XiriFoo :: input "label" alias "label"',
		'class XiriFoo :: load(url: string): void;',
		'class XiriFoo :: output "changed"',
		'class XiriFoo :: readonly label: i0.InputSignal<string>;',
		'class XiriFoo :: required inputs [label]',
		'class XiriFoo :: selector "xiri-foo"',
		'export XiriA',
		'export XiriB',
		'export XiriBar',
		'export XiriFoo',
		'export XiriMode',
		'export xiriFn',
		'function xiriFn(a: string): number;',
		'interface XiriA',
		'interface XiriA :: x: string;',
		'type XiriMode = "a" | "b";',
	] );
} );

test( 'Kommentare und Reihenfolge ändern nichts', () => {
	const umgestellt = dts.replace( '/** Kommentar */', '/** anders */' ).replace( 'XiriA, XiriB', 'XiriB, XiriA' );
	assert.deepEqual( normalize( umgestellt ), normalize( dts ) );
} );

test( 'fehlende Zeilen: entfernter Member, nicht hinzugefügter', () => {
	const neu = dts.replace( '  load(url: string): void;\n  static', '  static' ).replace( '}\nexport declare function', '  extra(): void;\n}\nexport declare function' );
	assert.deepEqual( gone( dts, neu ), [ 'class XiriFoo :: load(url: string): void;' ] );
} );

test( 'Reihenfolge abgeleiteter String-Unions ändert nichts', () => {
	const a = 'export declare class X {\n  mode: Signal<"vertical" | "horizontal">;\n}';
	assert.deepEqual( normalize( a ), normalize( a.replace( '"vertical" | "horizontal"', '"horizontal" | "vertical"' ) ) );
} );

test( 'geänderter Selector, Alias oder entfernter Output fällt auf', () => {
	assert.deepEqual( gone( dts, dts.replace( '"xiri-foo"', '"xiri-bar"' ) ), [ 'class XiriFoo :: selector "xiri-foo"' ] );
	assert.deepEqual( gone( dts, dts.replace( '"alias": "hint"', '"alias": "tip"' ) ), [ 'class XiriFoo :: input "hint" alias "hint"' ] );
	assert.deepEqual( gone( dts, dts.replace( '    "changed": "changed";\n', '' ) ), [ 'class XiriFoo :: output "changed"' ] );
} );

test( 'neues Pflicht-Input fällt auf', () => {
	const neu = dts.replace( '"required": false', '"required": true' );
	assert.deepEqual( gone( dts, neu ), [ 'class XiriFoo :: required inputs [label]' ] );
} );

test( 'kompatible Kopfänderungen schlagen nicht an', () => {
	const neu = dts
		.replace( 'export declare class XiriBar {', 'export declare class XiriBar implements OnDestroy {' )
		.replace( 'interface XiriA {', 'export interface XiriA {' )
		.replace( 'XiriA, XiriB', 'XiriB' );
	assert.deepEqual( gone( dts, neu ), [] );
} );

test( 'geänderter Typ-Alias fällt auf', () => {
	assert.deepEqual( gone( dts, dts.replace( '"a" | "b"', '"a"' ) ), [ 'type XiriMode = "a" | "b";' ] );
} );

test( 'umbenannter Output-Alias fällt auf', () => {
	assert.deepEqual( gone( dts, dts.replace( '"changed": "changed"', '"changed": "change"' ) ), [ 'class XiriFoo :: output "changed"' ] );
} );

test( 'entferntes extends fällt auf, neues nicht', () => {
	const mit = dts.replace( 'export declare class XiriBar {', 'export declare class XiriBar extends XiriBase implements OnDestroy {' );
	assert.deepEqual( gone( mit, dts ), [ 'class XiriBar :: extends XiriBase' ] );
	assert.deepEqual( gone( dts, mit ), [] );
} );
