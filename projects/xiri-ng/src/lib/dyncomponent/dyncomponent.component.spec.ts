import { describe, it, expect, vi, beforeEach, afterAll, afterEach } from 'vitest';
import { TestBed, ComponentFixture } from '@angular/core/testing';
import { Component, signal, viewChild } from '@angular/core';
import { XiriDynComponentComponent } from './dyncomponent.component';
import { XiriDynData } from './dyndata.interface';
import { XiriDataService } from '../services/data.service';
import { XiriFormService } from '../services/form.service';
import { XiriSnackbarService } from '../services/snackbar.service';
import { XiriSessionStorageService } from '../services/sessionStorage.service';
import { of } from 'rxjs';
import { provideRouter } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';
import { XiriDownloadService } from '../services/download.service';
import { XiriResponseHandlerService } from '../services/response-handler.service';
import { injectGridStyles, removeGridStyles } from '../testing/grid-styles';

@Component( {
	selector: 'xiri-dyn-test-host',
	template: `<xiri-dyncomponent [data]="data()" [filterData]="filterData()" />`,
	imports: [ XiriDynComponentComponent ],
} )
class TestHostComponent {
	data = signal<XiriDynData[]>( [] );
	filterData = signal<Record<string, unknown> | null | undefined>( undefined );
	dynComponent = viewChild.required( XiriDynComponentComponent );
}

