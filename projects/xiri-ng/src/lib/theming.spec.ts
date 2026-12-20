import { describe, it, expect, beforeAll } from 'vitest';
import * as sass from 'sass';
// @ts-expect-error - node:fs ist zur Laufzeit vorhanden, aber nicht typisiert (spec-tsconfig setzt `types: []`)
import { readdirSync, readFileSync } from 'node:fs';

// WCAG contrast ratio of two CSS colours given as #rgb, #rrggbb or a few keywords.
function contrast( a: string, b: string ): number {
	const keywords: Record<string, string> = { white: '#ffffff', black: '#000000' };
	const luminance = ( color: string ) => {
		let hex = ( keywords[ color.trim() ] ?? color.trim() ).slice( 1 );
		if ( hex.length === 3 ) hex = [ ...hex ].map( c => c + c ).join( '' );
		const [ r, g, b ] = [ 0, 2, 4 ].map( i => parseInt( hex.slice( i, i + 2 ), 16 ) / 255 )
			.map( v => v <= 0.03928 ? v / 12.92 : ( ( v + 0.055 ) / 1.055 ) ** 2.4 );
		return 0.2126 * r + 0.7152 * g + 0.0722 * b;
	};
	const [ hi, lo ] = [ luminance( a ), luminance( b ) ].sort( ( x, y ) => y - x );
	return ( hi + 0.05 ) / ( lo + 0.05 );
}

/**
 * Compiles the library theme the way a consumer does. Nothing else covers this:
 * `ng build xiri-ng` ships material.scss as an asset without compiling it, so a
 * broken mixin would only surface in a consumer's build.
 */
