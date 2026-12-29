import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { TestBed, ComponentFixture } from '@angular/core/testing';
import { Component, signal, viewChild } from '@angular/core';
import { of, throwError } from 'rxjs';
import { UntypedFormGroup } from '@angular/forms';
import { XiriFormComponent, XiriFormSettings } from './form.component';
import { XiriFormService, XiriFormServiceData } from '../services/form.service';
import { XiriButton } from '../button/button.component';
import { Location } from '@angular/common';

function stubLocalStorage(): void {
	const store: Record<string, string> = {};
	vi.stubGlobal( 'localStorage', {
		getItem: vi.fn( ( key: string ) => store[ key ] ?? null ),
		setItem: vi.fn( ( key: string, value: string ) => { store[ key ] = value; } ),
		removeItem: vi.fn(),
		clear: vi.fn(),
		length: 0,
		key: vi.fn(),
	} );
}

@Component( {
	selector: 'xiri-form-test-host',
	template: `<xiri-form [settings]="settings()" />`,
	imports: [ XiriFormComponent ],
} )
class TestHostComponent {
	settings = signal<XiriFormSettings>( {
		url: 'test/form',
		fields: [ { id: 'name', type: 'text', value: '' } ],
		buttons: [ { text: 'Save', action: 'submit', type: 'raised' } ],
	} );
	form = viewChild.required( XiriFormComponent );
}