describe( 'XiriDynComponentComponent', () => {
	let fixture: ComponentFixture<TestHostComponent>;
	let host: TestHostComponent;
	let component: XiriDynComponentComponent;

	beforeEach( () => {
		TestBed.configureTestingModule( {
			imports: [ TestHostComponent ],
			providers: [
				{ provide: XiriDataService, useValue: { get: vi.fn().mockReturnValue( of( {} ) ), post: vi.fn().mockReturnValue( of( {} ) ), postDownload: vi.fn() } },
				{ provide: XiriFormService, useValue: { get: vi.fn().mockReturnValue( of( {} ) ), parse: vi.fn().mockReturnValue( {} ), loadState: vi.fn().mockImplementation( ( _: unknown, f: unknown ) => f ), saveState: vi.fn() } },
				{ provide: XiriSnackbarService, useValue: { error: vi.fn(), success: vi.fn(), handleResponse: vi.fn() } },
				{ provide: XiriSessionStorageService, useValue: { set: vi.fn(), getTimeout: vi.fn().mockReturnValue( null ) } },
			],
		} );

		fixture = TestBed.createComponent( TestHostComponent );
		host = fixture.componentInstance;
		fixture.detectChanges();
		component = host.dynComponent();
	} );

	it( 'should create', () => {
		expect( component ).toBeTruthy();
	} );

	describe( 'dataInt computed', () => {
		it( 'should return empty array for empty data', () => {
			host.data.set( [] );
			fixture.detectChanges();

			expect( component.dataInt() ).toEqual( [] );
		} );

		it( 'should return empty array for null data', () => {
			host.data.set( null as unknown as XiriDynData[] );
			fixture.detectChanges();

			expect( component.dataInt() ).toEqual( [] );
		} );

		it( 'should return empty array for undefined data', () => {
			host.data.set( undefined as unknown as XiriDynData[] );
			fixture.detectChanges();

			expect( component.dataInt() ).toEqual( [] );
		} );

		it( 'should assign random id to items without id', () => {
			host.data.set( [
				{ type: 'card', data: { title: 'Test' } },
			] );
			fixture.detectChanges();

			const result = component.dataInt();
			expect( result.length ).toBe( 1 );
			expect( result[ 0 ].id ).toBeDefined();
			expect( typeof result[ 0 ].id ).toBe( 'number' );
		} );

		it( 'should preserve existing id', () => {
			host.data.set( [
				{ id: 42, type: 'card', data: { title: 'Test' } },
			] );
			fixture.detectChanges();

			expect( component.dataInt()[ 0 ].id ).toBe( 42 );
		} );

		it( 'should handle multiple items', () => {
			host.data.set( [
				{ id: 1, type: 'card', data: {} },
				{ id: 2, type: 'table', data: {} },
				{ type: 'form', data: {} },
			] );
			fixture.detectChanges();

			const result = component.dataInt();
			expect( result.length ).toBe( 3 );
			expect( result[ 0 ].id ).toBe( 1 );
			expect( result[ 1 ].id ).toBe( 2 );
			expect( result[ 2 ].id ).toBeDefined();
		} );

		it( 'should wrap non-array data in array', () => {
			host.data.set( { type: 'card', data: {} } as unknown as XiriDynData[] );
			fixture.detectChanges();

			const result = component.dataInt();
			expect( Array.isArray( result ) ).toBe( true );
			expect( result.length ).toBe( 1 );
		} );

		it( 'should preserve all properties of data items', () => {
			host.data.set( [
				{ id: 1, type: 'card', data: { title: 'T' }, display: 'half', newRow: true },
			] );
			fixture.detectChanges();

			const item = component.dataInt()[ 0 ];
			expect( item.type ).toBe( 'card' );
			expect( ( item.data as { title: string } ).title ).toBe( 'T' );
			expect( item.display ).toBe( 'half' );
			expect( item.newRow ).toBe( true );
		} );
	} );

	describe( 'inputs', () => {
		it( 'should accept filterData input', () => {
			host.filterData.set( { key: 'value' } );
			fixture.detectChanges();

			expect( component.filterData() ).toEqual( { key: 'value' } );
		} );

		it( 'should default filterData to undefined', () => {
			expect( component.filterData() ).toBeUndefined();
		} );

		it( 'should accept null filterData', () => {
			host.filterData.set( null );
			fixture.detectChanges();

			expect( component.filterData() ).toBeNull();
		} );
	} );

	describe( 'reactivity', () => {
		it( 'should update dataInt when data changes', () => {
			host.data.set( [ { id: 1, type: 'card', data: {} } ] );
			fixture.detectChanges();
			expect( component.dataInt().length ).toBe( 1 );

			host.data.set( [
				{ id: 1, type: 'card', data: {} },
				{ id: 2, type: 'table', data: {} },
			] );
			fixture.detectChanges();
			expect( component.dataInt().length ).toBe( 2 );
		} );

		it( 'should handle data being cleared', () => {
			host.data.set( [ { id: 1, type: 'card', data: {} } ] );
			fixture.detectChanges();
			expect( component.dataInt().length ).toBe( 1 );

			host.data.set( [] );
			fixture.detectChanges();
			expect( component.dataInt().length ).toBe( 0 );
		} );
	} );

	describe( 'various component types', () => {
		it( 'should handle card type', () => {
			host.data.set( [ { type: 'card', data: { title: 'Card', content: 'Body' } } ] );
			fixture.detectChanges();
			expect( component.dataInt()[ 0 ].type ).toBe( 'card' );
		} );

		it( 'should handle table type', () => {
			host.data.set( [ { type: 'table', data: { fields: [], data: [] } } ] );
			fixture.detectChanges();
			expect( component.dataInt()[ 0 ].type ).toBe( 'table' );
		} );

		it( 'should handle form type', () => {
			host.data.set( [ { type: 'form', data: { url: '/form' } } ] );
			fixture.detectChanges();
			expect( component.dataInt()[ 0 ].type ).toBe( 'form' );
		} );

		it( 'should handle html type', () => {
			host.data.set( [ { type: 'html', data: '<p>Hello</p>' } ] );
			fixture.detectChanges();
			expect( component.dataInt()[ 0 ].type ).toBe( 'html' );
		} );

		it( 'should handle unknown type gracefully', () => {
			host.data.set( [ { type: 'unknown', data: {} } ] );
			fixture.detectChanges();
			expect( component.dataInt()[ 0 ].type ).toBe( 'unknown' );
		} );

		it( 'rendert Container-Kinder aus data.components', () => {
			host.data.set( [
				{ type: 'container', data: { components: [
					{ type: 'html', data: { html: '<p>KIND</p>' } },
				] } } as unknown as XiriDynData,
			] );
			fixture.detectChanges();

			const el = fixture.nativeElement as HTMLElement;
			expect( el.querySelector( '.html' ) ).toBeTruthy();
			expect( el.textContent ).toContain( 'KIND' );
			expect( el.textContent ).not.toContain( 'unknown type' );
		} );
	} );

	describe( 'resolveClass', () => {
		it( 'display überstimmt cols', () => {
			expect( component.resolveClass( { type: 'stat', display: 'xcol xcol-md-12', cols: 6 } ) ).toBe( 'xcol xcol-md-12' );
		} );

		it( 'cols wird gemappt, wenn kein display', () => {
			expect( component.resolveClass( { type: 'stat', cols: { md: 6 } } ) ).toBe( 'xcol xcol-md-6' );
		} );

		it( 'ohne display und cols wird der fallback verwendet', () => {
			expect( component.resolveClass( { type: 'stat' }, 'xcol xcol-md-6 xcol-xl-4' ) ).toBe( 'xcol xcol-md-6 xcol-xl-4' );
		} );
	} );
	describe( 'Dev-Warnung bei unbekannten data-Feldern', () => {
		let warn: ReturnType<typeof vi.spyOn>;
		beforeEach( () => warn = vi.spyOn( console, 'warn' ).mockImplementation( () => undefined ) );
		afterEach( () => warn.mockRestore() );

		const render = ( data: XiriDynData[] ) => {
			host.data.set( data );
			fixture.detectChanges();
		};

		it( 'warnt einmal je Typ und Feld', () => {
			render( [ { type: 'stat', data: { value: 1, label: 'x', fooUnbekannt: 1 } } ] );
			render( [ { type: 'stat', data: { value: 2, label: 'y', fooUnbekannt: 2 } } ] );

			expect( warn ).toHaveBeenCalledTimes( 1 );
			expect( warn ).toHaveBeenCalledWith( 'xiri: stat.data.fooUnbekannt ist unbekannt (xiri-go und xiri-ng passen nicht zusammen?)' );
		} );

		it( 'still bei bekannten Feldern, bei {url, reload} und bei Typen ohne Schema (eigene Typen der Host-App)', () => {
			render( [
				{ type: 'stat', data: { value: 1, label: 'x', icon: 'speed' } },
				{ type: 'stat', data: { url: '/api/Stat', reload: true } },
				{ type: 'eigener-typ', data: { irgendwas: 1 } },
			] );

			expect( warn ).not.toHaveBeenCalled();
		} );
	} );
} );

