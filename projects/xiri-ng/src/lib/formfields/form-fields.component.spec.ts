import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { TestBed, ComponentFixture } from '@angular/core/testing';
import { Component, signal, viewChild } from '@angular/core';
import { delay, of, Subject, throwError } from 'rxjs';
import { By } from '@angular/platform-browser';
import { MatSelect } from '@angular/material/select';
import { MatOption } from '@angular/material/core';
import { MatDialog } from '@angular/material/dialog';
import { XiriFormFieldsComponent } from './form-fields.component';
import { XiriDateComponent } from './date/date.component';
import { XiriVolumeComponent } from './volume/volume.component';
import { XiriChipsComponent } from './chips/chips.component';
import { XiriFileComponent } from './file/file.component';
import { XiriFormField, XiriFormFieldConditionOperator } from './field.interface';
import { FormControlName, NgControl, UntypedFormGroup } from '@angular/forms';
import { XiriDataServiceConfig } from '../services/data.service';
import { XiriSnackbarService } from '../services/snackbar.service';
import { XiriLocaleService } from '../services/locale.service';
import { HttpClient } from '@angular/common/http';
import { provideDateFnsAdapter } from '@angular/material-date-fns-adapter';
import { MAT_DATE_LOCALE } from '@angular/material/core';
import { enUS } from 'date-fns/locale/en-US';

@Component( {
	selector: 'xiri-form-fields-test-host',
	template: `<xiri-form-fields
		[form]="fields()"
		[display]="display()"
		[disabled]="disabled()"
		[check]="checkSubject"
		[serverErrors]="serverErrors()"
		(formChange)="onFormChange($event)" />`,
	imports: [ XiriFormFieldsComponent ],
} )
class TestHostComponent {
	fields = signal<XiriFormField[] | null>( null );
	display = signal<'full' | 'line' | 'small'>( 'full' );
	disabled = signal<boolean>( false );
	serverErrors = signal<Record<string, string> | null>( null );
	checkSubject = new Subject<void>();
	formChangeEvents: UntypedFormGroup[] = [];
	formFields = viewChild.required( XiriFormFieldsComponent );

	onFormChange( event: UntypedFormGroup ) {
		this.formChangeEvents.push( event );
	}
}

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

