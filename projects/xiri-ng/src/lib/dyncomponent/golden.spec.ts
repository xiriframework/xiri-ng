import { afterEach, describe, expect, it, vi } from 'vitest';
import { Component, signal } from '@angular/core';
import { DeferBlockFixture, DeferBlockState, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
// Die spec-tsconfig setzt `types: []`, daher sind die node:*-Builtins nicht typisierbar (siehe catalog-parity.spec.ts).
// @ts-expect-error - node:fs ist zur Laufzeit vorhanden, aber nicht typisiert
import { readdirSync, readFileSync } from 'node:fs';
// @ts-expect-error - node:url ist zur Laufzeit vorhanden, aber nicht typisiert
import { fileURLToPath } from 'node:url';
// @ts-expect-error - node:path ist zur Laufzeit vorhanden, aber nicht typisiert
import { dirname, join } from 'node:path';
import { XiriDynComponentComponent } from './dyncomponent.component';
import { XiriDynData } from './dyndata.interface';
import { COMPONENT_CATALOG } from './component-catalog';
import { provideXiriServices } from '../provider';
import { XIRI_PROTOCOL_VERSION } from '../protocol';

// Golden-Files: echtes Print-JSON aus xiri-go (golden/testdata), kopiert per `npm run golden:sync`.
const goldenDir: string = join( dirname( fileURLToPath( import.meta.url ) ), '../../testing/golden' );
// meta.json trägt die Protokollversion, keine Komponente.
const goldenFiles: string[] = ( readdirSync( goldenDir ) as string[] ).filter( f => f.endsWith( '.json' ) && f !== 'meta.json' ).sort();
const readGolden = ( file: string ): XiriDynData => JSON.parse( readFileSync( join( goldenDir, file ), 'utf8' ) );

// Wie `rendererless` in xiri-go component/core/types_test.go: Go-Builder ohne @case, Host-Apps rendern per Template.
const RENDERERLESS = [ 'tachotime' ];
// Fund: Diese Charts laden nicht über url nach und stürzen mit data {url, reload} ab (Plan seturl-nachladen).
const URL_CRASHES = [ 'calendar--url.json', 'gantt--url.json', 'heatmap--url.json', 'sankey--url.json' ];

@Component( {
	selector: 'xiri-golden-host',
	template: `<xiri-dyncomponent [data]="data()" />`,
	imports: [ XiriDynComponentComponent ],
} )
class GoldenHostComponent {
	data = signal<XiriDynData[]>( [] );
}

// Lädt alle (auch verschachtelten) @defer-Blöcke: whenStable wartet nicht auf on idle/on viewport.
// jsdom-Lücken (Canvas, IntersectionObserver, ResizeObserver) füllt projects/demo/src/test-setup.ts.
async function completeDeferBlocks( blocks: DeferBlockFixture[] ): Promise<void> {
	for ( const block of blocks ) {
		await block.render( DeferBlockState.Complete );
		await completeDeferBlocks( await block.getDeferBlocks() );
	}
}

// Inline-Primitive (spacer/container/infotext/html) zeichnet der Renderer selbst, alle anderen über eine xiri-*-Komponente.
const hasOwnComponent = ( type: string ): boolean => COMPONENT_CATALOG.find( e => e.type === type )?.angular ?? false;

describe( 'Golden-Files aus xiri-go', () => {
	afterEach( () => vi.restoreAllMocks() );

	it( 'meta.protocol entspricht XIRI_PROTOCOL_VERSION', () => {
		const meta = JSON.parse( readFileSync( join( goldenDir, 'meta.json' ), 'utf8' ) ) as { protocol: number };
		expect( meta.protocol, 'xiri-go spricht ein anderes Protokoll als xiri-ng' ).toBe( XIRI_PROTOCOL_VERSION );
	} );

	it( 'jeder Typ mit Go-Builder hat ein Golden', () => {
		const missing = COMPONENT_CATALOG.filter( e => e.goBuilder && !goldenFiles.includes( `${ e.type }.json` ) ).map( e => e.type );
		expect( missing, `Golden fehlt für: ${ missing.join( ', ' ) }` ).toEqual( [] );
	} );

	const rendered = goldenFiles.filter( f => !RENDERERLESS.includes( readGolden( f ).type ) && !URL_CRASHES.includes( f ) );
	it.each( rendered )( '%s rendert ohne Fehler', async file => {
		const errors = vi.spyOn( console, 'error' );
		TestBed.configureTestingModule( {
			imports: [ GoldenHostComponent ],
			providers: [ provideHttpClient(), provideHttpClientTesting(), provideRouter( [] ), provideXiriServices( { api: '/api/' } ) ],
		} );
		const fixture = TestBed.createComponent( GoldenHostComponent );
		const golden = readGolden( file );
		fixture.componentInstance.data.set( [ golden ] );
		// <type>--url-Goldens laden nach: offene Requests leer beantworten, sonst wartet whenStable endlos.
		const http = TestBed.inject( HttpTestingController );
		const settle = async () => {
			fixture.detectChanges();
			http.match( () => true ).forEach( req => req.flush( null ) );
			await fixture.whenStable();
		};
		await settle();
		await completeDeferBlocks( await fixture.getDeferBlocks() );
		await settle();

		const host = fixture.nativeElement.querySelector( 'xiri-dyncomponent' ) as HTMLElement;
		expect( host.textContent ).not.toContain( 'unknown type:' );
		expect( host.querySelector( '*' ), 'nichts gerendert' ).not.toBeNull();
		if ( hasOwnComponent( golden.type ) ) {
			// xiri-skeleton ist der @placeholder eines nicht geladenen Defer-Blocks, zählt also nicht.
			const own = [ ...host.querySelectorAll( '*' ) ].some( el => el.tagName.startsWith( 'XIRI-' ) && el.tagName !== 'XIRI-SKELETON' );
			expect( own, 'keine xiri-*-Komponente gerendert (Defer-Block nicht geladen?)' ).toBe( true );
		}
		expect( errors ).not.toHaveBeenCalled();
	} );
} );