describe( 'theming mixins', () => {
	let css: string;
	let root: string;
	let dark: string;

	beforeAll( () => {
		// loadPaths sind relativ zum CWD des Test-Runners (Repo-Root).
		const result = sass.compileString( `
			@use 'projects/xiri-ng/styles/material' as xirimat;
			@use '@angular/material' as mat;
			$l: xirimat.create-theme(mat.$azure-palette, mat.$magenta-palette, light, -1);
			$d: xirimat.create-theme(mat.$azure-palette, mat.$magenta-palette, dark, -1);
			@include xirimat.theming($l, #2892D9, #4CAF50);
			@include xirimat.theming-dark($d);
		`, { loadPaths: [ '.', 'node_modules' ] } );

		css = result.css;
		root = css.slice( css.indexOf( ':root {' ) );
		dark = css.slice( css.indexOf( '.dark-theme {' ) );
	}, 120_000 );

	it( 'writes the variables the components read', () => {
		// Each of these is read by a component; a missing one silently falls back.
		for ( const v of [ '--primary', '--surface', '--on-surface', '--on-surface-variant',
			'--outline-variant', '--error', '--surface-container',
			'--secondary-container', '--on-secondary-container' ] )
			expect( root, v ).toContain( `${ v }:` );
	} );

	it( 'gives warning its own colour instead of the error colour', () => {
		expect( css ).not.toMatch( /--color-warning:\s*var\(--error\)/ );
		expect( root ).toMatch( /--color-warning:\s*#B07700/i );
		expect( dark ).toMatch( /--color-warning:\s*#FFC94D/i );
	} );

	// Without these the error box and chat bubbles keep their light colours in dark mode.
	it( 'overrides the container pairs in dark mode', () => {
		for ( const v of [ '--primary-container', '--on-primary-container', '--error-container',
			'--on-error-container', '--on-success' ] ) {
			expect( root, v ).toMatch( new RegExp( `${ v }:` ) );
			expect( dark, v ).toMatch( new RegExp( `${ v }:` ) );
		}
		const light = root.match( /--error-container:\s*([^;]+);/ )?.[ 1 ];
		const darkVal = dark.match( /--error-container:\s*([^;]+);/ )?.[ 1 ];
		expect( darkVal ).toBeDefined();
		expect( darkVal ).not.toBe( light );
	} );

	it( 'emits both dark selectors, matching the classes XiriThemeService sets', () => {
		expect( css ).toContain( '@media (prefers-color-scheme: dark)' );
		// :where() keeps the auto selector at :root specificity, like .dark-theme — an app's own :root override
		// (included after the library) then wins in 'auto' exactly as in 'dark'.
		expect( css ).toContain( ':root:not(:where(.light-theme))' );
		expect( css ).toContain( '.dark-theme' );
	} );

	it( 'sets color-scheme so native controls follow', () => {
		expect( dark ).toContain( 'color-scheme: dark' );
	} );

	it( 'overrides the container variables in dark mode too', () => {
		// Without these the table header would inherit its light colours.
		for ( const v of [ '--surface', '--on-surface-variant', '--secondary-container',
			'--on-secondary-container', '--surface-container', '--sidenav-background' ] )
			expect( dark, v ).toContain( `${ v }:` );
	} );

	// M3 navigation: the active entry is a secondary-container pill, icons are neutral. The square indicator
	// (--mat-list-active-indicator-shape: 0) and the green --secondary icons are gone.
	it( 'styles the sidenav the M3 way', () => {
		expect( css ).not.toMatch( /--mat-list-active-indicator-shape:\s*0;/ );
		expect( css ).toMatch( /--xiri-sidenav-active-color:\s*var\(--secondary-container\)/ );
		expect( css ).toMatch( /--xiri-sidenav-icon-color:\s*var\(--on-surface-variant\)/ );
	} );

	// Der DOM-Test der Tabs beweist nur die Klasse; hier die ausgelieferte Regel samt Kind-Kombinator,
	// damit verschachtelte Tabs ihr Padding behalten.
	it( 'ships the no-padding rule for tab bodies with a child combinator', () => {
		expect( css ).toMatch( /\.mat-mdc-tab-body\.xiri-tab-no-padding > \.mat-mdc-tab-body-content \{\s*padding: 0;/ );
	} );

	// Material 22 liest nur --mat-snack-bar-*, und "Material Icons" ist kein Peer: beides fiel sonst still aus.
	it( 'styles the snackbar variants with tokens and a font Material 22 actually uses', () => {
		for ( const type of [ 'success', 'error', 'info', 'warning' ] ) {
			// matchAll: the shared animation rule also ends in ".xiri-snackbar-warning {".
			const block = [ ...css.matchAll( new RegExp( `\\.xiri-snackbar-${ type } \\{[^}]*\\}`, 'g' ) ) ].join( '' );
			expect( block, type ).toContain( '--mat-snack-bar-container-color:' );
			expect( block, type ).toContain( '--mat-snack-bar-supporting-text-color:' );
		}
		expect( css ).not.toContain( '--mdc-snackbar-' );
		expect( css ).not.toMatch( /font-family: "?Material Icons/ );
		expect( css ).toMatch( /\.mdc-snackbar__label::before \{[^}]*font-family: "Material Symbols Outlined"/ );
	} );

	// Form fields use subscriptSizing="dynamic" so long hints grow; a field without hint must still keep
	// the 20px the fixed subscript reserved, or every form row moves up. Rows cells (.cell) stay compact.
	it( 'reserves the former fixed subscript height for form fields without hint', () => {
		expect( css ).toMatch( /xiri-form-fields mat-form-field:not\(\.cell\) > \.mat-mdc-form-field-subscript-dynamic-size \{\s*min-height: 20px;/ );
	} );

	// M3: icon buttons are flat. The old grey disc with elevation (M2 mini-FAB look) is one token away.
	it( 'renders coloured icon buttons flat, without disc and shadow', () => {
		const block = css.match( /\.mat-mdc-icon-button\.mat-primary \{[^}]*\}/ )?.[ 0 ] ?? '';
		expect( block ).toContain( 'box-shadow: var(--xiri-icon-button-shadow, none)' );
		expect( block ).toContain( 'background-color: var(--xiri-icon-button-background-color, transparent)' );
		expect( block ).not.toContain( 'elevation-shadow-level-2' );
	} );

	// One surface language: outlined instead of shadowed; the old shadow is one token away.
	it( 'ships the outlined xiri-surface rule', () => {
		const block = css.match( /\.xiri-surface \{[^}]*\}/ )?.[ 0 ] ?? '';
		expect( block ).toContain( 'border: 1px solid var(--xiri-surface-border, var(--outline-variant))' );
		expect( block ).toContain( 'box-shadow: var(--xiri-surface-shadow, none)' );
		expect( block ).toContain( 'border-radius: var(--xiri-radius-lg)' );
		// M3 outlined cards sit on surface; Material's elevated default (surface-container-low) made headers look grey.
		expect( block ).toContain( 'background-color: var(--xiri-surface-background, var(--surface))' );
	} );

	// The declaration block of the first rule whose selector list contains `selector`.
	const rule = ( selector: string ) =>
		[ ...css.matchAll( /([^{}]+)\{([^}]*)\}/g ) ]
			.find( m => m[ 1 ].split( ',' ).some( s => s.trim() === selector ) )?.[ 2 ] ?? '';

	// Tags tonal like the status badge: tinted surface, theme text colour, works in light and dark.
	it( 'renders coloured display chips tonal instead of saturated', () => {
		const block = rule( '.xiri-chip-display.purple' );
		expect( block ).toContain( 'color-mix(in srgb,' );
		expect( block ).toContain( 'color: var(--on-surface)' );
	} );

	// Table chips and description-list badges share xiri-status' tokens; old colour names keep working.
	it( 'maps status colour names of chips and badges onto the status tokens', () => {
		const tones: Record<string, string> = {
			error: 'var(--error)', warn: 'var(--error)', red: 'var(--error)',
			warning: 'var(--color-warning)', yellow: 'var(--color-warning)', orange: 'var(--color-warning)',
			success: 'var(--color-success)', green: 'var(--color-success)',
			info: 'var(--color-info)', blue: 'var(--color-info)',
			neutral: 'var(--on-surface-variant', gray: 'var(--on-surface-variant'
		};
		for ( const [ name, token ] of Object.entries( tones ) )
			for ( const tag of [ '.xiri-chip-display', '.dl-badge' ] ) {
				const block = rule( `${ tag }.${ name }` );
				expect( block, `${ tag }.${ name }` ).toContain( `color-mix(in srgb, ${ token }` );
				expect( block, `${ tag }.${ name }` ).not.toMatch( /#[0-9a-f]{6}\s+14%/i );
			}
		expect( rule( '.dl-badge.gray' ) ).toContain( 'color: var(--on-surface-variant' );
		expect( rule( '.dl-badge.red' ) ).toContain( 'color: var(--on-surface)' );
	} );

	// Colours without status meaning keep their hue, tinted the same way.
	it( 'tints non-status colours of badges with their own hue', () => {
		expect( rule( '.dl-badge.primary' ) ).toContain( 'color-mix(in srgb, var(--primary) 14%, var(--surface))' );
		const white = rule( '.dl-badge.white' );
		expect( white ).toMatch( /background-color: (#fff|white)/i );
		expect( white ).not.toContain( 'color-mix' );
	} );

	// Material 22 reads --mat-chip-*; the old --mdc-chip-* names silently did nothing.
	it( 'colours form chips with tokens Material 22 reads', () => {
		expect( css ).not.toContain( '--mdc-chip-' );
		const block = css.match( /mat-chip-row\.chip-blue \{[^}]*\}/ )?.[ 0 ] ?? '';
		expect( block ).toContain( '--mat-chip-elevated-container-color:' );
		expect( block ).toContain( '--mat-chip-label-text-color:' );
	} );

	it( 'gives every snackbar variant at least 4.5:1 text contrast', () => {
		for ( const type of [ 'success', 'error', 'info', 'warning' ] ) {
			const block = [ ...css.matchAll( new RegExp( `\\.xiri-snackbar-${ type } \\{[^}]*\\}`, 'g' ) ) ].join( '' );
			const bg = block.match( /--mat-snack-bar-container-color:\s*([^;]+);/ )![ 1 ];
			const fg = block.match( /--mat-snack-bar-supporting-text-color:\s*([^;]+);/ )![ 1 ];
			expect( contrast( bg, fg ), type ).toBeGreaterThanOrEqual( 4.5 );
		}
	} );

	// Same hardening as .material-symbols-outlined: inherited tracking or text-transform would break the ligature into plain text.
	it( 'protects the snackbar icon ligature from inherited text styles', () => {
		const before = css.match( /\.mdc-snackbar__label::before \{[^}]*font-family: "Material Symbols Outlined"[^}]*\}/ )?.[ 0 ] ?? '';
		for ( const decl of [ 'letter-spacing: normal', 'text-transform: none', 'white-space: nowrap', 'direction: ltr' ] )
			expect( before, decl ).toContain( decl );
	} );

	// The label sits in the snackbar's aria-live region: without empty alt text the ligature name ("check_circle") is announced.
	it( 'hides the snackbar icon ligature from screen readers', () => {
		for ( const name of [ 'check_circle', 'error', 'info', 'warning' ] )
			expect( css, name ).toMatch( new RegExp( `content: "${ name }"\\s*/\\s*""` ) );
	} );

	// Success steht als Text auf hellen Flächen (Done, Dialog, Stat-Trend auf 10 % Tönung) und als Fläche unter --on-success.
	it( 'gives success at least 4.5:1 as text on white and under --on-success in light mode', () => {
		const success = root.match( /--color-success:\s*([^;]+);/ )![ 1 ];
		const onSuccess = root.match( /--on-success:\s*([^;]+);/ )![ 1 ];
		expect( contrast( success, 'white' ) ).toBeGreaterThanOrEqual( 4.5 );
		expect( contrast( success, onSuccess ) ).toBeGreaterThanOrEqual( 4.5 );
	} );

	it( 'gives the darkgray variant at least 4.5:1 against white', () => {
		const darkgray = css.match( /\.darkgray \{\s*color:\s*([^;]+);/ )![ 1 ];
		expect( contrast( darkgray, 'white' ) ).toBeGreaterThanOrEqual( 4.5 );
	} );

	// Die Fallbacks greifen ohne Theme; sie dürfen nicht hinter den Theme-Wert zurückfallen.
	it( 'uses an AA success colour as fallback in every component stylesheet', () => {
		const files = readdirSync( 'projects/xiri-ng/src/lib', { recursive: true, encoding: 'utf8' } ).filter( ( f: string ) => f.endsWith( '.scss' ) );
		const fallbacks = files.flatMap( ( f: string ) => [ ...readFileSync( `projects/xiri-ng/src/lib/${ f }`, 'utf8' )
			.matchAll( /var\(--color-success,\s*(#[0-9a-f]{3,6})\)/gi ) ].map( m => [ f, m[ 1 ] ] ) );
		expect( fallbacks.length ).toBeGreaterThan( 0 );
		for ( const [ file, color ] of fallbacks )
			expect( contrast( color, 'white' ), file ).toBeGreaterThanOrEqual( 4.5 );
	} );
} );