// Integrationspunkt Expansion/Tabs → Dyncomponent: xiri-dyncomponent hat kein Außen-Margin, im Panel- bzw. Tab-Body
// liefert das Body-Padding den Abschluss. Die Tabelle im Body steht im xiri-dyncomponent-Grid; ihr Margin nullt die
// Regel in styles/grid.scss. Die Tabelle lädt zugleich die globalen Table-Styles in den Test.
describe( 'XiriDynComponentComponent in Expansion/Tabs', () => {
	let fixture: ComponentFixture<TestHostComponent>;
	const table: XiriDynData = { type: 'table', data: { fields: [ { id: 'a', name: 'A' } ], data: [ { id: 1, a: 'x' } ] } };

	function marginBottom( selector: string ): string {
		const el = fixture.nativeElement.querySelector( selector );
		expect( el, selector ).toBeTruthy();
		return getComputedStyle( el ).marginBottom;
	}

	afterAll( removeGridStyles );

	beforeEach( () => {
		injectGridStyles();
		TestBed.configureTestingModule( {
			imports: [ TestHostComponent ],
			providers: [
				provideRouter( [] ),
				{ provide: XiriDataService, useValue: { get: vi.fn().mockReturnValue( of( {} ) ), post: vi.fn().mockReturnValue( of( {} ) ), postDownload: vi.fn() } },
				{ provide: XiriDownloadService, useValue: { download: vi.fn() } },
				{ provide: XiriSnackbarService, useValue: { error: vi.fn(), success: vi.fn(), handleResponse: vi.fn() } },
				{ provide: XiriSessionStorageService, useValue: { set: vi.fn(), getTimeout: vi.fn().mockReturnValue( null ) } },
				{ provide: XiriResponseHandlerService, useValue: { handle: vi.fn() } },
				{ provide: MatDialog, useValue: { open: vi.fn() } },
			],
		} );
		fixture = TestBed.createComponent( TestHostComponent );
	} );

	it( 'Dyncomponent im Expansion-Panel-Body und die Tabelle darin haben kein Außen-Margin', () => {
		fixture.componentInstance.data.set( [ { type: 'expansion', data: { panels: [ { title: 'P', expanded: true, data: [ table ] } ] } } ] );
		fixture.detectChanges();

		// jsdom liefert '0', wenn keine Regel ein margin-bottom setzt
		expect( marginBottom( '.mat-expansion-panel-body > xiri-dyncomponent' ) ).toBe( '0' );
		expect( marginBottom( '.mat-expansion-panel-body mat-card.xiritablecard' ) ).toBe( '0px' );
	} );

	it( 'Dyncomponent im Tab-Body und die Tabelle darin haben kein Außen-Margin', () => {
		fixture.componentInstance.data.set( [ { type: 'tabs', data: { tabs: [ { label: 'T', data: [ table ] } ] } } ] );
		fixture.detectChanges();

		// jsdom liefert '0', wenn keine Regel ein margin-bottom setzt
		expect( marginBottom( '.mat-mdc-tab-body-content > xiri-dyncomponent' ) ).toBe( '0' );
		expect( marginBottom( '.mat-mdc-tab-body-content mat-card.xiritablecard' ) ).toBe( '0px' );
	} );

} );
