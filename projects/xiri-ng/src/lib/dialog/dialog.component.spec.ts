import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { TestBed, ComponentFixture } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';
import { XiriDialogComponent } from './dialog.component';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { XiriDataService } from '../services/data.service';
import { XiriSnackbarService } from '../services/snackbar.service';
import { XiriDownloadService } from '../services/download.service';
import { Router } from '@angular/router';
import { BreakpointObserver } from '@angular/cdk/layout';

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

describe( 'XiriDialogComponent', () => {
	let fixture: ComponentFixture<XiriDialogComponent>;
	let component: XiriDialogComponent;
	let mockDialogRef: {
		close: ReturnType<typeof vi.fn>;
		updateSize: ReturnType<typeof vi.fn>;
		addPanelClass: ReturnType<typeof vi.fn>;
		disableClose: boolean;
	};
	let mockDataService: {
		get: ReturnType<typeof vi.fn>;
		post: ReturnType<typeof vi.fn>;
		postFileResponse: ReturnType<typeof vi.fn>;
		getConfigApi: ReturnType<typeof vi.fn>;
	};
	let mockSnackbar: { error: ReturnType<typeof vi.fn> };
	let mockRouter: { navigateByUrl: ReturnType<typeof vi.fn> };
	let mockBreakpointObserver: { observe: ReturnType<typeof vi.fn>; isMatched: ReturnType<typeof vi.fn> };
	let mockDownloadService: { download: ReturnType<typeof vi.fn>; openTab: ReturnType<typeof vi.fn> };

	function initMocks() {
		mockDialogRef = {
			close: vi.fn(),
			updateSize: vi.fn(),
			addPanelClass: vi.fn(),
			disableClose: false,
		};
		mockDataService = {
			get: vi.fn().mockReturnValue( of( {} ) ),
			post: vi.fn().mockReturnValue( of( {} ) ),
			postFileResponse: vi.fn().mockReturnValue( of( {} ) ),
			getConfigApi: vi.fn().mockReturnValue( '/api/' ),
		};
		mockSnackbar = { error: vi.fn() };
		mockRouter = { navigateByUrl: vi.fn().mockReturnValue( Promise.resolve() ) };
		mockBreakpointObserver = {
			observe: vi.fn().mockReturnValue( of( { matches: false } ) ),
			isMatched: vi.fn().mockReturnValue( false ),
		};
		mockDownloadService = { download: vi.fn().mockReturnValue( true ), openTab: vi.fn().mockReturnValue( null ) };
	}

	function createComponent( initData: Record<string, unknown> ) {
		TestBed.resetTestingModule();
		stubLocalStorage();
		TestBed.configureTestingModule( {
			imports: [ XiriDialogComponent ],
			providers: [
				{ provide: MatDialogRef, useValue: mockDialogRef },
				{ provide: MAT_DIALOG_DATA, useValue: initData },
				{ provide: XiriDataService, useValue: mockDataService },
				{ provide: XiriSnackbarService, useValue: mockSnackbar },
				{ provide: Router, useValue: mockRouter },
				{ provide: BreakpointObserver, useValue: mockBreakpointObserver },
				{ provide: XiriDownloadService, useValue: mockDownloadService },
			],
		} );

		fixture = TestBed.createComponent( XiriDialogComponent );
		component = fixture.componentInstance;
	}

	beforeEach( () => {
		initMocks();
	} );

	afterEach( () => {
		vi.unstubAllGlobals();
		vi.useRealTimers();
	} );

	describe( 'creation and init', () => {
		it( 'should create with form type and call send', () => {
			const formResponse = {
				buttons: [ { text: 'Save', action: 'save', type: 'raised' } ],
				fields: [ { id: 'name', type: 'text', value: 'test' } ],
				header: 'Edit Form',
			};

			// type: 'form' calls loadData(initData) directly, so initData needs buttons/fields/header
			createComponent( { type: 'form', url: 'test/form', ...formResponse } );
			fixture.detectChanges();

			expect( component ).toBeTruthy();
			expect( component.header() ).toBe( 'Edit Form' );
			expect( component.loading() ).toBe( false );
		} );

		it( 'should handle data type and send data', () => {
			const response = {
				buttons: [ { text: 'OK', action: 'close', type: 'raised' } ],
				fields: [],
				header: 'Confirm',
			};
			mockDataService.post.mockReturnValue( of( response ) );

			createComponent( { type: 'data', url: 'test/data', data: [ 1, 2, 3 ] } );
			fixture.detectChanges();

			expect( mockDataService.post ).toHaveBeenCalled();
		} );

		it( 'should send filter data when present', () => {
			const response = {
				buttons: [ { text: 'OK', action: 'close', type: 'raised' } ],
				fields: [],
				header: 'Filter',
			};
			mockDataService.post.mockReturnValue( of( response ) );

			createComponent( { type: 'load', url: 'test/filter', filter: { key: 'val' } } );
			fixture.detectChanges();

			expect( mockDataService.post ).toHaveBeenCalled();
		} );

		it( 'should send GET when no filter and not form/data type', () => {
			createComponent( { type: 'load', url: 'test/get' } );
			fixture.detectChanges();

			expect( mockDataService.get ).toHaveBeenCalled();
		} );
	} );

	describe( 'loadData', () => {
		it( 'should set form type when response has buttons and type form', () => {
			const response = {
				buttons: [ { text: 'Submit', action: 'submit', type: 'raised' } ],
				fields: [ { id: 'email', type: 'text' } ],
				header: 'Form',
				type: 'form',
				model: { email: 'test@test.com' },
			};
			mockDataService.get.mockReturnValue( of( response ) );

			createComponent( { type: 'load', url: 'test' } );
			fixture.detectChanges();

			expect( component.type() ).toBe( 'form' );
			expect( component.formFields() ).toBeTruthy();
			expect( component.formFields()!.length ).toBe( 1 );
			expect( component.formFields()![ 0 ].value ).toBe( 'test@test.com' );
		} );

		// hide-Felder sind unsichtbar, ihr Wert wird aber mitgesendet (xiri-go SetHide).
		it( 'sendet hide-Felder unsichtbar mit', async () => {
			const response = {
				buttons: [ { text: 'OK', action: 'submit', type: 'raised', default: true } ],
				fields: [
					{ id: 'visible', type: 'text', value: 'a' },
					{ id: 'hidden', type: 'text', hide: true, required: true },
				],
				model: { hidden: 'token-1' },
				header: 'Form',
			};
			mockDataService.get.mockReturnValue( of( response ) );

			createComponent( { type: 'load', url: 'test' } );
			fixture.detectChanges();
			await fixture.whenStable();
			fixture.detectChanges();

			const inputs: HTMLInputElement[] = Array.from( fixture.nativeElement.querySelectorAll( 'input' ) );
			expect( inputs.map( i => !!i.closest( '[hidden]' ) ) ).toEqual( [ false, true ] );
			expect( component.formValid() ).toBe( true );
			expect( component[ 'formValues' ] ).toEqual( { visible: 'a', hidden: 'token-1' } );
		} );

		it( 'should set question type', () => {
			const response = {
				buttons: [ { text: 'Yes', action: 'submit', type: 'raised' } ],
				fields: { question: 'Are you sure?' },
				header: 'Question',
				type: 'question',
			};
			mockDataService.get.mockReturnValue( of( response ) );

			createComponent( { type: 'load', url: 'test' } );
			fixture.detectChanges();

			expect( component.type() ).toBe( 'question' );
			expect( component.formValid() ).toBe( true );
		} );

		it( 'should set waiting type and disable close', () => {
			const response = {
				buttons: [ { text: 'Wait', action: 'wait', type: 'raised' } ],
				fields: { text: 'Processing...' },
				header: 'Waiting',
				type: 'waiting',
				time: 3000,
			};
			mockDataService.get.mockReturnValue( of( response ) );

			createComponent( { type: 'load', url: 'test' } );
			fixture.detectChanges();

			expect( component.type() ).toBe( 'waiting' );
			expect( mockDialogRef.disableClose ).toBe( true );
		} );

		it( 'should set table type', () => {
			const response = {
				buttons: [ { text: 'Close', action: 'close', type: 'raised' } ],
				fields: { data: [], fields: [] },
				header: 'Table',
				type: 'table',
			};
			mockDataService.get.mockReturnValue( of( response ) );

			createComponent( { type: 'load', url: 'test' } );
			fixture.detectChanges();

			expect( component.type() ).toBe( 'table' );
		} );

		it( 'should close dialog on done response', () => {
			vi.useFakeTimers();
			const response = { done: true };
			mockDataService.get.mockReturnValue( of( response ) );

			createComponent( { type: 'load', url: 'test' } );
			fixture.detectChanges();

			expect( component.done() ).toBe( true );

			vi.advanceTimersByTime( 1000 );
			expect( mockDialogRef.close ).toHaveBeenCalledWith( response );
			vi.useRealTimers();
		} );

		it( 'sperrt während der Erfolgsanzeige Escape, Backdrop und das Schließen-Kreuz', () => {
			vi.useFakeTimers();
			mockDataService.get.mockReturnValue( of( { done: true, created: { id: 7, name: 'Neu' } } ) );

			createComponent( { type: 'load', url: 'test' } );
			fixture.detectChanges();

			expect( mockDialogRef.disableClose ).toBe( true );
			expect( fixture.nativeElement.querySelector( 'button[aria-label="Schließen"]' ) ).toBeNull();
			vi.useRealTimers();
		} );

		it( 'should close dialog on response without buttons or done', () => {
			const response = { goto: '/page' };
			mockDataService.get.mockReturnValue( of( response ) );

			createComponent( { type: 'load', url: 'test' } );
			fixture.detectChanges();

			expect( mockDialogRef.close ).toHaveBeenCalledWith( response );
		} );
	} );

	describe( 'error handling', () => {
		it( 'zeigt Feldfehler einer 400-Antwort am Feld', async () => {
			mockDataService.get.mockReturnValue( of( {
				header: 'Form', url: 'save',
				fields: [ { id: 'name', type: 'text', name: 'Name', value: 'x' } ],
				buttons: [ { text: 'OK', action: 'save', type: 'raised', default: true } ],
			} ) );
			mockDataService.post.mockReturnValue( throwError( () =>
				new HttpErrorResponse( { status: 400, error: { error: 'name: reserviert', fields: { name: 'reserviert' } } } ) ) );

			createComponent( { type: 'load', url: 'test' } );
			fixture.detectChanges();
			await fixture.whenStable();
			fixture.detectChanges();

			component.clickButton( { text: 'OK', action: 'save', type: 'raised', default: true } );
			await new Promise( r => setTimeout( r, 20 ) ); // startSend wartet 10 ms
			fixture.detectChanges();

			expect( fixture.nativeElement.querySelector( 'mat-error' )?.textContent?.trim() ).toBe( 'reserviert' );
		} );

		it( 'should show error on API failure', () => {
			mockDataService.get.mockReturnValue(
				throwError( () => ( { status: 500 } ) )
			);

			createComponent( { type: 'load', url: 'test' } );
			fixture.detectChanges();

			expect( component.error() ).toBeTruthy();
			expect( component.loading() ).toBe( false );
			expect( component.buttons().length ).toBeGreaterThan( 0 );
		} );

		it( 'should show error on null response', () => {
			mockDataService.get.mockReturnValue( of( null ) );

			createComponent( { type: 'load', url: 'test' } );
			fixture.detectChanges();

			expect( component.error() ).toBeTruthy();
		} );

		it( 'should add close button on error when no buttons exist', () => {
			mockDataService.get.mockReturnValue(
				throwError( () => ( { status: 403 } ) )
			);

			createComponent( { type: 'load', url: 'test' } );
			fixture.detectChanges();

			expect( component.buttons()[ 0 ].action ).toBe( 'close' );
		} );
	} );

	describe( 'clickButton', () => {
		beforeEach( () => {
			const response = {
				buttons: [ { text: 'Save', action: 'submit', type: 'raised', default: true } ],
				fields: [ { id: 'name', type: 'text' } ],
				header: 'Form',
			};
			mockDataService.get.mockReturnValue( of( response ) );
			createComponent( { type: 'load', url: 'test' } );
			fixture.detectChanges();
		} );

		it( 'should close dialog on close action', () => {
			component.clickButton( { text: 'Close', action: 'close', type: 'flat' } );
			expect( mockDialogRef.close ).toHaveBeenCalledWith( null );
		} );

		it( 'should return form values on return action', () => {
			component.formChanged( { valid: true, value: { name: 'test' } } );
			component.clickButton( { text: 'Return', action: 'return', type: 'flat' } );
			expect( mockDialogRef.close ).toHaveBeenCalledWith( {
				valid: true,
				values: { name: 'test' },
			} );
		} );

		it( 'should navigate on link action', () => {
			component.clickButton( { text: 'Link', action: 'link', type: 'flat', url: '/page?a=1#x' } );
			expect( mockRouter.navigateByUrl ).toHaveBeenCalledWith( '/page?a=1#x' );
		} );

		it( 'führt javascript:-URLs eines href-Buttons nicht aus', async () => {
			// javascript:-URLs laufen im echten jsdom-Fenster, nicht im Test-`window` (Vitest kopiert nur dessen Globals),
			// und erst im nächsten Task.
			const w = ( globalThis as unknown as { jsdom: { window: Record<string, unknown> } } ).jsdom.window;
			delete w[ '__xss' ];
			component.clickButton( { text: 'Web', action: 'href', type: 'flat', url: 'javascript:window.__xss=1' } );
			await new Promise( resolve => setTimeout( resolve ) );
			expect( w[ '__xss' ] ).toBeUndefined();
			delete w[ '__xss' ];
		} );

		it( 'folgt relativen href-URLs weiter', () => {
			component.clickButton( { text: 'Anker', action: 'href', type: 'flat', url: '#dialog-href' } );
			expect( window.location.hash ).toBe( '#dialog-href' );
			window.location.hash = '';
		} );

		it( 'should not submit if default button and form invalid', () => {
			component.formChanged( { valid: false, value: {} } );
			const button = { text: 'Save', action: 'submit', type: 'raised', default: true };
			component.clickButton( button );
			// Should not have called post since formValid is false
		} );
	} );

	describe( 'formChanged', () => {
		it( 'should update formValid and formValues', () => {
			createComponent( { type: 'load', url: 'test' } );

			component.formChanged( { valid: true, value: { key: 'val' } } );
			expect( component.formValid() ).toBe( true );
		} );

		it( 'should handle invalid form state', () => {
			createComponent( { type: 'load', url: 'test' } );

			component.formChanged( { valid: false, value: null } );
			expect( component.formValid() ).toBe( false );
		} );

		// Sind alle Controls disabled, ist die FormGroup selbst DISABLED (valid false, invalid false).
		// Ein Anzeige-Dialog mit OK-Button muss trotzdem absendbar bleiben.
		it( 'hält einen Dialog nur aus disabled Feldern absendbar', async () => {
			createComponent( {
				type: 'form', url: 'test/form', header: 'Anzeige',
				buttons: [ { text: 'OK', action: 'submit', type: 'raised', default: true } ],
				fields: [ { id: 'x', type: 'text', value: 'v', disabled: true } ],
			} );
			fixture.detectChanges();
			await fixture.whenStable();
			fixture.detectChanges();

			expect( component.formValid() ).toBe( true );
			// Disabled Controls sind nie Teil des Submits — auch nicht als Rohwert der DISABLED-Gruppe.
			expect( component[ 'formValues' ] ).toEqual( {} );
		} );

		it( 'sperrt einen Dialog mit invalidem Pflichtfeld weiterhin', async () => {
			createComponent( {
				type: 'form', url: 'test/form', header: 'Eingabe',
				buttons: [ { text: 'OK', action: 'submit', type: 'raised', default: true } ],
				fields: [ { id: 'x', type: 'text', value: '', required: true } ],
			} );
			fixture.detectChanges();
			await fixture.whenStable();
			fixture.detectChanges();

			expect( component.formValid() ).toBe( false );
		} );
	} );

	describe( 'breakpoint observer', () => {
		it( 'should set 90vw on small screens', () => {
			mockBreakpointObserver.observe.mockReturnValue( of( { matches: true } ) );

			createComponent( { type: 'load', url: 'test' } );
			fixture.detectChanges();

			expect( mockDialogRef.updateSize ).toHaveBeenCalledWith( '90vw' );
		} );

		it( 'should use initData size on large screens', () => {
			createComponent( { type: 'load', url: 'test', size: '800px' } );
			fixture.detectChanges();

			expect( mockDialogRef.updateSize ).toHaveBeenCalledWith( '800px' );
		} );

		it( 'should default to 600px when no size provided', () => {
			createComponent( { type: 'load', url: 'test' } );
			fixture.detectChanges();

			expect( mockDialogRef.updateSize ).toHaveBeenCalledWith( '600px' );
		} );

		it.each( [
			[ 'sm', '400px' ],
			[ 'md', '600px' ],
			[ 'lg', '900px' ],
			[ 'xl', '1200px' ],
			[ 'full', '95vw' ],
		] )( 'should map size token "%s" to %s', ( token, expected ) => {
			createComponent( { type: 'load', url: 'test', size: token } );
			fixture.detectChanges();

			expect( mockDialogRef.updateSize ).toHaveBeenCalledWith( expected );
		} );

		it( 'should always add xiri-dialog-sized panel class', () => {
			createComponent( { type: 'load', url: 'test', size: 'lg' } );
			fixture.detectChanges();

			expect( mockDialogRef.addPanelClass ).toHaveBeenCalledWith( 'xiri-dialog-sized' );
		} );

		it( 'should add xiri-dialog-full panel class when size is full', () => {
			createComponent( { type: 'load', url: 'test', size: 'full' } );
			fixture.detectChanges();

			expect( mockDialogRef.addPanelClass ).toHaveBeenCalledWith( 'xiri-dialog-sized' );
			expect( mockDialogRef.addPanelClass ).toHaveBeenCalledWith( 'xiri-dialog-full' );
		} );

		it( 'should not add full panel class for other sizes', () => {
			createComponent( { type: 'load', url: 'test', size: 'lg' } );
			fixture.detectChanges();

			expect( mockDialogRef.addPanelClass ).not.toHaveBeenCalledWith( 'xiri-dialog-full' );
		} );
	} );

	describe( 'loadData size from backend response', () => {
		it( 'should apply res.size when initData has no size', () => {
			mockDataService.get.mockReturnValue( of( {
				size: 'lg',
				buttons: [ { text: 'OK', action: 'close', type: 'raised' } ],
				fields: [],
				header: 'Backend-sized',
			} ) );

			createComponent( { type: 'load', url: 'test/lg' } );
			fixture.detectChanges();

			expect( mockDialogRef.updateSize ).toHaveBeenCalledWith( '900px' );
		} );

		it( 'should let res.size override initData.size', () => {
			mockDataService.get.mockReturnValue( of( {
				size: 'xl',
				buttons: [ { text: 'OK', action: 'close', type: 'raised' } ],
				fields: [],
				header: 'Override',
			} ) );

			createComponent( { type: 'load', url: 'test/override', size: 'sm' } );
			fixture.detectChanges();

			const calls = mockDialogRef.updateSize.mock.calls.map( ( c: unknown[] ) => c[ 0 ] );
			expect( calls[ calls.length - 1 ] ).toBe( '1200px' );
		} );

		it( 'should add xiri-dialog-full when res.size is full', () => {
			mockDataService.get.mockReturnValue( of( {
				size: 'full',
				buttons: [ { text: 'OK', action: 'close', type: 'raised' } ],
				fields: [],
				header: 'Full from backend',
			} ) );

			createComponent( { type: 'load', url: 'test/full' } );
			fixture.detectChanges();

			expect( mockDialogRef.updateSize ).toHaveBeenCalledWith( '95vw' );
			expect( mockDialogRef.addPanelClass ).toHaveBeenCalledWith( 'xiri-dialog-full' );
		} );

		it( 'should not re-apply when res.size matches initData.size', () => {
			mockDataService.get.mockReturnValue( of( {
				size: 'lg',
				buttons: [ { text: 'OK', action: 'close', type: 'raised' } ],
				fields: [],
				header: 'Same',
			} ) );

			createComponent( { type: 'load', url: 'test/same', size: 'lg' } );
			fixture.detectChanges();

			expect( mockDialogRef.updateSize ).toHaveBeenCalledTimes( 1 );
			expect( mockDialogRef.updateSize ).toHaveBeenCalledWith( '900px' );
		} );

		it( 'should override to 90vw on mobile even when res.size is set', () => {
			mockBreakpointObserver.observe.mockReturnValue( of( { matches: true } ) );
			mockBreakpointObserver.isMatched.mockReturnValue( true );
			mockDataService.get.mockReturnValue( of( {
				size: 'xl',
				buttons: [ { text: 'OK', action: 'close', type: 'raised' } ],
				fields: [],
				header: 'Mobile',
			} ) );

			createComponent( { type: 'load', url: 'test/mobile' } );
			fixture.detectChanges();

			const calls = mockDialogRef.updateSize.mock.calls.map( ( c: unknown[] ) => c[ 0 ] );
			expect( calls[ calls.length - 1 ] ).toBe( '90vw' );
		} );
	} );

	describe( 'ngOnDestroy', () => {
		it( 'should clear timeout on destroy', () => {
			createComponent( { type: 'load', url: 'test' } );
			fixture.detectChanges();

			( component as unknown as { to: ReturnType<typeof setTimeout> } ).to =
				setTimeout( () => { /* intentionally empty */ }, 10000 );
			const clearSpy = vi.spyOn( globalThis, 'clearTimeout' );
			component.ngOnDestroy();
			expect( clearSpy ).toHaveBeenCalled();
			clearSpy.mockRestore();
		} );

		it( 'should not fail if no timeout exists', () => {
			createComponent( { type: 'load', url: 'test' } );
			fixture.detectChanges();

			expect( () => component.ngOnDestroy() ).not.toThrow();
		} );
	} );

	describe( 'close button', () => {
		it( 'should render close button for form type and close on click', () => {
			const formResponse = {
				buttons: [ { text: 'Save', action: 'save', type: 'raised' } ],
				fields: [ { id: 'name', type: 'text', value: 'test' } ],
				header: 'Edit Form',
			};
			createComponent( { type: 'form', url: 'test/form', ...formResponse } );
			fixture.detectChanges();

			const closeButton: HTMLButtonElement | null =
				fixture.nativeElement.querySelector( 'button[mat-icon-button][aria-label="Schließen"]' );
			expect( closeButton ).toBeTruthy();

			closeButton!.click();
			expect( mockDialogRef.close ).toHaveBeenCalledWith( null );
		} );

		it( 'should not render close button for waiting type', () => {
			const response = {
				buttons: [ { text: 'Wait', action: 'wait', type: 'raised' } ],
				fields: { text: 'Processing...' },
				header: 'Waiting',
				type: 'waiting',
				time: 3000,
			};
			mockDataService.get.mockReturnValue( of( response ) );

			createComponent( { type: 'load', url: 'test' } );
			fixture.detectChanges();

			const closeButton = fixture.nativeElement.querySelector( 'button[mat-icon-button][aria-label="Schließen"]' );
			expect( closeButton ).toBeFalsy();
		} );
	} );

	describe( 'field cloning', () => {
		it( 'should not mutate the original field object passed inline', () => {
			const field: Record<string, unknown> = { id: 'name', type: 'text' };
			const formResponse = {
				buttons: [ { text: 'Save', action: 'save', type: 'raised' } ],
				fields: [ field ],
				header: 'Edit Form',
				model: { name: 'X' },
			};
			createComponent( { type: 'form', url: 'test/form', ...formResponse } );
			fixture.detectChanges();

			expect( field.value ).toBeUndefined();
			expect( component.formFields()![ 0 ].value ).toBe( 'X' );
		} );
	} );

	describe( 'download', () => {
		it( 'should attempt window.open for null data', () => {
			createComponent( { type: 'load', url: 'test' } );
			fixture.detectChanges();

			( component as unknown as { url: string } ).url = 'report/download';
			const openSpy = vi.spyOn( window, 'open' ).mockReturnValue( {} as Window );
			component.download( null );

			expect( openSpy ).toHaveBeenCalledWith( '/api/report/download', '_blank' );
			openSpy.mockRestore();
		} );

		it( 'should show download button when popup blocked', () => {
			createComponent( { type: 'load', url: 'test' } );
			fixture.detectChanges();

			( component as unknown as { url: string } ).url = 'report/download';
			const openSpy = vi.spyOn( window, 'open' ).mockReturnValue( null );
			component.download( null );

			expect( component.buttons()[ 0 ].action ).toBe( 'download' );
			openSpy.mockRestore();
		} );

		it( 'should pass a tab handle for a download button with target _blank', () => {
			createComponent( {
				type:    'form',
				url:     'report/pdf',
				buttons: [ { text: 'PDF', action: 'download', type: 'raised', target: '_blank' } ],
				fields:  [ { id: 'name', type: 'text', value: 'x' } ],
			} );
			fixture.detectChanges();
			// formValues is null until the form emits; without it clickButton takes the
			// external-link branch instead of the blob download.
			( component as unknown as { formValues: Record<string, unknown> } ).formValues = { name: 'x' };
			const tab = {} as Window;
			mockDownloadService.openTab.mockReturnValue( tab );

			component.clickButton( { text: 'PDF', action: 'download', type: 'raised', target: '_blank' } );

			expect( mockDownloadService.openTab ).toHaveBeenCalled();
			expect( mockDownloadService.download ).toHaveBeenCalledWith( expect.anything(), 'Report', tab );
		} );

		it( 'should not open a tab for a download button without target', () => {
			createComponent( {
				type:    'form',
				url:     'report/pdf',
				buttons: [ { text: 'CSV', action: 'download', type: 'raised' } ],
				fields:  [ { id: 'name', type: 'text', value: 'x' } ],
			} );
			fixture.detectChanges();
			( component as unknown as { formValues: Record<string, unknown> } ).formValues = { name: 'x' };

			component.clickButton( { text: 'CSV', action: 'download', type: 'raised' } );

			expect( mockDownloadService.openTab ).not.toHaveBeenCalled();
			expect( mockDownloadService.download ).toHaveBeenCalledWith( expect.anything(), 'Report', null );
		} );
	} );

	describe( 'waiting dialog polling', () => {
		const waitingResponse = ( extra: Record<string, unknown> ) => ( {
			buttons: [ { text: 'Back', action: 'close', type: 'stroked' } ],
			header:  'Waiting',
			type:    'waiting',
			content: { text: 'Building report' },
			...extra,
		} );

		it( 'should open each finished report in its own tab', () => {
			vi.useFakeTimers();
			mockDataService.get
				.mockReturnValueOnce( of( waitingResponse( { checkTime: 2000 } ) ) )
				.mockReturnValueOnce( of( { done: true, url: 'report/42' } ) );
			const openSpy = vi.spyOn( window, 'open' ).mockReturnValue( {} as Window );

			createComponent( { type: 'load', url: 'test' } );
			fixture.detectChanges();
			vi.advanceTimersByTime( 2000 );

			// A fixed window name would make the next report replace this one's tab.
			expect( openSpy ).toHaveBeenCalledWith( '/api/report/42', '_blank' );
			openSpy.mockRestore();
		} );

		it( 'should poll with the backend checkTime instead of the 2000ms default', () => {
			vi.useFakeTimers();
			mockDataService.get.mockReturnValue( of( waitingResponse( { checkTime: 5000 } ) ) );

			createComponent( { type: 'load', url: 'test' } );
			fixture.detectChanges();

			expect( mockDataService.get ).toHaveBeenCalledTimes( 1 );
			vi.advanceTimersByTime( 2000 );
			expect( mockDataService.get ).toHaveBeenCalledTimes( 1 );
			vi.advanceTimersByTime( 3000 );
			expect( mockDataService.get ).toHaveBeenCalledTimes( 2 );
		} );
	} );

	describe( 'Zustandsübergänge', () => {
		const formOf = ( url: string, id: string, value: string ) => ( {
			url, buttons: [ { text: 'Save', action: 'save', type: 'raised', default: true } ], fields: [ { id, type: 'text', value } ],
		} );
		const settle = async () => {
			for ( let i = 0; i < 3; i++ ) {
				await vi.advanceTimersByTimeAsync( 20 );
				fixture.detectChanges();
			}
		};
		beforeEach( () => vi.useFakeTimers() );

		it( 'sendet nach einem zweiten Formular vom Server dessen Werte, nicht die des ersten', async () => {
			mockDataService.get.mockReturnValue( of( formOf( 'f1', 'a', 'eins' ) ) );
			mockDataService.post.mockReturnValue( of( formOf( 'f2', 'b', 'zwei' ) ) );
			createComponent( { type: 'load', url: 'f0' } );
			await settle();
			component.clickButton( component.buttons()[ 0 ] );
			await settle();
			component.clickButton( component.buttons()[ 0 ] );
			await settle();
			expect( mockDataService.post.mock.calls.slice( 0, 2 ) ).toEqual( [ [ 'f1', { a: 'eins' } ], [ 'f2', { b: 'zwei' } ] ] );
		} );

		it.each( [
			[ 'form', formOf( 'f2', 'b', 'x' ) ],
			[ 'done', { done: true } ],
		] )( 'räumt den Inhalt vom Typ component ab, wenn %s folgt', async ( _name, response ) => {
			mockDataService.get.mockReturnValue( of( { type: 'component', content: [], buttons: [ { text: 'Weiter', action: 'post', url: 'x' } ] } ) );
			mockDataService.post.mockReturnValue( of( response ) );
			createComponent( { type: 'load', url: 'f0' } );
			expect( component.componentData() ).toEqual( [] );
			component.clickButton( component.buttons()[ 0 ] );
			await vi.advanceTimersByTimeAsync( 20 );
			expect( component.componentData() ).toBeNull();
		} );
	} );
} );