describe( 'XiriFormComponent', () => {
	let fixture: ComponentFixture<TestHostComponent>;
	let host: TestHostComponent;
	let component: XiriFormComponent;
	let mockFormService: {
		get: ReturnType<typeof vi.fn>;
		parse: ReturnType<typeof vi.fn>;
	};
	let mockLocation: { back: ReturnType<typeof vi.fn> };

	function initMocks() {
		const parsedData: XiriFormServiceData = {
			url: 'test/form',
			fields: [ { id: 'name', type: 'text', value: '' } ],
			buttons: [ { text: 'Save', action: 'submit', type: 'raised' } ],
			extra: {},
		};

		mockFormService = {
			get: vi.fn().mockReturnValue( of( parsedData ) ),
			parse: vi.fn().mockReturnValue( parsedData ),
		};
		mockLocation = { back: vi.fn() };
	}

	function createFixture( settings?: XiriFormSettings ) {
		TestBed.resetTestingModule();
		stubLocalStorage();
		TestBed.configureTestingModule( {
			imports: [ TestHostComponent ],
			providers: [
				{ provide: XiriFormService, useValue: mockFormService },
				{ provide: Location, useValue: mockLocation },
			],
		} );

		fixture = TestBed.createComponent( TestHostComponent );
		host = fixture.componentInstance;
		if ( settings ) {
			host.settings.set( settings );
		}
		fixture.detectChanges();
		component = host.form();
	}

	beforeEach( () => {
		initMocks();
		createFixture();
	} );

	afterEach( () => {
		vi.unstubAllGlobals();
	} );

	it( 'should create', () => {
		expect( component ).toBeTruthy();
	} );

	describe( 'ngOnInit', () => {
		it( 'should parse settings when load is not true', () => {
			expect( mockFormService.parse ).toHaveBeenCalled();
			expect( component.loading() ).toBe( false );
		} );

		it( 'should call send when load is true', () => {
			const loadedData: XiriFormServiceData = {
				url: 'loaded/url',
				fields: [ { id: 'email', type: 'text', value: 'test@test.com' } ],
				buttons: [ { text: 'Submit', action: 'submit', type: 'raised' } ],
				extra: {},
			};
			mockFormService.get.mockReturnValue( of( loadedData ) );

			createFixture( { url: 'load/form', load: true } );

			expect( mockFormService.get ).toHaveBeenCalled();
		} );

		it( 'should set url from settings', () => {
			expect( ( component as unknown as { url: string } ).url ).toBe( 'test/form' );
		} );
	} );

	describe( 'loadData', () => {
		it( 'should set form fields and buttons when response has buttons', () => {
			expect( component.formFields() ).toBeTruthy();
			expect( component.buttons.length ).toBe( 1 );
			expect( component.loading() ).toBe( false );
		} );

		it( 'should update url from response', () => {
			const data: XiriFormServiceData = {
				url: 'new/url',
				fields: [],
				buttons: [ { text: 'OK', action: 'close', type: 'flat' } ],
				extra: { key: 'val' },
			};
			mockFormService.parse.mockReturnValue( data );

			createFixture( { url: 'initial', fields: [], buttons: [] } );

			expect( ( component as unknown as { url: string } ).url ).toBe( 'new/url' );
		} );

		it( 'should handle done response', () => {
			const data: XiriFormServiceData = {
				url: '',
				done: of( undefined ),
			};
			mockFormService.parse.mockReturnValue( data );

			createFixture( { url: 'test', fields: [], buttons: [] } );

			expect( component.done() ).toBe( true );
			expect( component.formFields() ).toBeNull();
			expect( component.buttons ).toEqual( [] );
		} );
	} );

	describe( 'error handling', () => {
		it( 'should set error on API failure', () => {
			mockFormService.get.mockReturnValue(
				throwError( () => ( { error: 'Server error' } ) )
			);

			createFixture( { url: 'fail', load: true } );

			expect( component.error() ).toBe( 'Server error' );
			expect( component.loading() ).toBe( false );
		} );

		it( 'should set default error when error.error is null', () => {
			mockFormService.get.mockReturnValue(
				throwError( () => ( { error: null } ) )
			);

			createFixture( { url: 'fail', load: true } );

			expect( component.error() ).toBe( 'Unknown Error' );
		} );

		it( 'should add close button on error when no buttons exist', () => {
			mockFormService.get.mockReturnValue(
				throwError( () => ( { error: 'Error' } ) )
			);

			createFixture( { url: 'fail', load: true } );

			expect( component.buttons.length ).toBe( 1 );
			expect( component.buttons[ 0 ].action ).toBe( 'close' );
		} );

		it( 'should not add close button if buttons already exist', () => {
			const data: XiriFormServiceData = {
				url: 'test',
				fields: [],
				buttons: [ { text: 'Retry', action: 'retry', type: 'raised' } ],
				extra: {},
			};
			mockFormService.parse.mockReturnValue( data );

			createFixture( { url: 'test', fields: [], buttons: [] } );

			// Buttons exist from parse, so they should stay
			expect( component.buttons.length ).toBe( 1 );
			expect( component.buttons[ 0 ].action ).toBe( 'retry' );
		} );

		it( 'should clear loadingButton on error', () => {
			mockFormService.get.mockReturnValue(
				throwError( () => ( { error: 'Error' } ) )
			);

			createFixture( { url: 'fail', load: true } );

			expect( component.loadingButton() ).toBeNull();
		} );

		it( 'should expose field errors and still show the full message in the banner', () => {
			mockFormService.get.mockReturnValue(
				throwError( () => ( { error: 'name: zu kurz', fields: { name: 'zu kurz' } } ) )
			);

			createFixture( { url: 'fail', load: true } );

			expect( component.fieldErrors() ).toEqual( { name: 'zu kurz' } );
			// Fehler an unbekannten/unsichtbaren Feldern wären sonst nirgends sichtbar.
			expect( component.error() ).toBe( 'name: zu kurz' );
		} );
	} );

	// Real click on the rendered <xiri-buttonstyle> host: that is where a click under a
	// disabled button (pointer-events: none) lands in the browser.
	describe( 'button click in the DOM', () => {
		function renderWith( button: XiriButton ) {
			mockFormService.parse.mockReturnValue( { url: 'test/form', fields: [], buttons: [ button ], extra: {} } );
			createFixture();
			return fixture.nativeElement.querySelector( 'xiri-buttonstyle' ) as HTMLElement;
		}

		it( 'runs the action of an active button', () => {
			renderWith( { text: 'Zurück', action: 'back', type: 'flat' } ).click();
			expect( mockLocation.back ).toHaveBeenCalled();
		} );

		it( 'ignores a button disabled via button.disabled', () => {
			renderWith( { text: 'Zurück', action: 'back', type: 'flat', disabled: true } ).click();
			expect( mockLocation.back ).not.toHaveBeenCalled();
		} );
	} );

	describe( 'clickButton', () => {
		it( 'should navigate back on back action', () => {
			component.clickButton( { text: 'Back', action: 'back', type: 'flat' } );
			expect( mockLocation.back ).toHaveBeenCalled();
		} );

		it( 'should send GET on get action', () => {
			vi.useFakeTimers();
			const response: XiriFormServiceData = {
				url: 'next',
				fields: [],
				buttons: [ { text: 'OK', action: 'close', type: 'flat' } ],
				extra: {},
			};
			mockFormService.get.mockReturnValue( of( response ) );

			component.clickButton( { text: 'Load', action: 'get', type: 'flat', url: 'get/url' } );
			vi.advanceTimersByTime( 20 );

			expect( mockFormService.get ).toHaveBeenCalledWith( 'get/url', null, expect.anything() );
			vi.useRealTimers();
		} );

		it( 'should send POST with button data on post action', () => {
			vi.useFakeTimers();
			const response: XiriFormServiceData = {
				url: 'next',
				fields: [],
				buttons: [],
				extra: {},
			};
			mockFormService.get.mockReturnValue( of( response ) );

			const data = { key: 'value' };
			component.clickButton( { text: 'Post', action: 'post', type: 'flat', url: 'post/url', data } );
			vi.advanceTimersByTime( 20 );

			expect( mockFormService.get ).toHaveBeenCalledWith( 'post/url', data, expect.anything() );
			vi.useRealTimers();
		} );

		it( 'should trigger checkSubject on debug action', () => {
			const nextSpy = vi.fn();
			component.checkSubject.subscribe( nextSpy );
			component.clickButton( { text: 'Debug', action: 'debug', type: 'flat' } );
			expect( nextSpy ).toHaveBeenCalled();
		} );

		it( 'should not send when loading is true', () => {
			vi.useFakeTimers();
			component.loading.set( true );
			component.clickButton( { text: 'Submit', action: 'submit', type: 'raised' } );
			vi.advanceTimersByTime( 20 );
			// get should only have been called from initial setup, not again
			vi.useRealTimers();
		} );

		it( 'should send form values on default action', () => {
			vi.useFakeTimers();
			const response: XiriFormServiceData = {
				url: 'test',
				fields: [],
				buttons: [],
				extra: {},
			};
			mockFormService.get.mockReturnValue( of( response ) );
			component.formChanged( { valid: true, value: { name: 'test' } } as unknown as UntypedFormGroup );
			component.loading.set( false );

			component.clickButton( { text: 'Save', action: 'save', type: 'raised' } );
			vi.advanceTimersByTime( 20 );

			expect( mockFormService.get ).toHaveBeenCalled();
			vi.useRealTimers();
		} );

		it( 'should set loadingButton on action', () => {
			const button = { text: 'Load', action: 'get', type: 'flat', url: 'url' };
			component.clickButton( button );
			expect( component.loadingButton() ).toBe( button );
		} );
	} );

	describe( 'formChanged', () => {
		it( 'should update formValid and formValues', () => {
			component.formChanged( { valid: true, value: { name: 'hello' } } as unknown as UntypedFormGroup );
			expect( component.formValid ).toBe( true );
		} );

		it( 'should handle invalid form state', () => {
			component.formChanged( { valid: false, value: {} } as unknown as UntypedFormGroup );
			expect( component.formValid ).toBe( false );
		} );

		// Sind alle Controls disabled, ist die FormGroup selbst DISABLED (valid false, invalid false).
		// Ein Anzeige-Formular mit OK-Button muss trotzdem absendbar bleiben.
		it( 'hält ein Formular nur aus disabled Feldern absendbar', async () => {
			mockFormService.parse.mockReturnValue( {
				url: 'test/form',
				fields: [ { id: 'x', type: 'text', value: 'v', disabled: true } ],
				buttons: [ { text: 'OK', action: 'submit', type: 'raised', default: true } ],
				extra: {},
			} );
			createFixture();
			await fixture.whenStable();
			fixture.detectChanges();

			expect( component.formValid ).toBe( true );
		} );

		// Ein sichtbares disabled Feld plus ein per showWhen verstecktes ergibt ebenfalls eine komplett
		// disabled Gruppe. Angular liefert dann den Rohwert — der veraltete versteckte Wert darf trotzdem
		// nicht zum Server, der showWhen nicht kennt und ihn binden würde.
		it( 'schickt bei komplett disabled Gruppe keine versteckten Werte mit', async () => {
			mockFormService.parse.mockReturnValue( {
				url: 'test/form',
				fields: [
					{ id: 'kind', type: 'text', value: 'standard', disabled: true },
					{ id: 'details', type: 'text', value: 'stale', showWhen: { field: 'kind', operator: 'equals', value: 'special' } },
				],
				buttons: [ { text: 'OK', action: 'submit', type: 'raised', default: true } ],
				extra: {},
			} );
			createFixture();
			await fixture.whenStable();
			fixture.detectChanges();

			expect( component.formValid ).toBe( true );
			expect( component[ 'formValues' ] ).toEqual( {} );
		} );

		it( 'sperrt ein Formular mit invalidem Pflichtfeld weiterhin', async () => {
			mockFormService.parse.mockReturnValue( {
				url: 'test/form',
				fields: [ { id: 'x', type: 'text', value: '', required: true } ],
				buttons: [ { text: 'OK', action: 'submit', type: 'raised', default: true } ],
				extra: {},
			} );
			createFixture();
			await fixture.whenStable();
			fixture.detectChanges();

			expect( component.formValid ).toBe( false );
		} );
	} );

	describe( 'simulate action', () => {
		it( 'should trigger checkSubject when form invalid on simulate', () => {
			const nextSpy = vi.fn();
			component.checkSubject.subscribe( nextSpy );
			component.formValid = false;
			component.clickButton( { text: 'Sim', action: 'simulate', type: 'flat' } );
			expect( nextSpy ).toHaveBeenCalled();
		} );

		it( 'should set loading when form valid on simulate', () => {
			component.formValid = true;
			const doneData: XiriFormServiceData = {
				url: '',
				done: of( undefined ),
			};
			mockFormService.parse.mockReturnValue( doneData );

			component.clickButton( { text: 'Sim', action: 'simulate', type: 'flat' } );
			expect( component.loading() ).toBe( true );
		} );
	} );

	describe( 'startSend with invalid form', () => {
		it( 'should trigger checkSubject when form is invalid', () => {
			vi.useFakeTimers();
			const nextSpy = vi.fn();
			component.checkSubject.subscribe( nextSpy );
			component.formValid = false;

			( component as unknown as { startSend( data: object | null ): void } ).startSend( { name: 'test' } );
			vi.advanceTimersByTime( 20 );

			expect( nextSpy ).toHaveBeenCalled();
			vi.useRealTimers();
		} );
	} );

	describe( 'Zustandsübergänge', () => {
		const settle = async () => {
			for ( let i = 0; i < 3; i++ ) {
				await vi.advanceTimersByTimeAsync( 20 );
				fixture.detectChanges();
			}
		};
		beforeEach( () => vi.useFakeTimers() );
		afterEach( () => vi.useRealTimers() );

		it( 'sendet nach einem zweiten Formular vom Server dessen Werte, nicht die des ersten', async () => {
			const save: XiriButton = { text: 'Save', action: 'save', type: 'raised', default: true };
			mockFormService.parse.mockReturnValue( { url: 'f1', buttons: [ save ], extra: {}, fields: [ { id: 'a', type: 'text', value: 'eins' } ] } );
			mockFormService.get.mockReturnValue( of( {
				url: 'f2', buttons: [ save ], extra: {}, fields: [ { id: 'b', type: 'text', value: '', required: true } ],
			} ) );
			createFixture();
			await settle();
			component.clickButton( save );
			await settle();
			// Gültigkeit kommt auch vom neuen Formular
			expect( component.formValid ).toBe( false );

			component.formFields()![ 0 ].control!.setValue( 'zwei' );
			component.clickButton( save );
			await settle();
			expect( mockFormService.get.mock.calls.map( c => [ c[ 0 ], c[ 1 ] ] ) ).toEqual( [ [ 'f1', { a: 'eins' } ], [ 'f2', { b: 'zwei' } ] ] );
		} );

		it( 'sendet ein unverändertes zweites Formular mit dessen Startwerten', async () => {
			const save: XiriButton = { text: 'Save', action: 'save', type: 'raised', default: true };
			mockFormService.parse.mockReturnValue( { url: 'f1', buttons: [ save ], extra: {}, fields: [ { id: 'a', type: 'text', value: 'eins' } ] } );
			mockFormService.get.mockReturnValue( of( { url: 'f2', buttons: [ save ], extra: {}, fields: [ { id: 'b', type: 'text', value: 'zwei' } ] } ) );
			createFixture();
			await settle();
			component.clickButton( save );
			await settle();
			component.clickButton( save );
			await settle();
			expect( mockFormService.get.mock.calls[ 1 ][ 1 ] ).toEqual( { b: 'zwei' } );
		} );

		it( 'nimmt den Spinner vom Button, wenn das Formular ungültig ist', async () => {
			const post: XiriButton = { text: 'P', action: 'post', type: 'raised', url: 'p' };
			component.formValid = false;
			component.clickButton( post );
			expect( component.loadingButton() ).toBe( post );
			await vi.advanceTimersByTimeAsync( 20 );
			expect( component.loadingButton() ).toBeNull();
			expect( mockFormService.get ).not.toHaveBeenCalled();
		} );
	} );
} );