describe( 'XiriFormFieldsComponent', () => {
	let fixture: ComponentFixture<TestHostComponent>;
	let host: TestHostComponent;
	let component: XiriFormFieldsComponent;

	let httpStub: { get: ReturnType<typeof vi.fn>; post: ReturnType<typeof vi.fn> };
	let snackbarStub: { error: ReturnType<typeof vi.fn>; handleResponse: ReturnType<typeof vi.fn> };
	let dialogStub: { open: ReturnType<typeof vi.fn> };

	beforeEach( () => {
		stubLocalStorage();
		dialogStub = { open: vi.fn() };

		httpStub = { get: vi.fn().mockReturnValue( of( {} ) ), post: vi.fn().mockReturnValue( of( {} ) ) };
		// handleResponse gehört zum Vertrag: XiriDataService ruft es in einem tap auf jeder Antwort.
		snackbarStub = { error: vi.fn(), handleResponse: vi.fn() };

		TestBed.configureTestingModule( {
			imports: [ TestHostComponent ],
			providers: [
				{ provide: XiriDataServiceConfig, useValue: { api: '/api/' } },
				{ provide: HttpClient, useValue: httpStub },
				{ provide: XiriSnackbarService, useValue: snackbarStub },
				{ provide: MatDialog, useValue: dialogStub },
				{ provide: MAT_DATE_LOCALE, useValue: enUS },
				...provideDateFnsAdapter(),
			],
		} );

		fixture = TestBed.createComponent( TestHostComponent );
		host = fixture.componentInstance;
		fixture.detectChanges();
		component = host.formFields();
	} );

	afterEach( () => {
		vi.unstubAllGlobals();
	} );

	it( 'should create', () => {
		expect( component ).toBeTruthy();
	} );

	it( 'should have empty form group initially', () => {
		expect( Object.keys( component.formGroup.controls ).length ).toBe( 0 );
	} );

	describe( 'field creation', () => {
		it( 'should create form controls for text fields', () => {
			host.fields.set( [
				{ id: 'name', type: 'text', value: 'Alice' },
				{ id: 'email', type: 'text', value: 'alice@test.com' },
			] );
			fixture.detectChanges();

			expect( component.formGroup.get( 'name' ) ).toBeTruthy();
			expect( component.formGroup.get( 'email' ) ).toBeTruthy();
			expect( component.formGroup.get( 'name' )!.value ).toBe( 'Alice' );
		} );

		it( 'should default text field value to empty string', () => {
			host.fields.set( [ { id: 'name', type: 'text' } ] );
			fixture.detectChanges();

			expect( component.formGroup.get( 'name' )!.value ).toBe( '' );
		} );

		it( 'should default textarea value to empty string', () => {
			host.fields.set( [ { id: 'desc', type: 'textarea' } ] );
			fixture.detectChanges();

			expect( component.formGroup.get( 'desc' )!.value ).toBe( '' );
		} );

		// Go sendet Präfix/Suffix für jeden Text-Subtyp, auch für textarea/html.
		it( 'textarea zeigt Text- und Icon-Präfix/-Suffix', () => {
			host.fields.set( [ {
				id: 'desc', type: 'textarea',
				textPrefix: 'vor', textSuffix: 'nach', iconPrefix: 'notes', iconSuffix: 'edit',
			} ] );
			fixture.detectChanges();

			const formField: HTMLElement = fixture.nativeElement.querySelector( 'mat-form-field' );
			expect( formField.querySelector( 'textarea' ) ).toBeTruthy();
			expect( formField.querySelector( '[matTextPrefix]' )?.textContent?.trim() ).toBe( 'vor' );
			expect( formField.querySelector( '[matTextSuffix]' )?.textContent?.trim() ).toBe( 'nach' );
			expect( formField.querySelector( 'mat-icon[matPrefix]' )?.textContent?.trim() ).toBe( 'notes' );
			expect( formField.querySelector( 'mat-icon[matSuffix]' )?.textContent?.trim() ).toBe( 'edit' );
		} );

		it( 'should default bool value to false', () => {
			host.fields.set( [ { id: 'active', type: 'bool' } ] );
			fixture.detectChanges();

			expect( component.formGroup.get( 'active' )!.value ).toBe( false );
		} );

		it( 'should handle email type as text with email subtype', () => {
			host.fields.set( [ { id: 'email', type: 'email', value: '' } ] );
			fixture.detectChanges();

			const fields = component.fields()!;
			expect( fields[ 0 ].type ).toBe( 'text' );
			expect( fields[ 0 ].subtype ).toBe( 'email' );
		} );

		it( 'should handle password type', () => {
			host.fields.set( [ { id: 'pwd', type: 'password', value: '' } ] );
			fixture.detectChanges();

			const fields = component.fields()!;
			expect( fields[ 0 ].subtype ).toBe( 'password' );
			expect( fields[ 0 ].pwdhide ).toBe( true );
		} );

		it( 'should set class to xcol if not specified', () => {
			host.fields.set( [ { id: 'f1', type: 'text', value: '' } ] );
			fixture.detectChanges();

			expect( component.fields()![ 0 ].class ).toBe( 'xcol' );
		} );

		it( 'should preserve custom class', () => {
			host.fields.set( [ { id: 'f1', type: 'text', value: '', class: 'custom' } ] );
			fixture.detectChanges();

			expect( component.fields()![ 0 ].class ).toBe( 'custom' );
		} );

		it( 'should apply formtype to type', () => {
			host.fields.set( [ { id: 'f1', type: 'text', formtype: 'number', value: 0 } ] );
			fixture.detectChanges();

			expect( component.fields()![ 0 ].type ).toBe( 'number' );
		} );
	} );

	describe( 'redundant placeholder', () => {
		// hide gilt für jeden Feldtyp, auch für reine Anzeigefelder (xiri-go SetHide).
		it( 'blendet auch Anzeigefelder mit hide aus', () => {
			host.fields.set( [
				{ id: 'i', type: 'info', value: 'geheim', hide: true },
				{ id: 'h', type: 'header', value: 'Kopf', hide: true },
				{ id: 'hc', type: 'header', value: 'Kopf', collapsible: true, hide: true },
				{ id: 'd', type: 'divider', value: 'Trenner', hide: true },
				{ id: 'x', type: 'html', value: '<b>roh</b>', hide: true },
			] );
			fixture.detectChanges();

			const els: HTMLElement[] = Array.from( fixture.nativeElement.querySelectorAll( '.info, .header, .divider, .html' ) );
			expect( els.length ).toBe( 5 );
			expect( els.every( el => el.hidden ) ).toBe( true );
		} );

		// Ein versteckter Header hat keinen bedienbaren Schalter: seine Sektion darf nicht zugeklappt starten.
		it( 'klappt die Sektion eines versteckten Headers nicht zu', () => {
			host.fields.set( [
				{ id: 'h', type: 'header', value: 'Kopf', collapsible: true, collapsed: true, hide: true },
				{ id: 'name', type: 'text' },
			] );
			fixture.detectChanges();

			expect( fixture.nativeElement.querySelectorAll( 'input' ).length ).toBe( 1 );
		} );

		it( 'lässt versteckte Header und Divider eine zugeklappte Sektion nicht beenden', () => {
			host.fields.set( [
				{ id: 'a', type: 'header', value: 'A', collapsible: true, collapsed: true },
				{ id: 'b', type: 'header', value: 'B', hide: true },
				{ id: 'c', type: 'text' },
				{ id: 'd', type: 'divider', hide: true },
				{ id: 'e', type: 'text' },
			] );
			fixture.detectChanges();

			expect( fixture.nativeElement.querySelectorAll( 'input' ).length ).toBe( 0 );
		} );

		it( 'should not repeat the label as a placeholder on a text field', () => {
			host.fields.set( [ { id: 'name', type: 'text', name: 'Full Name', value: '' } ] );
			fixture.detectChanges();

			const input: HTMLInputElement = fixture.nativeElement.querySelector( 'input' );
			expect( input.getAttribute( 'placeholder' ) ).not.toBe( 'Full Name' );
		} );
	} );

	describe( 'text suggestions', () => {
		const cityField = ( extra: Partial<XiriFormField> = {} ): XiriFormField => ( {
			type: 'text', id: 'city', name: 'Stadt',
			list: [ { id: 'Wien', name: 'Wien' }, { id: 'Graz', name: 'Graz' }, { id: 'Linz', name: 'Linz' } ], ...extra
		} );
		// Der Trigger schreibt den Initialwert in einer Microtask (writeValue ist async): erst rendern
		// und stabilisieren, dann tippen - sonst überschreibt writeValue den simulierten Text.
		const render = async ( fields: XiriFormField[] ) => {
			host.fields.set( fields );
			fixture.detectChanges();
			await fixture.whenStable();
			await vi.runAllTimersAsync();
		};
		const cityInput = () => fixture.nativeElement.querySelector( 'input[type="text"]' ) as HTMLInputElement;
		const typeInto = async ( text: string, input: HTMLInputElement = cityInput() ) => {
			input.focus();
			input.value = text;
			input.dispatchEvent( new Event( 'input' ) );
			fixture.detectChanges();
			await fixture.whenStable();
			expect( input.value ).toBe( text );
			return input;
		};
		const panelOptions = () => Array.from( document.querySelectorAll( '.mat-mdc-autocomplete-panel mat-option' ) ) as HTMLElement[];
		const panelTexts = () => panelOptions().map( o => o.textContent?.trim() );
		const ENTER = { key: 'Enter', keyCode: 13 }; // Material wertet keyCode aus; JSDOM liefert sonst 0

		beforeEach( () => vi.useFakeTimers() );
		afterEach( () => {
			vi.useRealTimers();
			document.querySelectorAll( '.cdk-overlay-container' ).forEach( e => e.remove() );
		} );

		it( 'shows filtered suggestions while typing', async () => {
			await render( [ cityField() ] );
			await typeInto( 'gr' );
			expect( panelTexts() ).toEqual( [ 'Graz' ] );
		} );

		it( 'takes over the clicked suggestion as control value', async () => {
			await render( [ cityField() ] );
			await typeInto( 'w' );
			panelOptions()[ 0 ].click();
			fixture.detectChanges();
			expect( component.formGroup.get( 'city' )?.value ).toBe( 'Wien' );
		} );

		it( 'keeps typed text on enter while a suggestion is visible', async () => {
			await render( [ cityField() ] );
			const input = await typeInto( 'gr' ); // Graz ist sichtbar - eine aktive erste Option würde hier zuschlagen
			expect( panelTexts() ).toEqual( [ 'Graz' ] );
			input.dispatchEvent( new KeyboardEvent( 'keydown', ENTER ) );
			fixture.detectChanges();
			expect( component.formGroup.get( 'city' )?.value ).toBe( 'gr' );
		} );

		it( 'keeps free text on blur', async () => {
			await render( [ cityField() ] );
			const input = await typeInto( 'Klagenfurt' );
			input.blur();
			fixture.detectChanges();
			await fixture.whenStable();
			const ctrl = component.formGroup.get( 'city' );
			expect( ctrl?.value ).toBe( 'Klagenfurt' );
			expect( ctrl?.valid ).toBe( true );
		} );

		it( 'does not write into a control disabled while the panel is open', async () => {
			await render( [ cityField() ] );
			await typeInto( 'w' );
			component.formGroup.get( 'city' )?.disable( { emitEvent: false } );
			fixture.detectChanges();
			panelOptions()[ 0 ].click();
			fixture.detectChanges();
			expect( component.formGroup.get( 'city' )?.value ).toBe( 'w' );
		} );

		it( 'shows server suggestions from url after the debounce', async () => {
			httpStub.post.mockReturnValue( of( [ { id: 'Grambach', name: 'Grambach' } ] ) );
			await render( [ cityField( { url: 'City/Search' } ) ] );
			await typeInto( 'gr' );
			vi.advanceTimersByTime( 199 );
			expect( httpStub.post ).not.toHaveBeenCalled();
			vi.advanceTimersByTime( 1 );
			fixture.detectChanges();
			await fixture.whenStable();
			expect( httpStub.post ).toHaveBeenCalledWith( '/api/City/Search', { search: 'gr' } );
			expect( panelTexts() ).toEqual( [ 'Graz', 'Grambach' ] );
		} );

		it( 'sends searchWith context from the real form, also after form replacement', async () => {
			await render( [ { type: 'number', id: 'dept', value: 3 }, cityField( { url: 'City/Search', searchWith: [ 'dept' ] } ) ] );
			await typeInto( 'gr' );
			vi.advanceTimersByTime( 200 );
			expect( httpStub.post ).toHaveBeenCalledWith( '/api/City/Search', { dept: 3, search: 'gr' } );

			await render( [ { type: 'number', id: 'dept', value: 8 }, cityField( { url: 'City/Search', searchWith: [ 'dept' ] } ) ] );
			await typeInto( 'gra' );
			vi.advanceTimersByTime( 200 );
			expect( httpStub.post ).toHaveBeenLastCalledWith( '/api/City/Search', { dept: 8, search: 'gra' } );
		} );

		// Material löscht die Pfeil-Markierung bei jeder Listenänderung; ein später Servertreffer darf sie nicht kosten.
		it( 'keeps the arrow-key marking when server suggestions arrive late (slow connection)', async () => {
			const response = new Subject<unknown>();
			httpStub.post.mockReturnValue( response );
			await render( [ cityField( { url: 'City/Search' } ) ] );
			const input = await typeInto( 'gr' );
			vi.advanceTimersByTime( 200 ); // Request ist raus, Antwort steht noch aus
			input.dispatchEvent( new KeyboardEvent( 'keydown', { key: 'ArrowDown', keyCode: 40 } ) );
			fixture.detectChanges();
			expect( panelOptions()[ 0 ].classList ).toContain( 'mat-mdc-option-active' );

			response.next( [ { id: 'Grambach', name: 'Grambach' } ] );
			fixture.detectChanges();
			await fixture.whenStable();
			vi.advanceTimersByTime( 1 ); // Material reagiert auf options.changes mit delay(0)
			fixture.detectChanges();
			expect( panelTexts() ).toEqual( [ 'Graz', 'Grambach' ] );

			input.dispatchEvent( new KeyboardEvent( 'keydown', ENTER ) );
			fixture.detectChanges();
			await fixture.whenStable();
			expect( component.formGroup.get( 'city' )?.value ).toBe( 'Graz' );
		} );

		it( 'renders a text field without suggestions with the plain value accessor', () => {
			host.fields.set( [ { type: 'text', id: 'plain', name: 'Plain' } ] );
			fixture.detectChanges();
			const input = fixture.nativeElement.querySelector( 'input' ) as HTMLInputElement;
			expect( input.getAttribute( 'role' ) ).toBeNull();
			expect( input.getAttribute( 'autocomplete' ) ).toBe( 'Plain' );
			expect( fixture.nativeElement.querySelector( 'mat-autocomplete' ) ).toBeNull();
			component.formGroup.get( 'plain' )?.setValue( 'sync' );
			expect( input.value ).toBe( 'sync' ); // DefaultValueAccessor schreibt synchron, der Trigger-Accessor nicht
		} );
	} );

	// Fixed subscript height clips a two-line hint, and the clipped text overlaps the next field row.
	it( 'gives every form field a dynamically sized subscript', () => {
		const hint = 'Liste kommt mit dem Formular, freie Eingabe möglich';
		host.fields.set( [
			{ id: 'text', type: 'text', hint },
			{ id: 'number', type: 'number', hint },
			{ id: 'password', type: 'password', hint },
			{ id: 'select', type: 'select', array: [ 'a', 'b' ], hint },
			{ id: 'date', type: 'date', hint },
			{ id: 'yearmonth', type: 'yearmonth', hint },
			{ id: 'daterange', type: 'daterange', hint },
			{ id: 'datetimerange', type: 'datetimerange', hint },
			{ id: 'textarea', type: 'textarea', hint },
			{ id: 'volume', type: 'volume', value: [ 0, 0, 0 ], hint },
			{ id: 'file', type: 'file', hint },
			{ id: 'timelimit', type: 'timelimit', hint },
			{ id: 'chips', type: 'chips', value: [ 'Alpha' ], list: [ { id: 'Alpha', name: 'Alpha' } ], hint },
		] as XiriFormField[] );
		fixture.detectChanges();

		const wrappers: HTMLElement[] = Array.from( fixture.nativeElement.querySelectorAll( '.mat-mdc-form-field-subscript-wrapper' ) );
		expect( wrappers.length ).toBeGreaterThanOrEqual( 13 );
		const fixed = wrappers.filter( w => !w.classList.contains( 'mat-mdc-form-field-subscript-dynamic-size' ) )
		                      .map( w => w.closest( 'mat-form-field' )?.className );
		expect( fixed ).toEqual( [] );
	} );

	describe( 'select field handling', () => {
		it( 'should transform array into list for select', () => {
			host.fields.set( [ {
				id: 'color',
				type: 'select',
				array: [ 'red', 'blue', 'green' ],
			} ] );
			fixture.detectChanges();

			const field = component.fields()![ 0 ];
			expect( field.list ).toBeTruthy();
			expect( field.list!.length ).toBe( 3 );
			expect( field.list![ 0 ] ).toEqual( { id: 'red', name: 'red' } );
		} );

		it( 'should set default value for model select to first item', () => {
			host.fields.set( [ {
				id: 'item',
				type: 'model',
				list: [ { id: 1, name: 'First' }, { id: 2, name: 'Second' } ],
			} ] );
			fixture.detectChanges();

			expect( component.formGroup.get( 'item' )!.value ).toBe( 1 );
		} );

		it( 'should set default value for non-model select to empty array', () => {
			host.fields.set( [ {
				id: 'items',
				type: 'select',
				list: [ { id: 1, name: 'A' } ],
			} ] );
			fixture.detectChanges();

			expect( component.formGroup.get( 'items' )!.value ).toEqual( [] );
		} );

		it( 'should set serverSideSearch when url is provided', () => {
			host.fields.set( [ {
				id: 'user',
				type: 'object',
				list: [ { id: 1, name: 'User' } ],
				url: '/api/search',
			} ] );
			fixture.detectChanges();

			expect( component.fields()![ 0 ].serverSideSearch ).toBe( true );
		} );

		// xiri-go SelectField mit String-Options: die IDs müssen als String zurückkommen, nicht als Zahl.
		it.each( [
			{ multiple: false, value: 'allow', want: 'deny' },
			{ multiple: true, value: [], want: [ 'deny' ] },
		] )( 'gibt String-IDs unverändert zurück (multiple=$multiple)', async ( { multiple, value, want } ) => {
			host.fields.set( [ {
				id: 'action',
				type: 'select',
				multiple,
				search: false,
				value,
				list: [ { id: 'allow', name: 'Erlauben' }, { id: 'deny', name: 'Verweigern' } ],
			} as XiriFormField ] );
			await fixture.whenStable();
			const matSelect = fixture.debugElement.query( By.directive( MatSelect ) ).componentInstance as MatSelect;
			matSelect.open();
			await fixture.whenStable();

			( matSelect.panel.nativeElement as HTMLElement ).querySelectorAll<HTMLElement>( 'mat-option' )[ 1 ].click();
			await fixture.whenStable();

			expect( component.formGroup.get( 'action' )!.value ).toEqual( want );
		} );
	} );

	describe( 'radio field handling', () => {
		it( 'rendert eine mat-radio-button pro Option', () => {
			host.fields.set( [ {
				id: 'anrede',
				type: 'radio',
				name: 'Anrede',
				array: [ 'f', 'm' ],
			} ] );
			fixture.detectChanges();

			const radios = fixture.nativeElement.querySelectorAll( 'mat-radio-button' );
			expect( radios.length ).toBe( 2 );
		} );

		it( 'should transform array into list for radio', () => {
			host.fields.set( [ {
				id: 'anrede',
				type: 'radio',
				array: [ 'f', 'm' ],
			} ] );
			fixture.detectChanges();

			const field = component.fields()![ 0 ];
			expect( field.list ).toEqual( [ { id: 'f', name: 'f' }, { id: 'm', name: 'm' } ] );
			expect( field.multiple ).toBe( false );
		} );

		it( 'should default value to first list item', () => {
			host.fields.set( [ {
				id: 'anrede',
				type: 'radio',
				list: [ { id: 'f', name: 'Frau' }, { id: 'm', name: 'Herr' } ],
			} ] );
			fixture.detectChanges();

			expect( component.formGroup.get( 'anrede' )!.value ).toBe( 'f' );
		} );

		it( 'should update the form control when the user clicks a radio option in the DOM', () => {
			host.fields.set( [ {
				id: 'anrede',
				type: 'radio',
				list: [ { id: 'f', name: 'Frau' }, { id: 'm', name: 'Herr' } ],
			} ] );
			fixture.detectChanges();

			const inputs: NodeListOf<HTMLInputElement> =
				fixture.nativeElement.querySelectorAll( 'mat-radio-button input[type="radio"]' );
			expect( inputs.length ).toBe( 2 );

			inputs[ 1 ].click();
			fixture.detectChanges();

			expect( component.formGroup.get( 'anrede' )!.value ).toBe( 'm' );
		} );
	} );

	describe( 'select all toggle (selectAll)', () => {
		const LIST = [ { id: 1, name: 'A' }, { id: 2, name: 'AB' }, { id: 3, name: 'B', disabled: true } ];

		async function render( field: Partial<XiriFormField> ) {
			host.fields.set( [ { id: 'tags', type: 'select', multiple: true, selectAll: true, search: false, value: [ 1 ], list: LIST, ...field } as XiriFormField ] );
			await fixture.whenStable();
			const matSelect = fixture.debugElement.query( By.directive( MatSelect ) ).componentInstance as MatSelect;
			matSelect.open();
			await fixture.whenStable();
			return { matSelect, panel: matSelect.panel.nativeElement as HTMLElement };
		}

		function checkbox( panel: HTMLElement ): HTMLInputElement | null {
			return panel.querySelector( '.mat-select-search-toggle-all-checkbox input' );
		}

		async function click( panel: HTMLElement ) {
			checkbox( panel )!.click();
			await fixture.whenStable();
		}

		// Tippt wie der User ins Suchfeld von ngx-mat-select-search; das treibt xiriSelect.formControl.
		async function type( panel: HTMLElement, text: string ) {
			const input = panel.querySelector<HTMLInputElement>( 'ngx-mat-select-search input.mat-select-search-input:not(.mat-select-search-hidden)' )!;
			input.value = text;
			input.dispatchEvent( new Event( 'input' ) );
			await fixture.whenStable();
		}

		it( 'wählt und entwählt per Klick alle wählbaren Optionen, disabled bleibt außen vor', async () => {
			const { matSelect, panel } = await render( {} );
			const ctrl = component.formGroup.get( 'tags' )!;

			expect( checkbox( panel ) ).not.toBeNull();
			expect( checkbox( panel )!.indeterminate ).toBe( true );

			await click( panel );
			expect( ctrl.value ).toEqual( [ 1, 2 ] );
			expect( checkbox( panel )!.checked ).toBe( true );

			await click( panel );
			expect( ctrl.value ).toEqual( [] );
			expect( checkbox( panel )!.checked ).toBe( false );
			expect( ctrl.dirty ).toBe( true );
			matSelect.close();
		} );

		it( 'lässt required nach „Keine“ fehlschlagen', async () => {
			const { matSelect, panel } = await render( { required: true } );
			const ctrl = component.formGroup.get( 'tags' )!;

			await click( panel );
			await click( panel );

			expect( ctrl.value ).toEqual( [] );
			expect( ctrl.invalid ).toBe( true );
			matSelect.close();
		} );

		it( 'wirkt bei aktiver Suche nur auf die gefilterten Optionen und folgt externem setValue', async () => {
			const { matSelect, panel } = await render( { search: true, list: [ { id: 1, name: 'A' }, { id: 2, name: 'AB' }, { id: 3, name: 'B' } ] } );
			const ctrl = component.formGroup.get( 'tags' )!;

			await type( panel, 'A' );
			await click( panel );
			expect( ctrl.value ).toEqual( [ 1, 2 ] );

			await click( panel );
			expect( ctrl.value ).toEqual( [] );

			await type( panel, '' );
			expect( panel.querySelectorAll( 'mat-option:not(.contains-mat-select-search)' ).length ).toBe( 3 );
			expect( ctrl.value ).toEqual( [] );

			ctrl.setValue( [ 3 ] );
			await fixture.whenStable();
			expect( checkbox( panel )!.indeterminate ).toBe( true );
			matSelect.close();
		} );

		it( 'blendet die Checkbox aus, wenn kein Treffer wählbar ist', async () => {
			const { matSelect, panel } = await render( { search: true } );

			await type( panel, 'ZZZ' );

			expect( checkbox( panel ) ).toBeNull();
			matSelect.close();
		} );

		it( 'rendert ohne selectAll weiterhin den Zweig ohne Suche', async () => {
			const { matSelect, panel } = await render( { selectAll: undefined } );
			expect( panel.querySelector( 'ngx-mat-select-search' ) ).toBeNull();
			matSelect.close();
		} );

		it( 'zeigt bei Single-Select trotz selectAll keine Checkbox', async () => {
			const { matSelect, panel } = await render( { multiple: undefined, value: 1, search: true } );
			expect( panel.querySelector( 'ngx-mat-select-search' ) ).not.toBeNull();
			expect( checkbox( panel ) ).toBeNull();
			matSelect.close();
		} );
	} );

	describe( 'treeselect field handling', () => {
		it( 'should set tree=true for treeselect', () => {
			host.fields.set( [ {
				id: 'tree',
				type: 'treeselect',
				value: [],
			} ] );
			fixture.detectChanges();

			expect( component.fields()![ 0 ].tree ).toBe( true );
		} );

		it( 'should set tree=false for multiselect', () => {
			host.fields.set( [ {
				id: 'multi',
				type: 'multiselect',
				value: [],
			} ] );
			fixture.detectChanges();

			expect( component.fields()![ 0 ].tree ).toBe( false );
			expect( component.fields()![ 0 ].type ).toBe( 'treeselect' );
		} );
	} );

	describe( 'volume and date fields', () => {
		it( 'should force required on volume', () => {
			host.fields.set( [ { id: 'vol', type: 'volume', value: [ 0, 0, 0 ] } ] );
			fixture.detectChanges();

			expect( component.fields()![ 0 ].required ).toBe( true );
		} );

		it( 'should set type to date for datetime', () => {
			host.fields.set( [ { id: 'dt', type: 'datetime', value: '' } ] );
			fixture.detectChanges();

			expect( component.fields()![ 0 ].type ).toBe( 'date' );
			expect( component.fields()![ 0 ].class ).toContain( 'datetime' );
		} );

		it( 'should keep type yearmonth and add yearmonth class', () => {
			host.fields.set( [ { id: 'ym', type: 'yearmonth', value: '' } ] );
			fixture.detectChanges();

			expect( component.fields()![ 0 ].type ).toBe( 'yearmonth' );
			expect( component.fields()![ 0 ].class ).toContain( 'yearmonth' );
			expect( component.fields()![ 0 ].required ).toBe( true );
		} );

		it( 'should not force required when explicitly set false on yearmonth', () => {
			host.fields.set( [ { id: 'ym', type: 'yearmonth', required: false, value: '' } ] );
			fixture.detectChanges();
			expect( component.fields()![ 0 ].required ).toBe( false );
		} );
	} );

	describe( 'bool field handling', () => {
		it( 'should use placeholder as name when name is undefined', () => {
			host.fields.set( [ {
				id: 'check',
				type: 'bool',
				placeholder: 'Is Active',
			} ] );
			fixture.detectChanges();

			expect( component.fields()![ 0 ].name ).toBe( 'Is Active' );
		} );
	} );

	describe( 'validations', () => {
		it( 'should add required validator when field.required is true', () => {
			host.fields.set( [ {
				id: 'name',
				type: 'text',
				required: true,
				value: '',
			} ] );
			fixture.detectChanges();

			const control = component.formGroup.get( 'name' )!;
			expect( control.valid ).toBe( false );
			control.setValue( 'test' );
			expect( control.valid ).toBe( true );
		} );

		it( 'should add minLength validator', () => {
			host.fields.set( [ {
				id: 'code',
				type: 'text',
				min: 3,
				value: 'ab',
			} ] );
			fixture.detectChanges();

			const control = component.formGroup.get( 'code' )!;
			expect( control.valid ).toBe( false );
			control.setValue( 'abc' );
			expect( control.valid ).toBe( true );
		} );

		it( 'should add maxLength validator', () => {
			host.fields.set( [ {
				id: 'code',
				type: 'text',
				max: 5,
				value: '123456',
			} ] );
			fixture.detectChanges();

			const control = component.formGroup.get( 'code' )!;
			expect( control.valid ).toBe( false );
			control.setValue( '12345' );
			expect( control.valid ).toBe( true );
		} );

		it( 'should add min validator for number type', () => {
			host.fields.set( [ {
				id: 'count',
				type: 'number',
				min: 5,
				value: 3,
			} ] );
			fixture.detectChanges();

			const control = component.formGroup.get( 'count' )!;
			expect( control.valid ).toBe( false );
			control.setValue( 10 );
			expect( control.valid ).toBe( true );
		} );

		it( 'should add max validator for number type', () => {
			host.fields.set( [ {
				id: 'count',
				type: 'number',
				max: 10,
				value: 15,
			} ] );
			fixture.detectChanges();

			const control = component.formGroup.get( 'count' )!;
			expect( control.valid ).toBe( false );
			control.setValue( 8 );
			expect( control.valid ).toBe( true );
		} );

		it( 'should add pattern validator', () => {
			host.fields.set( [ {
				id: 'code',
				type: 'text',
				pattern: '^[A-Z]+$',
				value: 'abc',
			} ] );
			fixture.detectChanges();

			const control = component.formGroup.get( 'code' )!;
			expect( control.valid ).toBe( false );
			control.setValue( 'ABC' );
			expect( control.valid ).toBe( true );
		} );

		it( 'should add email validator for email subtype', () => {
			host.fields.set( [ {
				id: 'email',
				type: 'email',
				value: 'invalid',
			} ] );
			fixture.detectChanges();

			const control = component.formGroup.get( 'email' )!;
			expect( control.valid ).toBe( false );
			control.setValue( 'test@example.com' );
			expect( control.valid ).toBe( true );
		} );

		it( 'should skip custom validations if validations array is provided', () => {
			host.fields.set( [ {
				id: 'custom',
				type: 'text',
				value: '',
				validations: [],
			} ] );
			fixture.detectChanges();

			const control = component.formGroup.get( 'custom' )!;
			// No validators, so empty string should be valid
			expect( control.valid ).toBe( true );
		} );
	} );

	describe( 'formChange output', () => {
		it( 'should emit formChange on value changes', async () => {
			host.fields.set( [ { id: 'name', type: 'text', value: '' } ] );
			fixture.detectChanges();
			await new Promise( r => queueMicrotask( () => r( undefined ) ) );
			host.formChangeEvents = [];

			component.formGroup.get( 'name' )!.setValue( 'new value' );
			await new Promise( r => queueMicrotask( () => r( undefined ) ) );

			expect( host.formChangeEvents.length ).toBeGreaterThan( 0 );
		} );

		it( 'should not emit when value does not change', async () => {
			host.fields.set( [ { id: 'name', type: 'text', value: 'same' } ] );
			fixture.detectChanges();
			await new Promise( r => queueMicrotask( () => r( undefined ) ) );
			host.formChangeEvents = [];

			// Set same value
			component.formGroup.get( 'name' )!.setValue( 'same' );
			await new Promise( r => queueMicrotask( () => r( undefined ) ) );

			expect( host.formChangeEvents.length ).toBe( 0 );
		} );
	} );

	describe( 'isFieldVisible / showWhen', () => {
		it( 'excludes a hidden field from formGroup.value and validity', () => {
			host.fields.set( [
				{ id: 'type', type: 'text', value: 'A' },
				{
					id: 'detail',
					type: 'text',
					value: '',
					required: true,
					showWhen: { field: 'type', operator: 'equals', value: 'A' },
				},
			] );
			fixture.detectChanges();

			// sichtbar + leer + required → invalid, Wert enthalten
			expect( component.formGroup.valid ).toBe( false );
			expect( 'detail' in component.formGroup.value ).toBe( true );

			component.formGroup.get( 'type' )!.setValue( 'B' );
			fixture.detectChanges();

			expect( component.isFieldVisible( component.fields()![ 1 ] ) ).toBe( false );
			expect( 'detail' in component.formGroup.value ).toBe( false );
			expect( component.formGroup.valid ).toBe( true );

			component.formGroup.get( 'type' )!.setValue( 'A' );
			fixture.detectChanges();

			expect( 'detail' in component.formGroup.value ).toBe( true );
			expect( component.formGroup.valid ).toBe( false );
		} );

		it( 'keeps a backend-disabled field disabled when it becomes visible again', () => {
			host.fields.set( [
				{ id: 'type', type: 'text', value: 'B' },
				{
					id: 'detail',
					type: 'text',
					value: 'x',
					disabled: true,
					showWhen: { field: 'type', operator: 'equals', value: 'A' },
				},
			] );
			fixture.detectChanges();

			component.formGroup.get( 'type' )!.setValue( 'A' );
			fixture.detectChanges();

			expect( component.formGroup.get( 'detail' )!.disabled ).toBe( true );
		} );

		it( 'should return true when no showWhen condition', () => {
			host.fields.set( [
				{ id: 'name', type: 'text', value: '' },
			] );
			fixture.detectChanges();

			const fields = component.fields()!;
			expect( component.isFieldVisible( fields[ 0 ] ) ).toBe( true );
		} );

		it( 'should evaluate equals condition', () => {
			host.fields.set( [
				{ id: 'type', type: 'text', value: 'A' },
				{
					id: 'detail',
					type: 'text',
					value: '',
					showWhen: { field: 'type', operator: 'equals', value: 'A' },
				},
			] );
			fixture.detectChanges();

			const fields = component.fields()!;
			expect( component.isFieldVisible( fields[ 1 ] ) ).toBe( true );

			component.formGroup.get( 'type' )!.setValue( 'B' );
			expect( component.isFieldVisible( fields[ 1 ] ) ).toBe( false );
		} );

		it( 'should evaluate notEquals condition', () => {
			host.fields.set( [
				{ id: 'type', type: 'text', value: 'A' },
				{
					id: 'detail',
					type: 'text',
					value: '',
					showWhen: { field: 'type', operator: 'notEquals', value: 'B' },
				},
			] );
			fixture.detectChanges();

			const fields = component.fields()!;
			expect( component.isFieldVisible( fields[ 1 ] ) ).toBe( true );

			component.formGroup.get( 'type' )!.setValue( 'B' );
			expect( component.isFieldVisible( fields[ 1 ] ) ).toBe( false );
		} );

		it( 'should evaluate contains condition', () => {
			host.fields.set( [
				{ id: 'tags', type: 'text', value: 'hello world' },
				{
					id: 'detail',
					type: 'text',
					value: '',
					showWhen: { field: 'tags', operator: 'contains', value: 'world' },
				},
			] );
			fixture.detectChanges();

			const fields = component.fields()!;
			expect( component.isFieldVisible( fields[ 1 ] ) ).toBe( true );

			component.formGroup.get( 'tags' )!.setValue( 'hello' );
			expect( component.isFieldVisible( fields[ 1 ] ) ).toBe( false );
		} );

		it( 'should evaluate greaterThan condition', () => {
			host.fields.set( [
				{ id: 'count', type: 'number', value: 10 },
				{
					id: 'detail',
					type: 'text',
					value: '',
					showWhen: { field: 'count', operator: 'greaterThan', value: 5 },
				},
			] );
			fixture.detectChanges();

			const fields = component.fields()!;
			expect( component.isFieldVisible( fields[ 1 ] ) ).toBe( true );

			component.formGroup.get( 'count' )!.setValue( 3 );
			expect( component.isFieldVisible( fields[ 1 ] ) ).toBe( false );
		} );

		it( 'should evaluate lessThan condition', () => {
			host.fields.set( [
				{ id: 'count', type: 'number', value: 3 },
				{
					id: 'detail',
					type: 'text',
					value: '',
					showWhen: { field: 'count', operator: 'lessThan', value: 5 },
				},
			] );
			fixture.detectChanges();

			const fields = component.fields()!;
			expect( component.isFieldVisible( fields[ 1 ] ) ).toBe( true );

			component.formGroup.get( 'count' )!.setValue( 10 );
			expect( component.isFieldVisible( fields[ 1 ] ) ).toBe( false );
		} );

		it( 'should evaluate in condition', () => {
			host.fields.set( [
				{ id: 'status', type: 'text', value: 'active' },
				{
					id: 'detail',
					type: 'text',
					value: '',
					showWhen: { field: 'status', operator: 'in', value: [ 'active', 'pending' ] },
				},
			] );
			fixture.detectChanges();

			const fields = component.fields()!;
			expect( component.isFieldVisible( fields[ 1 ] ) ).toBe( true );

			component.formGroup.get( 'status' )!.setValue( 'closed' );
			expect( component.isFieldVisible( fields[ 1 ] ) ).toBe( false );
		} );

		it( 'should evaluate notEmpty condition', () => {
			host.fields.set( [
				{ id: 'name', type: 'text', value: 'filled' },
				{
					id: 'detail',
					type: 'text',
					value: '',
					showWhen: { field: 'name', operator: 'notEmpty' },
				},
			] );
			fixture.detectChanges();

			const fields = component.fields()!;
			expect( component.isFieldVisible( fields[ 1 ] ) ).toBe( true );

			component.formGroup.get( 'name' )!.setValue( '' );
			expect( component.isFieldVisible( fields[ 1 ] ) ).toBe( false );
		} );

		it( 'should evaluate multiple conditions (AND)', () => {
			host.fields.set( [
				{ id: 'type', type: 'text', value: 'A' },
				{ id: 'status', type: 'text', value: 'active' },
				{
					id: 'detail',
					type: 'text',
					value: '',
					showWhen: [
						{ field: 'type', operator: 'equals', value: 'A' },
						{ field: 'status', operator: 'equals', value: 'active' },
					],
				},
			] );
			fixture.detectChanges();

			const fields = component.fields()!;
			expect( component.isFieldVisible( fields[ 2 ] ) ).toBe( true );

			component.formGroup.get( 'type' )!.setValue( 'B' );
			expect( component.isFieldVisible( fields[ 2 ] ) ).toBe( false );
		} );

		it( 'should return false when referenced field does not exist', () => {
			host.fields.set( [
				{
					id: 'detail',
					type: 'text',
					value: '',
					showWhen: { field: 'nonexistent', operator: 'equals', value: 'x' },
				},
			] );
			fixture.detectChanges();

			const fields = component.fields()!;
			expect( component.isFieldVisible( fields[ 0 ] ) ).toBe( false );
		} );

		it( 'should return true for unknown operator', () => {
			host.fields.set( [
				{ id: 'name', type: 'text', value: 'test' },
				{
					id: 'detail',
					type: 'text',
					value: '',
					showWhen: { field: 'name', operator: 'unknownOp' as XiriFormFieldConditionOperator, value: 'x' },
				},
			] );
			fixture.detectChanges();

			const fields = component.fields()!;
			expect( component.isFieldVisible( fields[ 1 ] ) ).toBe( true );
		} );
	} );

	describe( 'collapsible sections', () => {
		it( 'should toggle section collapsed state', () => {
			const header: XiriFormField = {
				id: 'section',
				type: 'header',
				collapsible: true,
			};
			host.fields.set( [ header, { id: 'name', type: 'text', value: '' } ] );
			fixture.detectChanges();

			component.toggleSection( header );
			expect( component.isSectionCollapsed( 'section' ) ).toBe( true );

			component.toggleSection( header );
			expect( component.isSectionCollapsed( 'section' ) ).toBe( false );
		} );

		it( 'should hide fields in collapsed section', () => {
			const header: XiriFormField = {
				id: 'section',
				type: 'header',
				collapsible: true,
			};
			const field: XiriFormField = { id: 'name', type: 'text', value: '' };
			host.fields.set( [ header, field ] );
			fixture.detectChanges();

			component.toggleSection( header );
			expect( component.isFieldVisible( field ) ).toBe( false );
		} );

		// Ein Options-Reload rendert gepatchte Felder als Kopie, damit die Kind-Komponenten eine
		// neue Input-Identität sehen. Die Section-Zuordnung muss dafür über die ID laufen — eine
		// Identitätssuche findet die Kopie nicht und zeigt das Feld fälschlich an.
		it( 'should hide a copied field in a collapsed section', () => {
			const header: XiriFormField = {
				id: 'section',
				type: 'header',
				collapsible: true,
			};
			const field: XiriFormField = { id: 'name', type: 'text', value: '' };
			host.fields.set( [ header, field ] );
			fixture.detectChanges();

			component.toggleSection( header );
			expect( component.isFieldVisible( { ...field } ) ).toBe( false );
		} );

		it( 'should show fields after divider even if section is collapsed', () => {
			const header: XiriFormField = {
				id: 'section',
				type: 'header',
				collapsible: true,
			};
			const divider: XiriFormField = { id: 'div', type: 'divider' };
			const field: XiriFormField = { id: 'name', type: 'text', value: '' };
			host.fields.set( [ header, divider, field ] );
			fixture.detectChanges();

			component.toggleSection( header );
			expect( component.isFieldVisible( field ) ).toBe( true );
		} );

		it( 'should keep stacked sections as siblings when one is collapsed', () => {
			const h1: XiriFormField = { id: 'h1', type: 'header', collapsible: true };
			const b1: XiriFormField = { id: 'b1', type: 'text', value: '' };
			const h2: XiriFormField = { id: 'h2', type: 'header', collapsible: true };
			const b2: XiriFormField = { id: 'b2', type: 'text', value: '' };
			host.fields.set( [ h1, b1, h2, b2 ] );
			fixture.detectChanges();

			component.toggleSection( h1 );

			// Inhalt der ersten Section ist versteckt ...
			expect( component.isFieldVisible( b1 ) ).toBe( false );
			// ... aber die zweite Section bleibt als Geschwister sichtbar (kein Nesting).
			expect( component.isFieldVisible( h2 ) ).toBe( true );
			expect( component.isFieldVisible( b2 ) ).toBe( true );
		} );

		it( 'should not nest initially collapsed sections', () => {
			const h1: XiriFormField = { id: 'h1', type: 'header', collapsible: true, collapsed: false };
			const b1: XiriFormField = { id: 'b1', type: 'text', value: '' };
			const h2: XiriFormField = { id: 'h2', type: 'header', collapsible: true, collapsed: true };
			const b2: XiriFormField = { id: 'b2', type: 'text', value: '' };
			const h3: XiriFormField = { id: 'h3', type: 'header', collapsible: true, collapsed: true };
			const b3: XiriFormField = { id: 'b3', type: 'text', value: '' };
			host.fields.set( [ h1, b1, h2, b2, h3, b3 ] );
			fixture.detectChanges();

			// Alle drei Header sind sichtbar (gestapelt) ...
			expect( component.isFieldVisible( h1 ) ).toBe( true );
			expect( component.isFieldVisible( h2 ) ).toBe( true );
			expect( component.isFieldVisible( h3 ) ).toBe( true );
			// ... nur die Inhalte der initial eingeklappten Sections sind versteckt.
			expect( component.isFieldVisible( b1 ) ).toBe( true );
			expect( component.isFieldVisible( b2 ) ).toBe( false );
			expect( component.isFieldVisible( b3 ) ).toBe( false );
		} );

		it( 'should toggle an inner section without affecting the outer one', () => {
			const h1: XiriFormField = { id: 'h1', type: 'header', collapsible: true };
			const b1: XiriFormField = { id: 'b1', type: 'text', value: '' };
			const h2: XiriFormField = { id: 'h2', type: 'header', collapsible: true };
			const b2: XiriFormField = { id: 'b2', type: 'text', value: '' };
			const h3: XiriFormField = { id: 'h3', type: 'header', collapsible: true };
			host.fields.set( [ h1, b1, h2, b2, h3 ] );
			fixture.detectChanges();

			component.toggleSection( h2 );

			// Toggeln von Section B beeinflusst A und C nicht.
			expect( component.isFieldVisible( h1 ) ).toBe( true );
			expect( component.isFieldVisible( b1 ) ).toBe( true );
			expect( component.isFieldVisible( h3 ) ).toBe( true );
			// Nur der Inhalt von B ist versteckt.
			expect( component.isFieldVisible( b2 ) ).toBe( false );
		} );
	} );

	describe( 'disabled state', () => {
		it( 'should disable form group when disabled input is true', () => {
			host.fields.set( [ { id: 'name', type: 'text', value: '' } ] );
			fixture.detectChanges();

			host.disabled.set( true );
			fixture.detectChanges();

			expect( component.formGroup.disabled ).toBe( true );
		} );

		it( 'should re-enable form group when disabled input is false', () => {
			host.fields.set( [ { id: 'name', type: 'text', value: '' } ] );
			fixture.detectChanges();

			host.disabled.set( true );
			fixture.detectChanges();
			host.disabled.set( false );
			fixture.detectChanges();

			expect( component.formGroup.enabled ).toBe( true );
		} );

		it( 'should keep backend-disabled fields disabled after re-enable', () => {
			host.fields.set( [
				{ id: 'readonly', type: 'text', value: 'locked', disabled: true },
				{ id: 'editable', type: 'text', value: '' },
			] );
			fixture.detectChanges();

			host.disabled.set( true );
			fixture.detectChanges();
			host.disabled.set( false );
			fixture.detectChanges();

			expect( component.formGroup.get( 'readonly' )!.disabled ).toBe( true );
			expect( component.formGroup.get( 'editable' )!.enabled ).toBe( true );
		} );

		// field.disabled kam bisher nur über Effect, Patch oder showWhen ans Control; beim Aufbau blieb
		// es enabled — der Benutzer konnte tippen, der Server verwarf den Wert stillschweigend.
		it( 'sperrt ein Backend-disabled Feld schon beim Aufbau', () => {
			host.fields.set( [
				{ id: 'readonly', type: 'text', value: 'locked', disabled: true },
				{ id: 'editable', type: 'text', value: '' },
			] );
			fixture.detectChanges();

			const control = component.formGroup.get( 'readonly' )!;
			expect( control.disabled ).toBe( true );
			expect( control.value ).toBe( 'locked' );
			expect( 'readonly' in component.formGroup.value ).toBe( false );
			expect( 'editable' in component.formGroup.value ).toBe( true );
			expect( component.formGroup.valid ).toBe( true );

			const inputs = Array.from( fixture.nativeElement.querySelectorAll( 'input' ) ) as HTMLInputElement[];
			expect( inputs.length ).toBe( 2 );
			expect( inputs.map( i => i.disabled ) ).toEqual( [ true, false ] );
		} );

		// Der disabled-Effect läuft nur bei einem Wechsel des Inputs. Wird die Feldliste ersetzt, während
		// er true ist, rechnet Angular den Gruppenstatus beim addControl neu — die neuen Felder wären offen.
		it( 'legt Controls disabled an, wenn die Feldliste bei globalem disabled ersetzt wird', () => {
			host.fields.set( [ { id: 'a', type: 'text', value: '' } ] );
			fixture.detectChanges();
			host.disabled.set( true );
			fixture.detectChanges();

			host.fields.set( [ { id: 'b', type: 'text', value: '' } ] );
			fixture.detectChanges();

			expect( component.formGroup.get( 'b' )!.disabled ).toBe( true );
			expect( component.formGroup.disabled ).toBe( true );
		} );

		it( 'hide ändert nichts an der Sperre eines disabled Felds', () => {
			host.fields.set( [
				{ id: 'hidden', type: 'text', value: 'x', hide: true, disabled: true },
				{ id: 'shown', type: 'text', value: '' },
			] );
			fixture.detectChanges();

			expect( component.formGroup.get( 'hidden' )!.disabled ).toBe( true );
			expect( 'hidden' in component.formGroup.value ).toBe( false );
		} );

		// Die zusammengesetzten Feldtypen halten ihre Eingaben in einer eigenen inneren FormGroup.
		// control.disable() erreicht die nur über setDisabledState() des CVA -- und das war bei den
		// meisten ein leerer Rumpf, die Felder blieben trotz gesperrtem Control bedienbar.
		describe( 'control.disable() erreicht jeden Feldtyp', () => {

			// Die wertverändernden Elemente pro Feldtyp. Ein einzelnes Element zu prüfen reicht
			// nicht: der Treeselect hat Blatt- und Gruppen-Checkboxen, die Zeitbereiche zusätzlich
			// mat-selects für Stunde und Minute.
			//
			// Der Treeselect bekommt bewusst einen Gruppenknoten mit Kind, sonst rendert nur der
			// eine der beiden mat-tree-node-Zweige.
			// fieldInput: false, wo field.disabled die Komponente gar nicht erreicht — dort gibt es
			// keine zweite Sperrquelle, die ein setDisabledState(false) überleben müsste.
			const CASES: {
				type: string, field: Partial<XiriFormField>, selector: string, fieldInput?: boolean
			}[] = [
				{ type: 'date', field: {}, selector: 'input' },
				{ type: 'yearmonth', field: {}, selector: 'input' },
				{ type: 'daterange', field: {}, selector: 'input' },
				{ type: 'datetimerange', field: {}, selector: 'input, mat-select' },
				{ type: 'volume', field: {}, selector: 'input' },
				{ type: 'file', field: {}, selector: 'input' },
				// timelimit bekommt in form-fields.component.html kein [field]; die Backend-Sperre
				// erreicht es nur über das beim Aufbau disabled angelegte Control.
				{ type: 'timelimit', field: {}, selector: 'input[type=checkbox], mat-select', fieldInput: false },
				{
					type: 'treeselect',
					field: {
						list: [ { id: 1, name: 'Gruppe', isGroup: true, children: [ { id: 2, name: 'Alpha' } ] } ],
						search: false,
						tree: true,
					},
					selector: 'mat-checkbox input',
				},
				{
					type: 'chips',
					field: { value: [ 'Alpha' ], list: [ { id: 'Alpha', name: 'Alpha' } ] },
					selector: 'mat-form-field input, mat-chip-row button',
				},
			];

			// mat-select ist kein natives Element; Material spiegelt den Zustand in aria-disabled.
			function elements( selector: string ): { disabled: boolean }[] {
				return Array.from( fixture.nativeElement.querySelectorAll( selector ) )
				            .map( ( e ) => {
					            const el = e as HTMLElement & { disabled?: boolean };
					            return {
						            disabled: el.disabled === true
						                      || el.getAttribute( 'aria-disabled' ) === 'true'
						                      || el.hasAttribute( 'disabled' ),
					            };
				            } );
			}

			for ( const c of CASES ) {
				it( `sperrt ${ c.type } bei control.disable()`, () => {
					host.fields.set( [ { id: 'f', type: c.type, ...c.field } as XiriFormField ] );
					fixture.detectChanges();

					const before = elements( c.selector );
					expect( before.length ).toBeGreaterThan( 0 );
					expect( before.every( e => e.disabled ) ).toBe( false );

					component.formGroup.get( 'f' )!.disable();
					fixture.detectChanges();

					expect( elements( c.selector ).every( e => e.disabled ) ).toBe( true );
				} );

				it( `gibt ${ c.type } bei control.enable() wieder frei`, () => {
					host.fields.set( [ { id: 'f', type: c.type, ...c.field } as XiriFormField ] );
					fixture.detectChanges();

					component.formGroup.get( 'f' )!.disable();
					fixture.detectChanges();
					component.formGroup.get( 'f' )!.enable();
					fixture.detectChanges();

					// length prüfen, sonst bestünde der Test auch bei leerer Treffermenge.
					const after = elements( c.selector );
					expect( after.length ).toBeGreaterThan( 0 );
					expect( after.some( e => e.disabled ) ).toBe( false );
				} );
			}

			// Ein Backend-disabled Feld ist beim Aufbau gesperrt: Control (kein Wert im Submit) und
			// DOM. Seit das Control disabled angelegt wird, ruft Angular beim Setup setDisabledState(true);
			// die Quellentrennung (field.disabled darf ein setDisabledState(false) nicht aufheben,
			// callSetDisabledState ist per Default 'always') wird deshalb darunter explizit geprüft.
			for ( const c of CASES ) {
				it( `sperrt Backend-disabled ${ c.type } beim Aufbau in Control und DOM`, () => {
					// Der Header hält die Gruppe enabled (sonst liefert Angular den Rohwert), rendert
					// aber kein Element, das der Selektor treffen könnte.
					host.fields.set( [
						{ id: 'f', type: c.type, disabled: true, ...c.field } as XiriFormField,
						{ id: 'other', type: 'header', name: 'H' },
					] );
					fixture.detectChanges();

					expect( component.formGroup.get( 'f' )!.disabled ).toBe( true );
					expect( 'f' in component.formGroup.value ).toBe( false );
					const found = elements( c.selector );
					expect( found.length ).toBeGreaterThan( 0 );
					expect( found.every( e => e.disabled ) ).toBe( true );
				} );

				it.skipIf( c.fieldInput === false )( `hält Backend-disabled von ${ c.type } gegen setDisabledState(false)`, () => {
					host.fields.set( [
						{ id: 'f', type: c.type, disabled: true, ...c.field } as XiriFormField,
					] );
					fixture.detectChanges();

					// Simuliert, was Angular beim Setup eines enabled Controls tut.
					const accessor = fixture.debugElement.query( By.directive( FormControlName ) )
					                        .injector.get( NgControl ).valueAccessor!;
					accessor.setDisabledState!( false );
					fixture.detectChanges();

					const found = elements( c.selector );
					expect( found.length ).toBeGreaterThan( 0 );
					expect( found.every( e => e.disabled ) ).toBe( true );
				} );

				// doCheckLogic() schrieb bei einem Wechsel der äußeren Control-Instanz direkt auf
				// `disabled`. Mit `track field.id` bleibt die Kindkomponente erhalten, während
				// createControl() ein frisches enabled Control anlegt -- das darf nicht öffnen.
				it( `hält Backend-disabled von ${ c.type } beim Ersetzen der Feldliste fest`, () => {
					const field = () => ( { id: 'f', type: c.type, disabled: true, ...c.field } as XiriFormField );

					host.fields.set( [ field() ] );
					fixture.detectChanges();
					host.fields.set( [ field() ] );
					fixture.detectChanges();

					const found = elements( c.selector );
					expect( found.length ).toBeGreaterThan( 0 );
					expect( found.every( e => e.disabled ) ).toBe( true );
				} );
			}

			// `timelimit` bekommt kein [field], seine deklarative Sperre läuft über den
			// @Input() disabled. Der ist dieselbe Quelle und darf vom Setup ebenso wenig
			// überschrieben werden.
			it( 'lässt setDisabledState(false) einen gesetzten [disabled]-Input nicht aufheben', () => {
				host.fields.set( [ { id: 'f', type: 'date', value: null } as XiriFormField ] );
				fixture.detectChanges();

				const child = fixture.debugElement.query( By.directive( XiriDateComponent ) )
				                     .componentInstance as XiriDateComponent;
				child.disabled = true;
				fixture.detectChanges();

				// Simuliert, was Angular beim Setup eines enabled Controls tut.
				child.setDisabledState( false );
				fixture.detectChanges();

				expect( child.disabled ).toBe( true );
			} );

			// Ein reiner Zustandswechsel darf keinen Wert nach außen schreiben. Nicht über
			// formChange prüfen: die Dedup über JSON.stringify(formGroup.value) verdeckt das,
			// weil ein deaktiviertes Control dort ohnehin fehlt.
			it( 'schreibt beim Sperren keinen Wert über den CVA zurück', () => {
				host.fields.set( [ { id: 'f', type: 'date', value: null } as XiriFormField ] );
				fixture.detectChanges();

				const control = component.formGroup.get( 'f' )!;
				const emissions: unknown[] = [];
				control.valueChanges.subscribe( v => emissions.push( v ) );

				control.disable();
				fixture.detectChanges();

				// Genau die eine Emission, die disable() selbst auslöst -- kein zusätzlicher
				// Rückschreiber aus der Feldkomponente.
				expect( emissions.length ).toBe( 1 );
			} );

			// volume erbt nicht von XiriFieldMain, der Guard in runChangeValue greift dort nicht.
			// Es plant sein onChange über setTimeout -- zwischen Planung und Callback kann gesperrt
			// worden sein.
			it( 'verwirft einen bereits geplanten volume-Rückschreiber, wenn zwischendurch gesperrt wird', () => {
				vi.useFakeTimers();
				try {
					host.fields.set( [ { id: 'f', type: 'volume', value: null } as XiriFormField ] );
					fixture.detectChanges();

					const child = fixture.debugElement.query( By.directive( XiriVolumeComponent ) )
					                     .componentInstance as XiriVolumeComponent;
					const control = component.formGroup.get( 'f' )!;
					const emissions: unknown[] = [];

					child.parts.get( 'voll' )!.setValue( 5 );
					control.valueChanges.subscribe( v => emissions.push( v ) );
					control.disable();
					vi.advanceTimersByTime( 50 );

					expect( emissions.length ).toBe( 1 );
				} finally {
					vi.useRealTimers();
				}
			} );

			describe( 'Guards gegen Wege, die am gesperrten Control vorbeigehen', () => {

				function chips(): XiriChipsComponent {
					host.fields.set( [ {
						id: 'f', type: 'chips', value: [ 'Alpha' ],
						list: [ { id: 'Beta', name: 'Beta' } ],
					} as XiriFormField ] );
					fixture.detectChanges();
					component.formGroup.get( 'f' )!.disable();
					fixture.detectChanges();
					return fixture.debugElement.query( By.directive( XiriChipsComponent ) )
					              .componentInstance as XiriChipsComponent;
				}

				// matChipInputAddOnBlur übernimmt ausstehenden Text beim Fokusverlust.
				it( 'chips.add() fügt im gesperrten Zustand nichts hinzu', () => {
					const c = chips();
					c.add( { value: 'Neu', chipInput: { clear: () => { /* noop */ } } } as never );

					expect( component.formGroup.get( 'f' )!.value ).toEqual( [ 'Alpha' ] );
				} );

				// Material leitet Delete/Backspace am fokussierten Chip weiter und prüft nur
				// `removable`, nicht den Disabled-Zustand.
				it( 'chips.remove() entfernt im gesperrten Zustand nichts', () => {
					const c = chips();
					c.remove( 'Alpha' );

					expect( component.formGroup.get( 'f' )!.value ).toEqual( [ 'Alpha' ] );
				} );

				// Ein bereits offenes Autocomplete-Overlay kann nach dem Sperren noch liefern.
				it( 'chips.selected() übernimmt im gesperrten Zustand keine Option', () => {
					const c = chips();
					c.selected( { option: { value: { id: 'Beta', name: 'Beta' } } } as never );

					expect( component.formGroup.get( 'f' )!.value ).toEqual( [ 'Alpha' ] );
				} );

				// Der Dateidialog hängt am mat-form-field, nicht am Input -- ein gesperrtes `parts`
				// blockiert ihn nicht.
				it( 'file öffnet im gesperrten Zustand keinen Dateidialog', () => {
					host.fields.set( [ { id: 'f', type: 'file' } as XiriFormField ] );
					fixture.detectChanges();
					component.formGroup.get( 'f' )!.disable();
					fixture.detectChanges();

					let clicks = 0;
					const formField = fixture.nativeElement.querySelector( 'mat-form-field.fileselect' );
					fixture.nativeElement.querySelector( 'input[type=file]' )
					       .addEventListener( 'click', () => clicks++ );
					formField.click();

					expect( clicks ).toBe( 0 );
				} );

				// Ein bereits offener Dateidialog kann nach dem Sperren noch ein change liefern.
				it( 'file.fileChange() übernimmt im gesperrten Zustand nichts', () => {
					host.fields.set( [ { id: 'f', type: 'file' } as XiriFormField ] );
					fixture.detectChanges();

					const child = fixture.debugElement.query( By.directive( XiriFileComponent ) )
					                     .componentInstance as XiriFileComponent;
					component.formGroup.get( 'f' )!.disable();
					fixture.detectChanges();

					const file = new File( [ 'x' ], 'a.txt', { type: 'text/plain' } );
					child.fileChange( {
						currentTarget: { files: { length: 1, item: () => file } },
					} as never );

					expect( child.currentFiles ).toEqual( [] );
					expect( child.parts.get( 'text' )!.value ).toBeNull();
				} );

				// Der Guard im volume-Timer darf _lastValue nicht mitziehen: sonst merkt sich das
				// Feld einen Wert, den das äußere Control nie bekommen hat, und gleicht nach dem
				// Freigeben nie wieder ab.
				it( 'volume gleicht nach disable/enable wieder ab', () => {
					vi.useFakeTimers();
					try {
						host.fields.set( [ { id: 'f', type: 'volume', value: null } as XiriFormField ] );
						fixture.detectChanges();

						const child = fixture.debugElement.query( By.directive( XiriVolumeComponent ) )
						                     .componentInstance as XiriVolumeComponent;
						const control = component.formGroup.get( 'f' )!;

						child.parts.setValue( { voll: 1, volw: 2, volh: 3 } );
						control.disable();
						vi.advanceTimersByTime( 50 );

						control.enable();
						fixture.detectChanges();
						vi.advanceTimersByTime( 50 );

						expect( control.value ).toEqual( [ 1, 2, 3 ] );
					} finally {
						vi.useRealTimers();
					}
				} );

				// [field] und [disabled] sind beide deklarativ, aber getrennte Quellen: Angular ruft
				// den unveränderten zweiten Input nicht erneut auf, ein gemeinsames Flag würde also
				// je nach Setter-Reihenfolge das andere aufheben.
				it( 'hebt ein gesetztes [disabled] nicht auf, wenn field.disabled false wird', () => {
					host.fields.set( [ { id: 'f', type: 'date', value: null, disabled: true } as XiriFormField ] );
					fixture.detectChanges();

					const child = fixture.debugElement.query( By.directive( XiriDateComponent ) )
					                     .componentInstance as XiriDateComponent;
					child.disabled = true;
					host.fields.set( [ { id: 'f', type: 'date', value: null, disabled: false } as XiriFormField ] );
					fixture.detectChanges();

					expect( child.disabled ).toBe( true );
				} );
			} );
		} );
	} );

	describe( 'check observable', () => {
		it( 'should validate all form fields on check', () => {
			host.fields.set( [
				{ id: 'name', type: 'text', required: true, value: '' },
			] );
			fixture.detectChanges();

			host.checkSubject.next();
			fixture.detectChanges();

			expect( component.formGroup.dirty ).toBe( true );
		} );

		it( 'fokussiert nach dem Absenden das erste ungültige Feld', () => {
			host.fields.set( [
				{ id: 'ok', type: 'text', value: 'x' },
				{ id: 'datum', type: 'date', required: true },
				{ id: 'name', type: 'text', required: true, value: '' },
			] );
			fixture.detectChanges();

			host.checkSubject.next();
			fixture.detectChanges();

			// xiri-date ist selbst nicht fokussierbar, der Fokus geht auf sein Input.
			expect( document.activeElement ).toBe( fixture.nativeElement.querySelector( 'xiri-date input' ) );
		} );

		// Leere Pflicht-rows haben kein Eingabefeld, nur „hinzufügen“: dann dorthin.
		it( 'fokussiert bei leeren Pflicht-rows den Button zum Hinzufügen', () => {
			host.fields.set( [
				{ id: 'ok', type: 'text', value: 'x' },
				{ id: 'items', type: 'rows', name: 'Positionen', required: true, value: [], fields: [ { id: 'label', type: 'text', name: 'Bezeichnung' } ] },
			] );
			fixture.detectChanges();

			host.checkSubject.next();
			fixture.detectChanges();

			expect( document.activeElement ).toBe( fixture.nativeElement.querySelector( 'xiri-rows button.add' ) );
		} );

		it( 'überspringt Felder mit hide', () => {
			host.fields.set( [
				{ id: 'ok', type: 'text', value: 'x' },
				{ id: 'versteckt', type: 'text', required: true, value: '', hide: true },
				{ id: 'name', type: 'text', required: true, value: '' },
			] );
			fixture.detectChanges();

			host.checkSubject.next();
			fixture.detectChanges();

			const inputs = fixture.nativeElement.querySelectorAll( 'input' );
			expect( document.activeElement ).toBe( inputs[ 2 ] );
		} );

		it( 'lässt den Fokus, wenn alles gültig ist', () => {
			host.fields.set( [ { id: 'name', type: 'text', value: 'x' } ] );
			fixture.detectChanges();
			const before = document.activeElement;

			host.checkSubject.next();
			fixture.detectChanges();

			expect( document.activeElement ).toBe( before );
		} );
	} );

	describe( 'fields signal re-creation', () => {
		it( 'should remove old controls and create new ones when fields change', async () => {
			host.fields.set( [ { id: 'old', type: 'text', value: 'x' } ] );
			fixture.detectChanges();
			await new Promise( r => queueMicrotask( () => r( undefined ) ) );

			expect( component.formGroup.get( 'old' ) ).toBeTruthy();

			host.fields.set( [ { id: 'new', type: 'text', value: 'y' } ] );
			fixture.detectChanges();
			await new Promise( r => queueMicrotask( () => r( undefined ) ) );

			expect( component.formGroup.get( 'old' ) ).toBeNull();
			expect( component.formGroup.get( 'new' ) ).toBeTruthy();
		} );

		it( 'ersetzt ein gerendertes Select mit gleicher Feld-ID ohne NG0600 und bindet es ans neue Control', async () => {
			host.fields.set( [ { id: 'x', type: 'select', subtype: 'model', value: 1,
				list: [ { id: 1, name: 'A' }, { id: 2, name: 'B' } ] } ] );
			fixture.detectChanges();
			await fixture.whenStable();
			fixture.detectChanges();

			const select = fixture.debugElement.query( By.directive( MatSelect ) ).componentInstance as MatSelect;
			const oldControl = component.formGroup.get( 'x' );
			expect( ( select.selected as MatOption ).value ).toBe( 1 );

			// Neue Liste: writeValue läuft synchron noch gegen die alten Optionen, Material zieht die
			// Auswahl erst per Microtask nach.
			host.fields.set( [ { id: 'x', type: 'select', subtype: 'model', value: 4,
				list: [ { id: 3, name: 'C' }, { id: 4, name: 'D' } ] } ] );
			expect( () => fixture.detectChanges() ).not.toThrow();
			await fixture.whenStable();
			fixture.detectChanges();

			expect( fixture.debugElement.query( By.directive( MatSelect ) ).componentInstance ).toBe( select );
			expect( component.formGroup.get( 'x' ) ).not.toBe( oldControl );
			expect( component.formGroup.get( 'x' )!.value ).toBe( 4 );
			expect( ( select.selected as MatOption ).value ).toBe( 4 );

			component.formGroup.get( 'x' )!.setValue( 3 );
			fixture.detectChanges();
			await fixture.whenStable();
			fixture.detectChanges();
			expect( ( select.selected as MatOption ).value ).toBe( 3 );
		} );
	} );

	describe( 'null form input', () => {
		it( 'should return null fields when form is null', () => {
			host.fields.set( null );
			fixture.detectChanges();

			expect( component.fields() ).toBeNull();
		} );
	} );

	describe( 'objectlist type', () => {
		it( 'should set multiple=true for objectlist', () => {
			host.fields.set( [ {
				id: 'items',
				type: 'objectlist',
				subtype: 'select',
				value: [],
				list: [ { id: 1, name: 'A' } ],
			} ] );
			fixture.detectChanges();

			expect( component.fields()![ 0 ].multiple ).toBe( true );
		} );

		it( 'should convert objectlist without subtype to treeselect', () => {
			host.fields.set( [ {
				id: 'items',
				type: 'objectlist',
				value: [],
			} ] );
			fixture.detectChanges();

			expect( component.fields()![ 0 ].type ).toBe( 'treeselect' );
			expect( component.fields()![ 0 ].tree ).toBe( true );
		} );
	} );

	describe( 'question type', () => {
		it( 'should set value from question property', () => {
			host.fields.set( [ {
				id: 'q',
				type: 'question',
				question: 'Are you sure?',
			} ] );
			fixture.detectChanges();

			expect( component.formGroup.get( 'q' )!.value ).toBe( 'Are you sure?' );
		} );
	} );

	describe( 'validation messages (i18n)', () => {
		function createLocalizedFixture( lang: 'de' | 'en' ) {
			TestBed.resetTestingModule();
			stubLocalStorage();
			TestBed.configureTestingModule( {
				imports: [ TestHostComponent ],
				providers: [
					{ provide: XiriDataServiceConfig, useValue: { api: '/api/' } },
					{ provide: HttpClient, useValue: { get: vi.fn().mockReturnValue( of( {} ) ), post: vi.fn().mockReturnValue( of( {} ) ) } },
					{ provide: XiriSnackbarService, useValue: { error: vi.fn() } },
					{ provide: MAT_DATE_LOCALE, useValue: enUS },
					...provideDateFnsAdapter(),
				],
			} );
			TestBed.inject( XiriLocaleService ).setLanguage( lang );
			const localFixture = TestBed.createComponent( TestHostComponent );
			const localHost = localFixture.componentInstance;
			localFixture.detectChanges();
			return { fixture: localFixture, host: localHost, component: localHost.formFields() };
		}

		it( 'shows the German required message for de', () => {
			const { fixture: f, host: h, component: c } = createLocalizedFixture( 'de' );
			h.fields.set( [ { id: 'name', type: 'text', required: true, value: '' } ] );
			f.detectChanges();

			const validation = c.fields()![ 0 ].validations!.find( v => v.id === 'required' )!;
			expect( validation.message ).toBe( 'Pflichtfeld – bitte ausfüllen' );
		} );

		it( 'shows the English required message for en', () => {
			const { fixture: f, host: h, component: c } = createLocalizedFixture( 'en' );
			h.fields.set( [ { id: 'name', type: 'text', required: true, value: '' } ] );
			f.detectChanges();

			const validation = c.fields()![ 0 ].validations!.find( v => v.id === 'required' )!;
			expect( validation.message ).toBe( 'Required field' );
		} );

		it( 'includes the configured limit in the German maxlength message', () => {
			const { fixture: f, host: h, component: c } = createLocalizedFixture( 'de' );
			h.fields.set( [ { id: 'code', type: 'text', max: 5, value: '' } ] );
			f.detectChanges();

			const validation = c.fields()![ 0 ].validations!.find( v => v.id === 'maxlength' )!;
			expect( validation.message ).toBe( 'Maximal 5 Zeichen erlaubt' );
		} );

		it( 'includes the configured limit in the English minlength message', () => {
			const { fixture: f, host: h, component: c } = createLocalizedFixture( 'en' );
			h.fields.set( [ { id: 'code', type: 'text', min: 3, value: '' } ] );
			f.detectChanges();

			const validation = c.fields()![ 0 ].validations!.find( v => v.id === 'minlength' )!;
			expect( validation.message ).toBe( 'At least 3 characters required' );
		} );

		it( 'renders the localized minLength message in the mat-error element (verifies the hasError(vali.id) key match)', () => {
			const { fixture: f, host: h, component: c } = createLocalizedFixture( 'de' );
			h.fields.set( [ { id: 'code', type: 'text', min: 3, value: 'ab' } ] );
			f.detectChanges();

			c.formGroup.get( 'code' )!.markAsTouched();
			f.detectChanges();

			const matError: HTMLElement | null = f.nativeElement.querySelector( 'mat-error' );
			expect( matError?.textContent ).toContain( 'Mindestens 3 Zeichen erforderlich' );
		} );

		it( 'wechselt Validierungs-Fehlertexte reaktiv bei setLanguage (ohne Reload)', () => {
			const locale = TestBed.inject( XiriLocaleService );
			locale.setLanguage( 'de' );

			host.fields.set( [ { id: 'name', type: 'text', required: true, value: '' } ] );
			fixture.detectChanges();
			component.formGroup.get( 'name' )!.markAsTouched();
			fixture.detectChanges();

			const errDe = fixture.nativeElement.querySelector( 'mat-error' )?.textContent ?? '';
			expect( errDe ).toContain( 'Pflichtfeld' );

			locale.setLanguage( 'en' );
			fixture.detectChanges();

			const errEn = fixture.nativeElement.querySelector( 'mat-error' )?.textContent ?? '';
			expect( errEn ).toContain( 'Required' );
		} );

		it( 'zeigt Validierungstexte einer client-registrierten Custom-Sprache', () => {
			const locale = TestBed.inject( XiriLocaleService );
			locale.registerLanguage( 'fr', {
				localeString: 'fr-FR',
				validationMessages: {
					required: 'Champ requis',
					invalidFormat: 'Format invalide',
					invalidEmail: 'E-mail invalide',
					valueRequired: 'Valeur requise',
					minLength: n => `Au moins ${ n } caractères`,
					maxLength: n => `Au plus ${ n } caractères`,
					minNumber: n => `Minimum ${ n }`,
					maxNumber: n => `Maximum ${ n }`,
					minDate: d => `Pas avant ${ d }`,
					maxDate: d => `Pas après ${ d }`,
					minDateRange: d => `Début après ${ d }`,
					maxDateRange: d => `Fin avant ${ d }`,
					minSelection: n => `Au moins ${ n }`,
					maxSelection: n => `Au plus ${ n }`,
				},
			} );
			locale.setLanguage( 'fr' );

			host.fields.set( [ { id: 'name', type: 'text', required: true, value: '' } ] );
			fixture.detectChanges();
			component.formGroup.get( 'name' )!.markAsTouched();
			fixture.detectChanges();

			const err = fixture.nativeElement.querySelector( 'mat-error' )?.textContent ?? '';
			expect( err ).toContain( 'Champ requis' );
		} );

		describe( 'Datei über field.max', () => {
			function fileChild( f: ComponentFixture<TestHostComponent> ): XiriFileComponent {
				return f.debugElement.query( By.directive( XiriFileComponent ) ).componentInstance as XiriFileComponent;
			}

			function selectFile( f: ComponentFixture<TestHostComponent>, ...sizes: number[] ) {
				const files = sizes.map( ( size, i ) =>
					new File( [ 'x'.repeat( size ) ], `${ i }-${ size }.txt`, { type: 'text/plain' } ) );
				const fileList = { length: files.length, item: ( i: number ) => files[ i ] };
				fileChild( f ).fileChange( { currentTarget: { files: fileList } } as never );
				f.detectChanges();
			}

			function fileError( f: ComponentFixture<TestHostComponent> ): string | undefined {
				return f.nativeElement.querySelector( 'xiri-file mat-error' )?.textContent?.trim();
			}

			it( 'zeigt eine Meldung, sperrt das Formular und gibt es mit einer passenden Datei wieder frei', async () => {
				const { fixture: f, host: h, component: c } = createLocalizedFixture( 'de' );
				h.fields.set( [ { id: 'f', type: 'file', max: 10 } as XiriFormField ] );
				f.detectChanges();

				selectFile( f, 11 );
				expect( fileError( f ) ).toBe( 'Datei zu groß, maximal 10 Byte' );
				expect( c.formGroup.get( 'f' )!.invalid ).toBe( true );

				selectFile( f, 10 );
				expect( fileError( f ) ).toBeUndefined();
				await vi.waitFor( () => expect( c.formGroup.get( 'f' )!.value ).toHaveLength( 1 ) );
				expect( c.formGroup.get( 'f' )!.valid ).toBe( true );
			} );

			// Der Reader der gültigen Datei darf nicht schon laufen, sonst übernimmt er sie trotz der Abweisung.
			it( 'weist eine Mehrfachauswahl mit einer zu großen Datei ganz ab', async () => {
				const { fixture: f, host: h, component: c } = createLocalizedFixture( 'de' );
				h.fields.set( [ { id: 'f', type: 'file', max: 10, multiple: true } as XiriFormField ] );
				f.detectChanges();

				const read = vi.spyOn( FileReader.prototype, 'readAsDataURL' );
				selectFile( f, 1, 11 );

				expect( read ).not.toHaveBeenCalled();
				read.mockRestore();
				expect( fileChild( f ).currentFiles ).toEqual( [] );
				expect( fileError( f ) ).toBe( 'Datei zu groß, maximal 10 Byte' );
				expect( c.formGroup.get( 'f' )!.invalid ).toBe( true );
			} );

			it( 'behält die Meldung über disable/enable', () => {
				const { fixture: f, host: h, component: c } = createLocalizedFixture( 'de' );
				h.fields.set( [ { id: 'f', type: 'file', max: 10 } as XiriFormField ] );
				f.detectChanges();

				selectFile( f, 11 );
				c.formGroup.get( 'f' )!.disable();
				f.detectChanges();
				c.formGroup.get( 'f' )!.enable();
				f.detectChanges();

				expect( fileError( f ) ).toBe( 'Datei zu groß, maximal 10 Byte' );
				expect( c.formGroup.get( 'f' )!.invalid ).toBe( true );
			} );

			// Vorbestehend: currentFiles wurde nie geleert, eine zweite Auswahl schickte die erste mit.
			it( 'ersetzt bei neuer Auswahl die vorige Datei', async () => {
				const { fixture: f, host: h, component: c } = createLocalizedFixture( 'de' );
				h.fields.set( [ { id: 'f', type: 'file' } as XiriFormField ] );
				f.detectChanges();

				selectFile( f, 1 );
				await vi.waitFor( () => expect( c.formGroup.get( 'f' )!.value ).toHaveLength( 1 ) );
				selectFile( f, 2 );
				await vi.waitFor( () => expect( c.formGroup.get( 'f' )!.value?.[ 0 ]?.name ).toBe( '0-2.txt' ) );
				expect( c.formGroup.get( 'f' )!.value ).toHaveLength( 1 );
			} );

			// Die Reader laufen asynchron: Bis alle fertig sind, darf weder die alte noch eine halbe Auswahl gültig sein.
			it( 'sperrt das Formular, bis alle Dateien der neuen Auswahl gelesen sind', async () => {
				const { fixture: f, host: h, component: c } = createLocalizedFixture( 'de' );
				h.fields.set( [ { id: 'f', type: 'file', multiple: true } as XiriFormField ] );
				f.detectChanges();
				const control = c.formGroup.get( 'f' )!;

				selectFile( f, 1 );
				await vi.waitFor( () => expect( control.value ).toHaveLength( 1 ) );

				const lengths: unknown[] = [];
				control.valueChanges.subscribe( v => lengths.push( v?.length ) );
				selectFile( f, 1, 1 );
				expect( control.value ).toBeUndefined();
				expect( control.invalid ).toBe( true );

				await vi.waitFor( () => expect( control.value ).toHaveLength( 2 ) );
				expect( lengths ).not.toContain( 1 );
				expect( control.valid ).toBe( true );
			} );

			// Zwei Dateien, eine scheitert: weder eine halbe Auswahl noch ein gesperrtes Formular darf bleiben.
			it( 'meldet einen Lesefehler, leert das Feld und gibt das Formular frei', async () => {
				const { fixture: f, host: h, component: c } = createLocalizedFixture( 'en' );
				h.fields.set( [ { id: 'f', type: 'file', multiple: true } as XiriFormField ] );
				f.detectChanges();
				const control = c.formGroup.get( 'f' )!;

				let started = 0;
				const read = vi.spyOn( FileReader.prototype, 'readAsDataURL' ).mockImplementation( function( this: FileReader ) {
					const type = ++started === 1 ? 'error' : 'load';
					setTimeout( () => this.dispatchEvent( new ProgressEvent( type ) ) );
				} );
				try {
					selectFile( f, 1, 1 );
					expect( control.invalid ).toBe( true );
					await vi.waitFor( () => expect( control.valid ).toBe( true ) );
					await new Promise( r => setTimeout( r, 10 ) );
				} finally {
					read.mockRestore();
				}
				expect( control.value ).toBeNull();
				expect( f.nativeElement.querySelector( 'xiri-file input[readonly]' ).value ).toBe( '' );
				expect( TestBed.inject( XiriSnackbarService ).error ).toHaveBeenCalledExactlyOnceWith( 'File could not be read' );
			} );

			it( 'formatiert die Grenze lesbar in der aktiven Sprache', () => {
				const { fixture: f, host: h } = createLocalizedFixture( 'en' );
				h.fields.set( [ { id: 'f', type: 'file', max: 1536 } as XiriFormField ] );
				f.detectChanges();

				selectFile( f, 1537 );
				expect( fileError( f ) ).toBe( 'File too large, maximum 1.5 kB' );
			} );

			// field.max ist beim Datei-Feld eine Byte-Grenze pro Datei, kein maxLength auf die Anzahl der Dateien.
			it( 'hängt keinen maxlength-Validator an', async () => {
				const { fixture: f, host: h, component: c } = createLocalizedFixture( 'de' );
				h.fields.set( [ { id: 'f', type: 'file', max: 2, multiple: true } as XiriFormField ] );
				f.detectChanges();
				expect( c.fields()![ 0 ].validations!.map( v => v.id ) ).not.toContain( 'maxlength' );

				selectFile( f, 1, 1, 1 );
				await vi.waitFor( () => expect( c.formGroup.get( 'f' )!.value ).toHaveLength( 3 ) );
				expect( c.formGroup.get( 'f' )!.valid ).toBe( true );
			} );

			// maxFileSize ist optional, damit per registerLanguage registrierte Sprachen ohne ihn weiter kompilieren.
			it( 'fällt bei einer Sprache ohne maxFileSize auf den deutschen Text zurück', () => {
				const locale = TestBed.inject( XiriLocaleService );
				locale.registerLanguage( 'xx', {
					localeString: 'de-DE',
					validationMessages: { ...locale.validationMessagesFor(), maxFileSize: undefined },
				} );
				locale.setLanguage( 'xx' );
				host.fields.set( [ { id: 'f', type: 'file', max: 10 } as XiriFormField ] );
				fixture.detectChanges();

				selectFile( fixture, 11 );
				expect( fileError( fixture ) ).toBe( 'Datei zu groß, maximal 10 Byte' );
			} );
		} );
	} );

	describe( 'reines Text-Formular ohne DateAdapter', () => {
		it( 'rendert ohne NG0201, wenn kein provideDateFnsAdapter() bereitgestellt wird', () => {
			TestBed.resetTestingModule();
			stubLocalStorage();
			TestBed.configureTestingModule( {
				imports: [ TestHostComponent ],
				providers: [
					{ provide: XiriDataServiceConfig, useValue: { api: '/api/' } },
					{ provide: HttpClient, useValue: { get: vi.fn().mockReturnValue( of( {} ) ), post: vi.fn().mockReturnValue( of( {} ) ) } },
					{ provide: XiriSnackbarService, useValue: { error: vi.fn() } },
				],
			} );

			const textOnlyFixture = TestBed.createComponent( TestHostComponent );
			const textOnlyHost = textOnlyFixture.componentInstance;
			textOnlyHost.fields.set( [ { id: 'name', type: 'text', required: true, value: '' } ] );

			expect( () => textOnlyFixture.detectChanges() ).not.toThrow();
			expect( textOnlyFixture.componentInstance.formFields() ).toBeTruthy();
		} );
	} );

	describe( 'auto focus', () => {
		it( 'should focus the first visible interactive field, skipping a leading non-interactive header', async () => {
			host.fields.set( [
				{ id: 'section', type: 'header', value: 'Section' },
				{ id: 'name', type: 'text', value: '' },
			] );
			fixture.detectChanges();
			await fixture.whenStable();

			const input: HTMLInputElement = fixture.nativeElement.querySelector( 'input' );
			expect( document.activeElement ).toBe( input );
		} );

		it( 'should skip a leading hidden field and focus the next visible field', async () => {
			host.fields.set( [
				{ id: 'token', type: 'text', value: '', hide: true },
				{ id: 'name', type: 'text', value: '' },
			] );
			fixture.detectChanges();
			await fixture.whenStable();

			const inputs: NodeListOf<HTMLInputElement> = fixture.nativeElement.querySelectorAll( 'input' );
			expect( inputs.length ).toBe( 2 );
			expect( document.activeElement ).toBe( inputs[ 1 ] );
		} );

		// Stepper and query on one page: the second form must not steal focus, or the first field blurs,
		// counts as touched and shows its required error before anybody typed.
		it( 'leaves the focus in an earlier form instead of blurring its field', async () => {
			@Component( {
				selector: 'xiri-two-forms-host',
				template: `<xiri-form-fields [form]="first" /><xiri-form-fields [form]="second" />`,
				imports: [ XiriFormFieldsComponent ],
			} )
			class TwoFormsHost {
				first: XiriFormField[] = [ { id: 'name', type: 'text', required: true, value: '' } ];
				second: XiriFormField[] = [ { id: 'search', type: 'text', value: '' } ];
			}

			const two = TestBed.createComponent( TwoFormsHost );
			two.detectChanges();
			await two.whenStable();

			const [ firstForm ] = two.debugElement.queryAll( By.directive( XiriFormFieldsComponent ) );
			const firstInput: HTMLInputElement = firstForm.nativeElement.querySelector( 'input' );
			expect( document.activeElement ).toBe( firstInput );
			expect( firstForm.componentInstance.formGroup.get( 'name' )!.touched ).toBe( false );
			expect( two.nativeElement.querySelector( 'mat-error' ) ).toBeNull();
		} );

		it( 'should focus the input, not a leading collapsible header toggle', async () => {
			host.fields.set( [
				{ id: 'section', type: 'header', value: 'Section', collapsible: true },
				{ id: 'name', type: 'text', value: '' },
			] );
			fixture.detectChanges();
			await fixture.whenStable();

			const input: HTMLInputElement = fixture.nativeElement.querySelector( 'input' );
			expect( document.activeElement ).toBe( input );
		} );
	} );

	// Ein Feld mit `reloadOn` hängt inhaltlich von anderen Feldern ab: ändert sich einer dieser
	// Werte, postet die Komponente die Trigger-Werte an `reloadUrl` und merged den zurückgelieferten
	// Feld-Patch. Nur die Trigger-Werte gehen raus — nicht das ganze Formular.
	describe( 'reloadOn', () => {

		const RELOAD_URL = '/Thing/FormReload';

		function statusField( value: unknown = 1 ): XiriFormField {
			return {
				id: 'status', type: 'select', required: false, search: false, value,
				list: [ { id: 1, name: 'aktiv' }, { id: 2, name: 'inaktiv' } ],
			};
		}

		function tagsField( over: Partial<XiriFormField> = {} ): XiriFormField {
			return {
				id: 'tags', type: 'select', multiple: true, required: false, search: false, value: [ 10 ],
				list: [ { id: 10, name: 'Alpha' }, { id: 11, name: 'Beta' } ],
				reloadOn: [ 'status' ], reloadUrl: RELOAD_URL,
				...over,
			};
		}

		function setFields( fields: XiriFormField[] ) {
			host.fields.set( fields );
			fixture.detectChanges();
			vi.advanceTimersByTime( 250 );
		}

		function respondWith( fields: Record<string, unknown> ) {
			httpStub.post.mockReturnValue( of( { fields } ) );
		}

		beforeEach( () => {
			vi.useFakeTimers();
			httpStub.post.mockReturnValue( of( { fields: {} } ) );
		} );

		afterEach( () => {
			vi.useRealTimers();
		} );

		it( 'posts only the trigger values to the reload url', () => {
			setFields( [ statusField(), tagsField() ] );

			expect( httpStub.post ).toHaveBeenCalledTimes( 1 );
			expect( httpStub.post ).toHaveBeenCalledWith( '/api/' + RELOAD_URL, { status: 1 } );
		} );

		it( 'reloads again when a trigger value changes', () => {
			setFields( [ statusField(), tagsField() ] );
			httpStub.post.mockClear();

			component.formGroup.get( 'status' )!.setValue( 2 );
			vi.advanceTimersByTime( 250 );

			expect( httpStub.post ).toHaveBeenCalledTimes( 1 );
			expect( httpStub.post ).toHaveBeenCalledWith( '/api/' + RELOAD_URL, { status: 2 } );
		} );

		it( 'does not reload when a field nobody depends on changes', () => {
			setFields( [ statusField(), tagsField(), { id: 'note', type: 'text', value: '' } ] );
			httpStub.post.mockClear();

			component.formGroup.get( 'note' )!.setValue( 'hello' );
			vi.advanceTimersByTime( 250 );

			expect( httpStub.post ).not.toHaveBeenCalled();
		} );

		it( 'sends one request for two dependants sharing a url', () => {
			setFields( [ statusField(), tagsField(), tagsField( { id: 'groups' } ) ] );

			expect( httpStub.post ).toHaveBeenCalledTimes( 1 );
		} );

		it( 'sends one request per distinct url', () => {
			setFields( [ statusField(), tagsField(), tagsField( { id: 'groups', reloadUrl: '/Thing/OtherReload' } ) ] );

			expect( httpStub.post ).toHaveBeenCalledTimes( 2 );
		} );

		it( 'applies the patched option list', () => {
			respondWith( { tags: { list: [ { id: 10, name: 'Alpha neu' } ] } } );
			setFields( [ statusField(), tagsField() ] );

			const tags = component.formGroup.get( 'tags' )!;
			expect( tags.value ).toEqual( [ 10 ] );
			expect( host.fields()![ 1 ].list ).toEqual( [ { id: 10, name: 'Alpha neu' } ] );
		} );

		it( 'keeps free text of a text field whose suggestion list was patched', () => {
			respondWith( { city: { list: [ { id: 'Graz', name: 'Graz' } ] } } );
			setFields( [ statusField(), {
				id: 'city', type: 'text', value: 'Klagenfurt', reloadOn: [ 'status' ], reloadUrl: RELOAD_URL,
				list: [ { id: 'Wien', name: 'Wien' } ],
			} ] );

			expect( component.formGroup.get( 'city' )!.value ).toBe( 'Klagenfurt' );
		} );

		it( 'shows a patched suggestion list without re-typing and keeps the same input element', async () => {
			setFields( [ statusField(), {
				id: 'city', type: 'text', value: '', reloadOn: [ 'status' ], reloadUrl: RELOAD_URL,
				list: [ { id: 'Wien', name: 'Wien' } ],
			} ] );
			await fixture.whenStable();
			const input = fixture.nativeElement.querySelector( 'input[type="text"]' ) as HTMLInputElement;
			input.focus();
			input.value = 'gr';
			input.dispatchEvent( new Event( 'input' ) );
			fixture.detectChanges();
			await fixture.whenStable();

			respondWith( { city: { list: [ { id: 'Grambach', name: 'Grambach' }, { id: 'Wien', name: 'Wien' } ] } } );
			component.formGroup.get( 'status' )!.setValue( 2 );
			vi.advanceTimersByTime( 250 );
			fixture.detectChanges();
			await fixture.whenStable();

			const texts = Array.from( document.querySelectorAll( '.mat-mdc-autocomplete-panel mat-option' ) ).map( o => o.textContent?.trim() );
			expect( texts ).toEqual( [ 'Grambach', 'Wien' ] );
			expect( fixture.nativeElement.querySelector( 'input[type="text"]' ) ).toBe( input );
			document.querySelectorAll( '.cdk-overlay-container' ).forEach( e => e.remove() );
		} );

		it( 'renders a text field with an empty list as suggestion field so a patch can fill it in place', async () => {
			setFields( [ statusField(), {
				id: 'city', type: 'text', value: '', reloadOn: [ 'status' ], reloadUrl: RELOAD_URL, list: [],
			} ] );
			const input = fixture.nativeElement.querySelector( 'input[type="text"]' ) as HTMLInputElement;
			expect( fixture.nativeElement.querySelector( 'mat-autocomplete' ) ).not.toBeNull();

			respondWith( { city: { list: [ { id: 'Graz', name: 'Graz' } ] } } );
			component.formGroup.get( 'status' )!.setValue( 2 );
			vi.advanceTimersByTime( 250 );
			fixture.detectChanges();

			expect( fixture.nativeElement.querySelector( 'input[type="text"]' ) ).toBe( input );
			expect( host.fields()![ 1 ].list ).toEqual( [ { id: 'Graz', name: 'Graz' } ] );
		} );

		it( 'drops values the new list no longer offers and keeps the rest', () => {
			respondWith( { tags: { list: [ { id: 11, name: 'Beta' } ] } } );
			setFields( [ statusField(), tagsField( { value: [ 10, 11 ] } ) ] );

			expect( component.formGroup.get( 'tags' )!.value ).toEqual( [ 11 ] );
		} );

		it( 'clears a single value that is gone', () => {
			respondWith( { status: { list: [ { id: 2, name: 'inaktiv' } ] } } );
			setFields( [
				tagsField( { id: 'status', type: 'select', multiple: false, value: 1, reloadOn: [ 'kind' ] } ),
				{ id: 'kind', type: 'text', value: '' },
			] );

			expect( component.formGroup.get( 'status' )!.value ).toBeNull();
		} );

		it( 'keeps recursive child ids when pruning a tree list', () => {
			respondWith( {
				tags: { list: [ { id: 10, name: 'Gruppe', children: [ { id: 11, name: 'Beta' } ] } ] },
			} );
			setFields( [ statusField(), tagsField( { value: [ 11, 99 ] } ) ] );

			expect( component.formGroup.get( 'tags' )!.value ).toEqual( [ 11 ] );
		} );

		it( 'does not prune a chips field - its list is only a suggestion', () => {
			respondWith( { tags: { list: [ { id: 11, name: 'Beta' } ] } } );
			setFields( [ statusField(), tagsField( { type: 'chips', value: [ 'freitext' ] } ) ] );

			expect( component.formGroup.get( 'tags' )!.value ).toEqual( [ 'freitext' ] );
		} );

		it( 'does not prune a server-search select - its list is only the static base', () => {
			respondWith( { tags: { list: [ { id: 11, name: 'Beta' } ] } } );
			setFields( [ statusField(), tagsField( { url: '/Thing/Search', value: [ 10 ] } ) ] );

			expect( component.formGroup.get( 'tags' )!.value ).toEqual( [ 10 ] );
		} );

		it( 'does not prune when the patch carries no list', () => {
			respondWith( { tags: { hint: 'neuer Hinweis' } } );
			setFields( [ statusField(), tagsField( { value: [ 10, 99 ] } ) ] );

			expect( component.formGroup.get( 'tags' )!.value ).toEqual( [ 10, 99 ] );
			expect( host.fields()![ 1 ].hint ).toBe( 'neuer Hinweis' );
		} );

		it( 'rebuilds the validators when required is patched', () => {
			respondWith( { tags: { required: true } } );
			setFields( [ statusField(), tagsField( { value: [] } ) ] );

			expect( component.formGroup.get( 'tags' )!.valid ).toBe( false );
		} );

		// Der zweite Patch prunt (Wert 10 fällt raus) und ändert required. Ohne die Unterdrückung
		// des valueChanges-Emits während der Anwendung wären das zwei Emits statt einem: einer
		// vom setValue des Prunings, einer vom Patch selbst.
		it( 'emits formChange exactly once per patch', () => {
			// Der initiale Reload lässt den Wert in Ruhe, damit erst der zweite prunt.
			httpStub.post
				.mockReturnValueOnce( of( { fields: { tags: { list: [ { id: 10, name: 'Alpha' } ] } } } ) )
				.mockReturnValue( of( { fields: { tags: { list: [ { id: 11, name: 'Beta' } ], required: true } } } ) );

			setFields( [ statusField(), tagsField( { value: [ 10 ] } ) ] );
			expect( component.formGroup.get( 'tags' )!.value ).toEqual( [ 10 ] );

			component.formGroup.get( 'status' )!.setValue( 2 );
			host.formChangeEvents = []; // der Emit zur Nutzereingabe selbst zählt nicht
			vi.advanceTimersByTime( 250 );

			expect( component.formGroup.get( 'tags' )!.value ).toEqual( [] ); // es wurde wirklich geprunt
			expect( host.formChangeEvents.length ).toBe( 1 );
		} );

		it( 'does not re-enable a control while the whole form is disabled', () => {
			respondWith( { tags: { disabled: false } } );
			host.disabled.set( true );
			setFields( [ statusField(), tagsField( { disabled: true } ) ] );

			expect( component.formGroup.get( 'tags' )!.disabled ).toBe( true );
		} );

		// Ein Reload, der dasselbe zurückgibt, ist der Normalfall - z.B. weil sich ein anderer
		// Trigger geändert hat. Er darf nichts anstoßen: kein Klon (der einen Treeselect neu
		// aufbauen und bei gesetzter url erneut laden würde), kein Validator-Neubau, kein Emit.
		it( 'does nothing when the patch repeats the current values', () => {
			respondWith( { tags: { list: [ { id: 10, name: 'Alpha' }, { id: 11, name: 'Beta' } ], required: false } } );
			setFields( [ statusField(), tagsField() ] );

			expect( component.displayFields()![ 1 ] ).toBe( host.fields()![ 1 ] );

			host.formChangeEvents = [];
			component.formGroup.get( 'status' )!.setValue( 2 );
			const emitsFromTheEdit = 1;
			vi.advanceTimersByTime( 250 );

			expect( host.formChangeEvents.length ).toBe( emitsFromTheEdit );
		} );

		it( 'clones the field only when the patch really changes something', () => {
			respondWith( { tags: { list: [ { id: 11, name: 'Beta' } ] } } );
			setFields( [ statusField(), tagsField() ] );

			expect( component.displayFields()![ 1 ] ).not.toBe( host.fields()![ 1 ] );
		} );

		// Der Trigger wechselt, während die Antwort zum vorherigen Stand noch unterwegs ist. Diese
		// Antwort ist überholt und darf nicht mehr angewendet werden — sonst verwirft sie einen
		// Wert, der für den neuen Stand gültig wäre, und der neue Patch stellt ihn nicht wieder her.
		it( 'discards the answer of a request that a newer trigger superseded', () => {
			setFields( [ statusField( 1 ), tagsField( { value: [ 10 ] } ) ] );

			httpStub.post.mockImplementation( ( _url: string, payload: { status: number } ) =>
				payload.status === 2
					// Antwort zum überholten Stand: käme sie an, würde sie die 10 verwerfen.
					? of( { fields: { tags: { list: [ { id: 11, name: 'Beta' } ] } } } ).pipe( delay( 100 ) )
					: of( { fields: { tags: { list: [ { id: 10, name: 'Alpha' }, { id: 11, name: 'Beta' } ] } } } ) );

			component.formGroup.get( 'status' )!.setValue( 2 );  // t=0, Request startet bei 200, Antwort bei 300
			vi.advanceTimersByTime( 250 );
			component.formGroup.get( 'status' )!.setValue( 3 );  // t=250 - der Stand von oben ist jetzt überholt
			vi.advanceTimersByTime( 1000 );

			expect( component.formGroup.get( 'tags' )!.value ).toEqual( [ 10 ] );
		} );

		// Der Treeselect haengt beim Aufbau parent-Referenzen an die Optionsknoten. Bei
		// verschachtelten Listen wird die Liste dadurch zyklisch — ein Vergleich per
		// JSON.stringify würde beim naechsten Patch werfen und die Pipeline killen.
		it( 'survives a second patch of a nested treeselect list', () => {
			respondWith( { tags: { list: [ { id: 10, name: 'Gruppe', children: [ { id: 11, name: 'Beta' } ] } ] } } );
			setFields( [ statusField(), tagsField( { type: 'multiselect', value: [] } ) ] );

			respondWith( { tags: { list: [ { id: 20, name: 'Andere', children: [ { id: 21, name: 'Gamma' } ] } ] } } );
			component.formGroup.get( 'status' )!.setValue( 2 );
			vi.advanceTimersByTime( 250 );

			expect( host.fields()![ 1 ].list?.map( o => o.id ) ).toEqual( [ 20 ] );
		} );

		// Ein neues Formular muss seinen Initial-Reload bekommen, auch wenn die Trigger zufaellig
		// dieselben Werte tragen — Felder, Abhaengigkeiten und URL koennen komplett andere sein.
		it( 'reloads a replaced form even when the trigger values are identical', () => {
			setFields( [ statusField( 1 ), tagsField() ] );
			httpStub.post.mockClear();

			setFields( [ statusField( 1 ), tagsField( { id: 'other' } ) ] );

			expect( httpStub.post ).toHaveBeenCalledTimes( 1 );
		} );

		// Ein Patch an einem Feld darf die Render-Identitaet der anderen nicht anfassen, sonst
		// laeuft deren Kind-Input-Setter erneut (Treeselect: kompletter Neuaufbau).
		it( 'keeps the render identity of fields that this patch did not touch', () => {
			httpStub.post.mockImplementation( ( _url: string, payload: { status: number } ) =>
				of( payload.status === 1
				    ? { fields: { tags: { hint: 'erster' } } }
				    : { fields: { groups: { hint: 'zweiter' } } } ) );

			setFields( [ statusField( 1 ), tagsField(), tagsField( { id: 'groups' } ) ] );
			const tagsAfterFirstPatch = component.displayFields()![ 1 ];

			component.formGroup.get( 'status' )!.setValue( 2 );
			vi.advanceTimersByTime( 250 );

			expect( host.fields()![ 2 ].hint ).toBe( 'zweiter' );
			expect( component.displayFields()![ 1 ] ).toBe( tagsAfterFirstPatch );
		} );

		it( 'sends each url only the trigger values its own fields depend on', () => {
			setFields( [
				statusField(),
				{ id: 'secret', type: 'text', value: 'geheim' },
				tagsField(),
				tagsField( { id: 'groups', reloadUrl: '/Thing/OtherReload', reloadOn: [ 'secret' ] } ),
			] );

			const byUrl = Object.fromEntries(
				httpStub.post.mock.calls.map( ( c: unknown[] ) => [ c[ 0 ] as string, c[ 1 ] ] ) );

			expect( byUrl[ '/api/' + RELOAD_URL ] ).toEqual( { status: 1 } );
			expect( byUrl[ '/api//Thing/OtherReload' ] ).toEqual( { secret: 'geheim' } );
		} );

		it( 'rejects an option list with malformed children', () => {
			respondWith( { tags: { list: [ { id: 10, name: 'A', children: { length: 1 } } ] } } );
			setFields( [ statusField(), tagsField( { value: [ 10 ] } ) ] );

			expect( host.fields()![ 1 ].list ).toEqual( [ { id: 10, name: 'Alpha' }, { id: 11, name: 'Beta' } ] );
			expect( component.formGroup.get( 'tags' )!.value ).toEqual( [ 10 ] );
		} );

		it( 'clears a hint when the server sends null', () => {
			respondWith( { tags: { hint: null } } );
			setFields( [ statusField(), tagsField( { hint: 'alt' } ) ] );

			expect( host.fields()![ 1 ].hint ).toBeFalsy();
		} );

		// Der eigentliche Beweis für den Klon-Mechanismus: ein Treeselect liest seine Daten im
		// @Input-Setter und würde eine reine Mutation des Feld-Objekts nie mitbekommen.
		it( 'reaches a child component that snapshots its input', () => {
			respondWith( { tags: { list: [ { id: 12, name: 'Gamma' } ] } } );
			setFields( [
				statusField(),
				tagsField( { type: 'multiselect', value: [] } ),
			] );
			fixture.detectChanges();

			const labels = Array.from(
				fixture.nativeElement.querySelectorAll( 'xiri-treeselect mat-checkbox' ) as NodeListOf<HTMLElement>
			).map( el => el.textContent!.trim() );

			expect( labels ).toContain( 'Gamma' );
			expect( labels ).not.toContain( 'Alpha' );
		} );

		// Der Server ist eine Trust-Boundary: eine Antwort darf nur die abhängigen Felder genau
		// dieser URL anfassen, nur bekannte Properties setzen und nichts mit falschem Typ.
		it( 'ignores patches for fields that did not declare a dependency', () => {
			respondWith( { note: { hint: 'gekapert' } } );
			setFields( [ statusField(), tagsField(), { id: 'note', type: 'text', value: '' } ] );

			expect( host.fields()![ 2 ].hint ).toBeUndefined();
		} );

		it( 'ignores patches addressed to a different reload url', () => {
			// Nur die FormReload-URL antwortet, und zwar mit einem Patch für ein Feld, das an
			// der anderen URL hängt.
			httpStub.post.mockImplementation( ( url: string ) =>
				of( url.endsWith( '/Thing/FormReload' ) ? { fields: { groups: { hint: 'falsche url' } } } : { fields: {} } ) );

			setFields( [ statusField(), tagsField(), tagsField( { id: 'groups', reloadUrl: '/Thing/OtherReload' } ) ] );

			expect( host.fields()![ 2 ].hint ).toBeUndefined();
		} );

		it( 'ignores unknown fields, unknown properties and wrong types', () => {
			respondWith( {
				ghost: { list: [] },
				tags: { list: null, min: '3', required: 'yes', type: 'text', id: 'hijacked', value: [ 999 ] },
			} );
			setFields( [ statusField(), tagsField( { value: [ 10 ] } ) ] );

			const tags = host.fields()![ 1 ];
			expect( tags.list ).toEqual( [ { id: 10, name: 'Alpha' }, { id: 11, name: 'Beta' } ] );
			expect( tags.min ).toBeUndefined();
			expect( tags.type ).toBe( 'select' );
			expect( tags.id ).toBe( 'tags' );
			expect( component.formGroup.get( 'tags' )!.value ).toEqual( [ 10 ] );
		} );

		it( 'keeps the other url patch when one request fails', () => {
			httpStub.post.mockImplementation( ( url: string ) =>
				url.endsWith( '/Thing/FormReload' )
					? throwError( () => ( { status: 500 } ) )
					: of( { fields: { groups: { hint: 'ok' } } } ) );

			setFields( [ statusField(), tagsField(), tagsField( { id: 'groups', reloadUrl: '/Thing/OtherReload' } ) ] );

			expect( host.fields()![ 2 ].hint ).toBe( 'ok' );
			expect( snackbarStub.error ).toHaveBeenCalled();
		} );

		// Pruning entfernt nur Werte, ist also monoton: sobald nichts mehr zu entfernen ist,
		// ändert sich der Trigger-Snapshot nicht mehr und die Kette läuft aus.
		it( 'terminates a chain instead of reloading forever', () => {
			respondWith( { tags: { list: [] }, groups: { list: [] } } );
			setFields( [
				statusField(),
				tagsField( { value: [ 10 ] } ),
				tagsField( { id: 'groups', value: [ 10 ], reloadOn: [ 'tags' ] } ),
			] );

			vi.advanceTimersByTime( 5000 );

			expect( httpStub.post.mock.calls.length ).toBeLessThan( 6 );
			expect( component.formGroup.get( 'groups' )!.value ).toEqual( [] );
		} );

		// Solange der Reload läuft, zeigt das Feld noch die alte Liste. Ein Balken über dem
		// Feldblock ist die einzige Rückmeldung, die ohne Eingriff in die Formular-Semantik
		// auskommt: control.disable() würde den Wert aus formGroup.value nehmen, und genau den
		// lesen xiri-query und xiri-form.
		describe( 'Ladeanzeige', () => {

			function bar(): Element | null {
				fixture.detectChanges();
				return fixture.nativeElement.querySelector( 'mat-progress-bar' );
			}

			// Hängender Request: das Subject antwortet erst, wenn der Test es will.
			function pending(): Subject<unknown> {
				const answer = new Subject<unknown>();
				httpStub.post.mockReturnValue( answer );
				return answer;
			}

			it( 'zeigt den Balken, solange der Request läuft', () => {
				pending();
				setFields( [ statusField(), tagsField() ] );

				expect( bar() ).not.toBeNull();
			} );

			it( 'blendet den Balken nach der Antwort wieder aus', () => {
				const answer = pending();
				setFields( [ statusField(), tagsField() ] );

				answer.next( { fields: {} } );
				answer.complete();

				expect( bar() ).toBeNull();
			} );

			// Der Balken hängt am Trigger-Wechsel, nicht am Request: würde er erst in
			// fetchPatches() gesetzt, bliebe die erste Fünftelsekunde ohne Rückmeldung.
			it( 'zeigt den Balken schon während der 200ms Entprellung', () => {
				pending();
				setFields( [ statusField(), tagsField() ] );
				component.formGroup.get( 'status' )!.setValue( 2 );

				vi.advanceTimersByTime( 100 );

				expect( bar() ).not.toBeNull();
			} );

			// switchMap räumt den alten Inner-Stream ab, bevor die Projektion des neuen läuft.
			// Liefe es andersherum, würde das finalize des abgebrochenen Requests den gerade
			// gesetzten Balken wieder löschen.
			it( 'lässt den Balken an, wenn ein zweiter Trigger-Wechsel den Request abbricht', () => {
				pending();
				setFields( [ statusField(), tagsField() ] );

				component.formGroup.get( 'status' )!.setValue( 2 );
				vi.advanceTimersByTime( 250 );

				expect( bar() ).not.toBeNull();
			} );

			it( 'blendet den Balken auch bei einem Fehler aus', () => {
				httpStub.post.mockReturnValue( throwError( () => new Error( 'kaputt' ) ) );
				setFields( [ statusField(), tagsField() ] );

				expect( bar() ).toBeNull();
			} );

			it( 'zeigt ohne reloadOn nie einen Balken', () => {
				setFields( [ statusField(), { id: 'note', type: 'text', value: '' } ] );

				expect( bar() ).toBeNull();
			} );
		} );
	} );
	describe( 'addUrl ("+"-Button: neue Option per Dialog anlegen)', () => {

		const ADD_URL = '/Thing/Add';
		let afterClosed: Subject<unknown>;

		beforeEach( () => {
			afterClosed = new Subject<unknown>();
			dialogStub.open.mockReturnValue( { afterClosed: () => afterClosed.asObservable(), close: vi.fn() } );
		} );

		function selectField( over: Partial<XiriFormField> = {} ): XiriFormField {
			return {
				id: 'x', type: 'select', required: false, search: false, value: null,
				list: [ { id: 10, name: 'Alpha' }, { id: 11, name: 'Beta' } ], addUrl: ADD_URL,
				...over,
			};
		}

		function addButtons() {
			return fixture.debugElement.queryAll( By.css( 'button.add-option' ) );
		}

		async function clickAdd() {
			addButtons()[ 0 ].nativeElement.click();
			await vi.waitFor( () => expect( dialogStub.open ).toHaveBeenCalled() );
		}

		function created( id: unknown = 99, name: unknown = 'Neu' ) {
			afterClosed.next( { done: true, created: { id, name } } );
			fixture.detectChanges();
		}

		it( 'rendert den Button nur bei Feldern mit addUrl', () => {
			host.fields.set( [ selectField(), selectField( { id: 'y', addUrl: undefined } ) ] );
			fixture.detectChanges();

			expect( addButtons().length ).toBe( 1 );
		} );

		it( 'öffnet den Dialog per GET auf addUrl, ohne das Select aufzuklappen', async () => {
			host.fields.set( [ selectField() ] );
			fixture.detectChanges();

			await clickAdd();

			expect( dialogStub.open ).toHaveBeenCalledWith( expect.anything(), { data: { type: 'load', url: ADD_URL } } );
			expect( document.querySelector( '.mat-mdc-select-panel' ) ).toBeNull();
		} );

		it( 'ist bei deaktiviertem Formular deaktiviert', () => {
			host.fields.set( [ selectField() ] );
			host.disabled.set( true );
			fixture.detectChanges();

			expect( addButtons()[ 0 ].nativeElement.disabled ).toBe( true );
		} );

		it( 'übernimmt und selektiert die neue Option (Single-Select mit leerem Wert)', async () => {
			host.fields.set( [ selectField() ] );
			fixture.detectChanges();
			await clickAdd();

			created();

			expect( component.formGroup.get( 'x' )!.value ).toBe( 99 );
			expect( component.fields()![ 0 ].list ).toContainEqual( { id: 99, name: 'Neu' } );
		} );

		it( 'ergänzt bei multiple die bestehenden Werte und dedupliziert', async () => {
			host.fields.set( [ selectField( { multiple: true, value: [ 10 ] } ) ] );
			fixture.detectChanges();
			await clickAdd();
			created();

			expect( component.formGroup.get( 'x' )!.value ).toEqual( [ 10, 99 ] );

			dialogStub.open.mockClear();
			await clickAdd();
			created();

			expect( component.formGroup.get( 'x' )!.value ).toEqual( [ 10, 99 ] );
			expect( component.fields()![ 0 ].list!.filter( o => o.id === 99 ).length ).toBe( 1 );
		} );

		it( 'funktioniert beim multiselect (treeselect ohne url)', async () => {
			host.fields.set( [ selectField( { type: 'multiselect', value: [ 10 ] } ) ] );
			fixture.detectChanges();
			await clickAdd();

			created();

			expect( component.formGroup.get( 'x' )!.value ).toEqual( [ 10, 99 ] );
		} );

		it( 'funktioniert bei chips und zeigt das Label der neuen Option', async () => {
			host.fields.set( [ selectField( { type: 'chips', value: [ 'frei' ] } ) ] );
			fixture.detectChanges();
			await clickAdd();

			created();

			expect( component.formGroup.get( 'x' )!.value ).toEqual( [ 'frei', 99 ] );
			expect( fixture.nativeElement.textContent ).toContain( 'Neu' );
		} );

		it( 'lässt bei Abbruch alles unverändert', async () => {
			host.fields.set( [ selectField( { value: 10 } ) ] );
			fixture.detectChanges();
			await clickAdd();

			afterClosed.next( null );
			fixture.detectChanges();

			expect( component.formGroup.get( 'x' )!.value ).toBe( 10 );
			expect( component.fields()![ 0 ].list!.length ).toBe( 2 );
		} );

		it( 'schreibt nicht in ein Formular, das während des Dialogs gewechselt hat', async () => {
			host.fields.set( [ selectField() ] );
			fixture.detectChanges();
			await clickAdd();

			// Die Control-Identität entscheidet, nicht die Feld-ID: zweites Formular mit derselben Select-ID.
			host.fields.set( [ selectField( { value: 11 } ) ] );
			fixture.detectChanges();
			const newControl = component.formGroup.get( 'x' );
			expect( () => created() ).not.toThrow();

			expect( component.formGroup.get( 'x' ) ).toBe( newControl );
			expect( newControl!.value ).toBe( 11 );
			expect( component.fields()![ 0 ].list!.length ).toBe( 2 );
		} );

		it( 'verwirft das Ergebnis, wenn das Control inzwischen deaktiviert wurde', async () => {
			host.fields.set( [ selectField( { value: 10 } ) ] );
			fixture.detectChanges();
			await clickAdd();

			component.formGroup.get( 'x' )!.disable();
			created();

			expect( component.formGroup.get( 'x' )!.value ).toBe( 10 );
		} );

		it( 'markiert das Control als dirty (Stepper invalidiert Folgeschritte über pristine)', async () => {
			host.fields.set( [ selectField() ] );
			fixture.detectChanges();
			await clickAdd();
			expect( component.formGroup.get( 'x' )!.dirty ).toBe( false );

			created();

			expect( component.formGroup.get( 'x' )!.dirty ).toBe( true );
		} );

		it( 'übernimmt created nur bei done: true', async () => {
			host.fields.set( [ selectField( { value: 10 } ) ] );
			fixture.detectChanges();
			await clickAdd();

			afterClosed.next( { done: false, created: { id: 99, name: 'Neu' } } );
			fixture.detectChanges();

			expect( component.formGroup.get( 'x' )!.value ).toBe( 10 );
		} );

		it( 'übernimmt bei chips String-IDs und zeigt das Label der neuen Option', async () => {
			host.fields.set( [ selectField( { type: 'chips', value: [ 'frei' ] } ) ] );
			fixture.detectChanges();
			await clickAdd();

			created( 'tag-99', 'Neu' );

			expect( component.formGroup.get( 'x' )!.value ).toEqual( [ 'frei', 'tag-99' ] );
			expect( component.fields()![ 0 ].list ).toContainEqual( { id: 'tag-99', name: 'Neu' } );
			expect( fixture.nativeElement.textContent ).toContain( 'Neu' );
		} );

		it( 'öffnet keinen Dialog mehr, wenn die Komponente während des Imports zerstört wurde', async () => {
			host.fields.set( [ selectField() ] );
			fixture.detectChanges();

			addButtons()[ 0 ].nativeElement.click();
			fixture.destroy();
			await new Promise( resolve => setTimeout( resolve, 300 ) );

			expect( dialogStub.open ).not.toHaveBeenCalled();
		} );

		it( 'ignoriert ungültige created-Antworten, akzeptiert aber id 0', async () => {
			host.fields.set( [ selectField( { value: 10 } ) ] );
			fixture.detectChanges();
			await clickAdd();

			created( null, 'Neu' );
			expect( component.formGroup.get( 'x' )!.value ).toBe( 10 );
			afterClosed.next( { done: true, created: { id: 5 } } );
			fixture.detectChanges();
			expect( component.formGroup.get( 'x' )!.value ).toBe( 10 );

			created( 0, 'Null' );
			expect( component.formGroup.get( 'x' )!.value ).toBe( 0 );
		} );
	} );

	describe( 'serverErrors', () => {
		it( 'zeigt den Server-Fehler als mat-error am Feld und löscht ihn bei Eingabe', () => {
			host.fields.set( [ { id: 'name', type: 'text', value: 'ab' } ] );
			fixture.detectChanges();

			host.serverErrors.set( { name: 'zu kurz', unbekannt: 'wird ignoriert' } );
			fixture.detectChanges();

			const control = component.formGroup.get( 'name' )!;
			expect( control.hasError( 'server' ) ).toBe( true );
			const errorEl = fixture.nativeElement.querySelector( 'mat-error' ) as HTMLElement | null;
			expect( errorEl?.textContent?.trim() ).toBe( 'zu kurz' );

			control.setValue( 'abc' );
			fixture.detectChanges();
			expect( control.hasError( 'server' ) ).toBe( false );
			expect( fixture.nativeElement.querySelector( 'mat-error' ) ).toBeNull();
		} );

		it( 'fokussiert das erste Feld mit Server-Fehler', () => {
			host.fields.set( [ { id: 'a', type: 'text', value: 'x' }, { id: 'b', type: 'textarea', value: 'y' } ] );
			fixture.detectChanges();

			host.serverErrors.set( { b: 'falsch' } );
			fixture.detectChanges();

			expect( document.activeElement ).toBe( fixture.nativeElement.querySelector( 'textarea' ) );
		} );
	} );
} );
