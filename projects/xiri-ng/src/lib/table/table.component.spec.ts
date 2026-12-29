import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { TestBed, ComponentFixture } from '@angular/core/testing';
import { ChangeDetectorRef, Component, signal, viewChild } from '@angular/core';
import { MatPaginator } from '@angular/material/paginator';
import { MatSort } from '@angular/material/sort';
import { of, Subject, throwError } from 'rxjs';
import { XiriTableCellValue, XiriTableComponent, XiriTableOptions, XiriTableRow, XiriTableSettings } from './table.component';
import { normalizeEditValue } from './cell';
import { XiriButton } from '../button/button.component';
import { XiriTableField } from '../raw-table/tabefield.interface';
import { XiriDataService } from '../services/data.service';
import { XiriDownloadService } from '../services/download.service';
import { XiriSnackbarService } from '../services/snackbar.service';
import { XiriSessionStorageService } from '../services/sessionStorage.service';
import { XiriResponseHandlerService, XIRI_PANEL_HOST } from '../services/response-handler.service';
import { MatDialog } from '@angular/material/dialog';
import { provideRouter, Router } from '@angular/router';
import { By } from '@angular/platform-browser';
import { MatTooltip } from '@angular/material/tooltip';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { MatMenuHarness } from '@angular/material/menu/testing';
import { MatTooltipHarness } from '@angular/material/tooltip/testing';
import { CdkDragDrop, CdkDragStart, CdkDropList } from '@angular/cdk/drag-drop';

// Narrow view onto the component's private members the tests reach into.
interface TableInternals {
	_displayeddata: XiriTableRow[];
	callReturn( result: unknown ): void;
	getSortingDataAccessor(): ( data: XiriTableRow, sortHeaderId: string ) => string | number;
	dialogRef?: { close( value: unknown ): void };
	_changeDetectorRef: ChangeDetectorRef;
	onTableUpdate( id: unknown, field: string, content: unknown ): void;
	setFooter( footer: Record<string, XiriTableCellValue> ): void;
}

function internals( component: XiriTableComponent ): TableInternals {
	return component as unknown as TableInternals;
}

// A table-response callbacks bag (matches XiriResponseHandlerService.handle's second arg).
interface ResponseCallbacks {
	onTableRefresh?: () => void;
	onTableUpdate?: ( id: unknown, field: string, content: unknown ) => void;
}

@Component( {
	selector: 'xiri-table-test-host',
	template: `<xiri-table [settings]="settings()" [filterData]="filterData()" />`,
	imports: [ XiriTableComponent ],
} )
class TestHostComponent {
	settings = signal<XiriTableSettings>( {
		fields: [
			{ id: 'name', name: 'Name' },
			{ id: 'age', name: 'Age' },
		],
		data: [
			{ id: 1, name: 'Alice', age: 30 },
			{ id: 2, name: 'Bob', age: 25 },
		],
	} );
	filterData = signal<Record<string, unknown> | null | undefined>( undefined );
	table = viewChild.required( XiriTableComponent );
}

describe( 'XiriTableComponent', () => {
	let fixture: ComponentFixture<TestHostComponent>;
	let host: TestHostComponent;
	let component: XiriTableComponent;
	let mockDataService: {
		get: ReturnType<typeof vi.fn>;
		post: ReturnType<typeof vi.fn>;
		postFileResponse: ReturnType<typeof vi.fn>;
	};
	let mockDownloadService: { download: ReturnType<typeof vi.fn>; openTab: ReturnType<typeof vi.fn> };
	let mockSnackbar: { error: ReturnType<typeof vi.fn> };
	let mockDialog: { open: ReturnType<typeof vi.fn> };
	let mockSessionStorage: {
		set: ReturnType<typeof vi.fn>;
		getTimeout: ReturnType<typeof vi.fn>;
	};
	let mockResponseHandler: { handle: ReturnType<typeof vi.fn> };

	function initMocks() {
		mockDataService = {
			get: vi.fn().mockReturnValue( of( {} ) ),
			post: vi.fn().mockReturnValue( of( { data: [] } ) ),
			postFileResponse: vi.fn().mockReturnValue( of( { headers: { get: () => null }, body: new Blob() } ) ),
		};
		mockDownloadService = { download: vi.fn(), openTab: vi.fn().mockReturnValue( null ) };
		mockSnackbar = { error: vi.fn() };
		mockDialog = { open: vi.fn() };
		mockSessionStorage = {
			set: vi.fn(),
			getTimeout: vi.fn().mockReturnValue( null ),
		};
		mockResponseHandler = { handle: vi.fn() };
	}

	function createFixture( settings?: XiriTableSettings ) {
		fixture?.destroy();
		TestBed.resetTestingModule();
		TestBed.configureTestingModule( {
			imports: [ TestHostComponent ],
			providers: [
				provideRouter( [] ),
				{ provide: XiriDataService, useValue: mockDataService },
				{ provide: XiriDownloadService, useValue: mockDownloadService },
				{ provide: XiriSnackbarService, useValue: mockSnackbar },
				{ provide: MatDialog, useValue: mockDialog },
				{ provide: XiriSessionStorageService, useValue: mockSessionStorage },
				{ provide: XiriResponseHandlerService, useValue: mockResponseHandler },
			],
		} );

		fixture = TestBed.createComponent( TestHostComponent );
		host = fixture.componentInstance;
		if ( settings ) {
			host.settings.set( settings );
		}
		fixture.detectChanges();
		component = host.table();
	}

	beforeEach( () => {
		initMocks();
		createFixture();
	} );

	afterEach( () => {
		if ( component ) {
			component.dataSource.disconnect();
		}
		fixture?.destroy();
		TestBed.resetTestingModule();
	} );

	it( 'should create', () => {
		expect( component ).toBeTruthy();
	} );

	it( 'should initialize with default options', () => {
		expect( component.options.sort ).toBe( true );
		expect( component.options.search ).toBe( true );
		expect( component.options.pagination ).toBe( true );
		expect( component.options.itemsPerPage ).toBe( 50 );
		expect( component.options.select ).toBe( false );
		expect( component.options.dense ).toBe( false );
	} );

	describe( 'loadFields', () => {
		it( 'should set up displayed columns from settings fields', () => {
			expect( component.displayedColumns.length ).toBe( 2 );
			expect( component.columnsToDisplay ).toContain( 'name' );
			expect( component.columnsToDisplay ).toContain( 'age' );
		} );

		it( 'gibt numerischen Spalten die number-Klasse (Basis für Rechtsbündigkeit)', () => {
			createFixture( {
				fields: [ { id: 'betrag', name: 'Betrag', format: 'number' } ],
				data: [],
			} );

			const col = component.displayedColumns.find( c => c.id === 'betrag' );
			expect( col!.display ).toContain( 'number' );
		} );

		it( 'should skip fields with format "id"', () => {
			createFixture( {
				fields: [
					{ id: 'id', name: 'ID', format: 'id' },
					{ id: 'name', name: 'Name' },
				],
				data: [],
			} );

			expect( component.columnsToDisplay ).not.toContain( 'id' );
			expect( component.columnsToDisplay ).toContain( 'name' );
		} );

		it( 'should handle header format as extra header', () => {
			createFixture( {
				fields: [
					{ id: 'group', name: 'Group', format: 'header' },
					{ id: 'name', name: 'Name' },
				],
				data: [],
			} );

			expect( component.extraHeaderFields.length ).toBe( 1 );
			expect( component.extraHeaders ).toContain( 'group' );
		} );

		it( 'should hide fields with hide=true', () => {
			createFixture( {
				fields: [
					{ id: 'name', name: 'Name' },
					{ id: 'secret', name: 'Secret', hide: true },
				],
				data: [],
			} );

			expect( component.columnsToDisplay ).not.toContain( 'secret' );
		} );

		it( 'should add select column when options.select is true', () => {
			createFixture( {
				fields: [ { id: 'name', name: 'Name' } ],
				data: [],
				options: { select: true },
			} );

			expect( component.columnsToDisplay[ 0 ] ).toBe( 'select' );
		} );
	} );

	describe( 'data loading', () => {
		it( 'should load inline data without making API calls', () => {
			expect( component.loading() ).toBe( false );
			expect( component.dataSource.data.length ).toBe( 2 );
			expect( mockDataService.post ).not.toHaveBeenCalled();
		} );

		it( 'should set loading to false after inline data', () => {
			expect( component.loading() ).toBe( false );
		} );

		it( 'should load data from URL via POST', () => {
			const responseData = {
				data: [ { id: 1, name: 'Test' } ],
				fields: [ { id: 'name', name: 'Name' } ],
			};
			mockDataService.post.mockReturnValue( of( responseData ) );

			createFixture( { url: 'test/data' } );

			expect( mockDataService.post ).toHaveBeenCalled();
		} );

		it( 'should handle API error response', () => {
			mockDataService.post.mockReturnValue(
				throwError( () => ( { error: { error: 'Server error' }, statusText: 'Internal Server Error' } ) )
			);

			createFixture( { url: 'test/data', fields: [ { id: 'name', name: 'Name' } ] } );

			expect( component.errorMsg ).toBe( 'Server error' );
			expect( component.loading() ).toBe( false );
		} );

		it( 'should handle API error without error.error', () => {
			mockDataService.post.mockReturnValue(
				throwError( () => ( { statusText: 'Not Found' } ) )
			);

			createFixture( { url: 'test/data', fields: [ { id: 'name', name: 'Name' } ] } );

			expect( component.errorMsg ).toBe( 'Not Found' );
		} );

		it( 'should set empty data on null response', () => {
			mockDataService.post.mockReturnValue( of( null ) );

			createFixture( { url: 'test/data', fields: [ { id: 'name', name: 'Name' } ] } );

			expect( component.errorMsg ).toBe( 'ERROR: unknown server response' );
		} );

		it( 'should handle empty data arrays', () => {
			createFixture( {
				fields: [ { id: 'name', name: 'Name' } ],
				data: [],
			} );

			expect( component.dataSource.data ).toEqual( [] );
			expect( component.loading() ).toBe( false );
		} );

		it( 'should set lastUpdated after a successful URL load', () => {
			mockDataService.post.mockReturnValue( of( { data: [], fields: [ { id: 'name', name: 'Name' } ] } ) );

			createFixture( { url: 'test/data', fields: [ { id: 'name', name: 'Name' } ] } );

			expect( component.lastUpdated() ).not.toBeNull();
		} );

		it( 'should render the data-age indicator after a load', () => {
			mockDataService.post.mockReturnValue( of( { data: [], fields: [ { id: 'name', name: 'Name' } ] } ) );

			createFixture( { url: 'test/data', fields: [ { id: 'name', name: 'Name' } ] } );
			fixture.detectChanges();

			const el = fixture.nativeElement.querySelector( '[data-testid="table-last-updated"]' );
			expect( el ).toBeTruthy();
		} );

		it( 'should show a retry button on error and reload on click', () => {
			mockDataService.post.mockReturnValue(
				throwError( () => ( { error: { error: 'Server error' } } ) )
			);

			createFixture( { url: 'test/data', fields: [ { id: 'name', name: 'Name' } ] } );
			fixture.detectChanges();

			const btn = fixture.nativeElement.querySelector( '[data-testid="table-retry"]' ) as HTMLButtonElement;
			expect( btn ).toBeTruthy();

			mockDataService.post.mockReturnValue( of( { data: [] } ) );
			const callsBefore = mockDataService.post.mock.calls.length;
			btn.click();
			expect( mockDataService.post.mock.calls.length ).toBe( callsBefore + 1 );
		} );
	} );

	describe( 'search', () => {
		it( 'should filter data on searchDo', () => {
			component.searchDo( '  ALICE  ' );
			expect( component.searchText ).toBe( 'alice' );
			expect( component.dataSource.filter ).toBe( 'alice' );
		} );

		it( 'should reset paginator on search', () => {
			const firstPageSpy = vi.fn();
			component.dataSource.paginator = {
				firstPage: firstPageSpy,
				page: new Subject(),
				initialized: new Subject(),
				pageIndex: 0,
				pageSize: 50,
			} as unknown as MatPaginator;
			component.searchDo( 'test' );
			expect( firstPageSpy ).toHaveBeenCalled();
		} );

		it( 'zeigt bei aktiver Suche ohne Treffer „Keine Treffer“ und setzt die Suche zurück', async () => {
			vi.useFakeTimers();
			try {
				component.searchDo( 'zzz' );
				fixture.detectChanges();
				const el = fixture.nativeElement as HTMLElement;
				expect( el.querySelector( 'xiri-empty-state .title' )?.textContent ).toContain( 'Keine Treffer' );
				expect( el.querySelector( '.nodata' ) ).toBeNull();

				( el.querySelector( '[data-testid="table-reset-filters"]' ) as HTMLButtonElement ).click();
				fixture.detectChanges();
				await vi.advanceTimersByTimeAsync( 300 );
				fixture.detectChanges();

				expect( component.searchText ).toBe( '' );
				expect( component.dataSource.filteredData.length ).toBe( 2 );
				expect( el.querySelector( '[data-testid="table-reset-filters"]' ) ).toBeNull();
			} finally {
				vi.useRealTimers();
			}
		} );

		it( 'zeigt ohne Filter weiter den normalen Leerzustand', () => {
			host.settings.set( { fields: [ { id: 'name', name: 'Name' } ], data: [] } );
			fixture.detectChanges();
			const el = fixture.nativeElement as HTMLElement;
			expect( el.querySelector( '.nodata' )?.textContent ).toContain( 'no data found' );
			expect( el.querySelector( '[data-testid="table-reset-filters"]' ) ).toBeNull();
		} );
	} );

	describe( 'saveState: gespeicherte Suche wiederherstellen', () => {
		const fields = [ { id: 'name', name: 'Name' } ];

		it( 'filtert client-side flache Zeilen sofort nach dem gespeicherten Suchtext', () => {
			mockSessionStorage.getTimeout.mockReturnValue( { filter: 'alice' } );
			createFixture( {
				fields,
				data: [ { id: 1, name: 'Alice' }, { id: 2, name: 'Bob' } ],
				options: { search: true, saveState: true, saveStateId: 'kaufliste' },
			} );

			expect( component.searchTextInit ).toBe( 'alice' );
			expect( component.dataSource.filter ).toBe( 'alice' );
			expect( component.dataSource.filteredData.map( r => r[ 'name' ] ) ).toEqual( [ 'Alice' ] );
		} );

		it( 'schickt den gespeicherten Suchtext server-side bereits mit dem ersten Request', () => {
			mockSessionStorage.getTimeout.mockReturnValue( { filter: 'alice' } );
			mockDataService.post.mockReturnValue( of( { data: [ { id: 1, name: 'Alice' } ], totalCount: 1 } ) );
			createFixture( {
				fields,
				url: 'test/data',
				options: { search: true, serverSide: true, pagination: true, saveState: true, saveStateId: 'kaufliste' },
			} );

			expect( mockDataService.post ).toHaveBeenCalledTimes( 1 );
			expect( mockDataService.post.mock.calls[ 0 ][ 1 ] ).toMatchObject( { _search: 'alice' } );
		} );
	} );

	describe( 'selection', () => {
		it( 'should start with empty selection', () => {
			expect( component.selection.isEmpty() ).toBe( true );
		} );

		it( 'should toggle all selectable rows with masterToggle', () => {
			createFixture( {
				fields: [ { id: 'name', name: 'Name' } ],
				data: [
					{ id: 1, name: 'A' },
					{ id: 2, name: 'B' },
				],
				options: { select: true },
			} );

			// Simulate _displayeddata (normally set by dataSource.connect)
			internals( component )._displayeddata = component.dataSource.data;

			component.masterToggle();
			expect( component.selection.selected.length ).toBe( 2 );

			component.masterToggle();
			expect( component.selection.isEmpty() ).toBe( true );
		} );

		it( 'should skip rows with select=false in masterToggle', () => {
			createFixture( {
				fields: [ { id: 'name', name: 'Name' } ],
				data: [
					{ id: 1, name: 'A' },
					{ id: 2, name: 'B', select: false },
				],
				options: { select: true },
			} );
			internals( component )._displayeddata = component.dataSource.data;

			component.masterToggle();
			expect( component.selection.selected.length ).toBe( 1 );
		} );

		it( 'should check isAllSelected correctly', () => {
			createFixture( {
				fields: [ { id: 'name', name: 'Name' } ],
				data: [ { id: 1, name: 'A' }, { id: 2, name: 'B' } ],
				options: { select: true },
			} );
			internals( component )._displayeddata = component.dataSource.data;

			expect( component.isAllSelected() ).toBe( false );
			component.masterToggle();
			expect( component.isAllSelected() ).toBe( true );
		} );
	} );

	describe( 'bulk actions (UX-007)', () => {
		const apiButton: XiriButton = { text: 'Archive', type: 'button', action: 'api', url: '/bulk/archive', color: 'primary' };
		const delButton: XiriButton = { text: 'Delete', type: 'button', action: 'api', url: '/bulk/delete', color: 'warn' };

		function bulkFixture( extra: Partial<XiriTableSettings['options']> = {} ) {
			createFixture( {
				fields: [ { id: 'name', name: 'Name' } ],
				data: [ { id: 1, name: 'A' }, { id: 2, name: 'B' } ],
				options: { bulkActions: [ apiButton ], ...extra },
			} );
			internals( component )._displayeddata = component.dataSource.data;
		}

		it( 'shows the selection column when bulkActions are set (even without options.select)', () => {
			bulkFixture();
			expect( component.showSelectColumn ).toBe( true );
			expect( component.columnsToDisplay[ 0 ] ).toBe( 'select' );
		} );

		it( 'shows the bulk bar only once at least one row is selected', () => {
			bulkFixture();
			fixture.detectChanges();
			expect( fixture.nativeElement.querySelector( '[data-testid="table-bulk-bar"]' ) ).toBeNull();

			component.selection.select( component.dataSource.data[ 0 ] );
			internals( component )._changeDetectorRef.markForCheck();
			fixture.detectChanges();
			expect( fixture.nativeElement.querySelector( '[data-testid="table-bulk-bar"]' ) ).toBeTruthy();
		} );

		it( 'passes mode "page" and the selected ids to the action', () => {
			bulkFixture();
			component.masterToggle(); // selects both page rows
			mockDataService.post.mockReturnValue( of( {} ) );

			component.bulkAction( new MouseEvent( 'click' ), apiButton );

			expect( mockDataService.post ).toHaveBeenCalledWith( '/bulk/archive', expect.objectContaining( {
				ids: [ 1, 2 ],
				mode: 'page',
				count: 2,
			} ) );
			// page mode must NOT smuggle a filter that would widen the scope
			const payload = mockDataService.post.mock.calls.at( -1 )![ 1 ] as Record<string, unknown>;
			expect( 'filter' in payload ).toBe( false );
		} );

		it( 'passes mode "allResults" with the total count and the filter, NOT just the page', () => {
			bulkFixture( { serverSide: true, selectAllResults: true } );
			component.selection.select( component.dataSource.data[ 0 ] );
			( component as unknown as { _totalCount: { set( n: number ): void } } )._totalCount.set( 100 );
			component.selectAllResults();
			mockDataService.post.mockReturnValue( of( {} ) );

			component.bulkAction( new MouseEvent( 'click' ), apiButton );

			const payload = mockDataService.post.mock.calls.at( -1 )![ 1 ] as Record<string, unknown>;
			expect( payload.mode ).toBe( 'allResults' );
			expect( payload.count ).toBe( 100 );
			expect( 'filter' in payload ).toBe( true );
		} );

		it( 'bulkCount reflects the whole result set in allResults mode', () => {
			bulkFixture( { serverSide: true } );
			component.selection.select( component.dataSource.data[ 0 ] );
			( component as unknown as { _totalCount: { set( n: number ): void } } )._totalCount.set( 42 );

			expect( component.bulkCount() ).toBe( 1 ); // page mode: one selected
			component.selectAllResults();
			expect( component.bulkCount() ).toBe( 42 ); // all-results mode: full total
		} );

		// Row ids come straight from the backend as int64 values and may exceed the
		// int32 range, or be non-numeric strings. The old unary-plus coercion turned
		// 'abc' into NaN and dropped it into the request body.
		it( 'passes selected ids through verbatim, without numeric coercion', () => {
			createFixture( {
				fields: [ { id: 'name', name: 'Name' } ],
				data: [
					{ id: 3000000000, name: 'Big' },
					{ id: 'abc', name: 'String' },
				],
				options: { bulkActions: [ apiButton ] },
			} );
			internals( component )._displayeddata = component.dataSource.data;
			component.masterToggle();
			mockDataService.post.mockReturnValue( of( {} ) );

			component.bulkAction( new MouseEvent( 'click' ), apiButton );

			expect( mockDataService.post ).toHaveBeenCalledWith( '/bulk/archive', expect.objectContaining( {
				ids: [ 3000000000, 'abc' ],
			} ) );
		} );

		// A row without an id cannot be the target of an action — the payload only carries ids,
		// so such a row would be silently absent while `count` still claimed it. It must never
		// enter the selection in the first place, otherwise count and ids disagree.
		it( 'never selects rows without an id, so count and ids agree', () => {
			createFixture( {
				fields: [ { id: 'name', name: 'Name' } ],
				data: [ { id: 7, name: 'A' }, { name: 'No id' } ],
				options: { bulkActions: [ apiButton ] },
			} );
			internals( component )._displayeddata = component.dataSource.data;
			component.masterToggle();
			mockDataService.post.mockReturnValue( of( {} ) );

			expect( component.selection.selected.length ).toBe( 1 );
			expect( component.bulkCount() ).toBe( 1 );

			component.bulkAction( new MouseEvent( 'click' ), apiButton );

			expect( mockDataService.post ).toHaveBeenCalledWith( '/bulk/archive', expect.objectContaining( {
				ids:   [ 7 ],
				count: 1,
			} ) );
		} );

		// Guard against the whole selection being unusable: if every selected row lacks an id,
		// firing the action would post an empty id list and the backend would act on nothing.
		it( 'does not fire a bulk action when no row is selectable', () => {
			createFixture( {
				fields: [ { id: 'name', name: 'Name' } ],
				data: [ { name: 'No id' }, { name: 'Also none' } ],
				options: { bulkActions: [ apiButton ] },
			} );
			internals( component )._displayeddata = component.dataSource.data;
			component.masterToggle();

			expect( component.selection.isEmpty() ).toBe( true );

			component.bulkAction( new MouseEvent( 'click' ), apiButton );

			expect( mockDataService.post ).not.toHaveBeenCalled();
		} );

		it( 'confirms destructive actions with the exact count and aborts on cancel', () => {
			bulkFixture();
			component.masterToggle();
			const confirmSpy = vi.spyOn( window, 'confirm' ).mockReturnValue( false );

			component.bulkAction( new MouseEvent( 'click' ), delButton );

			expect( confirmSpy ).toHaveBeenCalledWith( expect.stringContaining( '2' ) );
			expect( mockDataService.post ).not.toHaveBeenCalledWith( '/bulk/delete', expect.anything() );
			confirmSpy.mockRestore();
		} );

		it( 'clears the selection after a successful action', () => {
			bulkFixture();
			component.masterToggle();
			expect( component.selection.hasValue() ).toBe( true );
			mockDataService.post.mockReturnValue( of( {} ) );

			component.bulkAction( new MouseEvent( 'click' ), apiButton );

			expect( component.selection.isEmpty() ).toBe( true );
			expect( component.bulkAllResults() ).toBe( false );
		} );
	} );

	// The table renders several icon-only buttons itself instead of delegating to
	// xiri-buttonstyle, so none of them inherit its aria-label. matTooltip only
	// contributes aria-describedby, never a name.
	describe( 'accessible names for icon-only buttons', () => {

		it( 'names the cell menu trigger from hint', () => {
			createFixture( {
				fields: [ {
					id:      'actions',
					name:    '',
					format:  'buttons',
					buttons: [ {
						text:      '',
						type:      'icon',
						action:    'menu',
						icon:      'more_vert',
						hint:      'Zeilenaktionen',
						menuItems: [ { action: 'link', url: '/x', text: 'Öffnen' } ],
					} ],
				} ],
				data: [ { id: 1, actions: [ '/row/1' ] } ],
			} );

			const trigger = fixture.nativeElement.querySelector( 'td button[mat-icon-button]' );
			expect( trigger?.getAttribute( 'aria-label' ) ).toBe( 'Zeilenaktionen' );
		} );

		it( 'names the selection buttons from hint', () => {
			createFixture( {
				fields:  [ { id: 'name', name: 'Name' } ],
				data:    [ { id: 1, name: 'A' } ],
				options: {
					select:        true,
					selectButtons: [
						{ text: '', type: 'icon', action: 'dialog', icon: 'edit', hint: 'Auswahl bearbeiten', url: '/d' },
						{ text: '', type: 'icon', action: 'api', icon: 'send', hint: 'Auswahl senden', url: '/a' },
						{ text: '', type: 'icon', action: 'download', icon: 'download', hint: 'Auswahl exportieren', url: '/e' },
					],
				},
			} );

			const labels = [ ...fixture.nativeElement.querySelectorAll( '.select-buttons button[mat-icon-button]' ) ]
					.map( ( b: Element ) => b.getAttribute( 'aria-label' ) );
			expect( labels ).toEqual( [ 'Auswahl bearbeiten', 'Auswahl senden', 'Auswahl exportieren' ] );
		} );

		it( 'names the inline-edit confirm button', () => {
			createFixture( {
				fields:  [ { id: 'name', name: 'Name', editable: true } ],
				data:    [ { id: 1, name: 'A' } ],
			} );
			component.options.editUrl = '/edit';   // ohne editUrl startet der Edit nicht
			component.startInlineEdit( component.dataSource.data[ 0 ], component.displayedColumns[ 0 ] );
			internals( component )._changeDetectorRef.markForCheck();
			fixture.detectChanges();

			const confirm = fixture.nativeElement.querySelector( '.xiri-inline-edit-confirm' );
			expect( confirm ).toBeTruthy();
			expect( confirm?.getAttribute( 'aria-label' ) ).toBeTruthy();
		} );
	} );

	// The table renders XiriButton directly in three places, so honouring hide only
	// inside xiri-button would leave it dead here.
	describe( 'hide on table buttons', () => {

		it( 'does not render a hidden bulk action', () => {
			createFixture( {
				fields:  [ { id: 'name', name: 'Name' } ],
				data:    [ { id: 1, name: 'A' } ],
				options: {
					bulkActions: [
						{ text: 'Sichtbar', type: 'button', action: 'api', url: '/a' },
						{ text: 'Versteckt', type: 'button', action: 'api', url: '/b', hide: true },
					],
				},
			} );
			internals( component )._displayeddata = component.dataSource.data;
			component.masterToggle();
			internals( component )._changeDetectorRef.markForCheck();
			fixture.detectChanges();

			const bar = fixture.nativeElement.querySelector( '[data-testid="table-bulk-bar"]' );
			expect( bar?.textContent ).toContain( 'Sichtbar' );
			expect( bar?.textContent ).not.toContain( 'Versteckt' );
		} );

		it( 'does not render a hidden selection button', () => {
			createFixture( {
				fields:  [ { id: 'name', name: 'Name' } ],
				data:    [ { id: 1, name: 'A' } ],
				options: {
					select:        true,
					selectButtons: [
						{ text: '', type: 'icon', action: 'api', icon: 'send', hint: 'Sichtbar', url: '/a' },
						{ text: '', type: 'icon', action: 'api', icon: 'delete', hint: 'Versteckt', url: '/b', hide: true },
					],
				},
			} );

			const labels = [ ...fixture.nativeElement.querySelectorAll( '.select-buttons button[mat-icon-button]' ) ]
					.map( ( b: Element ) => b.getAttribute( 'aria-label' ) );
			expect( labels ).toEqual( [ 'Sichtbar' ] );
		} );

		it( 'does not render a hidden cell button', () => {
			createFixture( {
				fields: [ {
					id:      'actions',
					name:    '',
					format:  'buttons',
					buttons: [
						{ text: '', type: 'icon', action: 'api', icon: 'edit', hint: 'Sichtbar' },
						{ text: '', type: 'icon', action: 'api', icon: 'delete', hint: 'Versteckt', hide: true },
					],
				} ],
				data: [ { id: 1, actions: [ '/a', '/b' ] } ],
			} );

			const cell = fixture.nativeElement.querySelector( 'td' );
			expect( cell?.innerHTML ).toContain( 'edit' );
			expect( cell?.innerHTML ).not.toContain( 'delete' );
		} );
	} );

	describe( 'download in a tab', () => {
		const dlButton: XiriButton = { text: 'PDF', type: 'button', action: 'download', url: '/bulk/pdf' };

		function dlFixture( button: XiriButton ) {
			createFixture( {
				fields:  [ { id: 'name', name: 'Name' } ],
				data:    [ { id: 1, name: 'A' } ],
				options: { bulkActions: [ button ] },
			} );
			internals( component )._displayeddata = component.dataSource.data;
			component.masterToggle();
		}

		it( 'saves the file for a bulk download without target', () => {
			dlFixture( dlButton );

			component.bulkAction( new MouseEvent( 'click' ), dlButton );

			expect( mockDownloadService.openTab ).not.toHaveBeenCalled();
			expect( mockDownloadService.download ).toHaveBeenCalledWith( expect.anything(), 'download', null );
		} );

		it( 'passes the tab handle for a bulk download with target _blank', () => {
			const button = { ...dlButton, target: '_blank', filename: 'r.pdf' };
			dlFixture( button );
			const tab = {} as Window;
			mockDownloadService.openTab.mockReturnValue( tab );

			component.bulkAction( new MouseEvent( 'click' ), button );

			expect( mockDownloadService.download ).toHaveBeenCalledWith( expect.anything(), 'r.pdf', tab );
		} );

		it( 'closes the opened tab when a bulk download fails', () => {
			const button = { ...dlButton, target: '_blank' };
			dlFixture( button );
			const tab = { close: vi.fn() };
			mockDownloadService.openTab.mockReturnValue( tab as unknown as Window );
			mockDataService.postFileResponse.mockReturnValue( throwError( () => new Error( 'boom' ) ) );

			component.bulkAction( new MouseEvent( 'click' ), button );

			expect( tab.close ).toHaveBeenCalled();
		} );

		it( 'passes the tab handle for downloadSelection with target _blank', () => {
			const button = { ...dlButton, target: '_blank' };
			dlFixture( button );
			const tab = {} as Window;
			mockDownloadService.openTab.mockReturnValue( tab );

			component.downloadSelection( new MouseEvent( 'click' ), button );

			expect( mockDownloadService.download ).toHaveBeenCalledWith( expect.anything(), 'download', tab );
		} );

		it( 'saves the file for downloadSelection without target', () => {
			dlFixture( dlButton );

			component.downloadSelection( new MouseEvent( 'click' ), dlButton );

			expect( mockDownloadService.openTab ).not.toHaveBeenCalled();
			expect( mockDownloadService.download ).toHaveBeenCalledWith( expect.anything(), 'download', null );
		} );
	} );

	describe( 'clicked row', () => {
		it( 'should emit clickedRow event', () => {
			const emitSpy = vi.fn();
			component.clickedRow.subscribe( emitSpy );

			const row = { id: 1, name: 'Alice' };
			component.clicked( row );

			expect( emitSpy ).toHaveBeenCalledWith( row );
		} );
	} );

	describe( 'reload', () => {
		it( 'should not reload while already loading', () => {
			component.loading.set( true );
			component.reload();
			// Should not call loadData again since loading is true
			expect( component.loading() ).toBe( true );
		} );

		it( 'should set loading to true when reloading', () => {
			mockDataService.post.mockReturnValue( of( { data: [], fields: [] } ) );

			createFixture( {
				url: 'test/reload',
				fields: [ { id: 'name', name: 'Name' } ],
			} );

			component.loading.set( false );
			component.reload();
			// After reload completes synchronously, loading should be false again
			expect( mockDataService.post ).toHaveBeenCalled();
		} );
	} );

	describe( 'options merging', () => {
		it( 'should merge provided options with defaults', () => {
			createFixture( {
				fields: [ { id: 'name', name: 'Name' } ],
				data: [],
				options: {
					dense: true,
					itemsPerPage: 25,
					title: 'Test Table',
				},
			} );

			expect( component.options.dense ).toBe( true );
			expect( component.options.itemsPerPage ).toBe( 25 );
			expect( component.options.title ).toBe( 'Test Table' );
			// Defaults should remain
			expect( component.options.sort ).toBe( true );
			expect( component.options.search ).toBe( true );
		} );
	} );

	describe( 'density', () => {
		it( 'setzt density-Klasse am table-Element', () => {
			createFixture( { options: { density: 'compact' } } );
			const table = fixture.nativeElement.querySelector( 'table' );
			expect( table.classList.contains( 'density-compact' ) ).toBe( true );
		} );

		it( 'aktualisiert die density-Klasse reaktiv bei settings-Änderung', () => {
			createFixture( { options: { density: 'regular' } } );
			let table = fixture.nativeElement.querySelector( 'table' );
			expect( table.classList.contains( 'density-regular' ) ).toBe( true );

			host.settings.set( { options: { density: 'relaxed' } } );
			fixture.detectChanges();
			table = fixture.nativeElement.querySelector( 'table' );
			expect( table.classList.contains( 'density-relaxed' ) ).toBe( true );
			expect( table.classList.contains( 'density-regular' ) ).toBe( false );
		} );

		it( 'mappt dense:true auf density compact (Alias)', () => {
			const merged = component.mergeOptions( { dense: true } );
			expect( merged.density ).toBe( 'compact' );
		} );
	} );

	describe( 'normalizeEditValue', () => {
		const date = { id: 'd', name: 'D', cellObject: 'string', inputType: 'date' } as XiriTableField;
		const dt = { id: 't', name: 'T', cellObject: 'string', inputType: 'datetime-local' } as XiriTableField;
		const secs = { id: 's', name: 'S', cellObject: 'number', inputType: 'number' } as XiriTableField;
		const secsAsText = { id: 's', name: 'S', cellObject: 'number', inputType: 'text' } as XiriTableField;

		it( 'maps a cleared input to null', () => {
			expect( normalizeEditValue( date, '' ) ).toBeNull();
			expect( normalizeEditValue( secs, '' ) ).toBeNull();
			expect( normalizeEditValue( dt, null ) ).toBeNull();
		} );

		it( 'pads the seconds datetime-local drops', () => {
			expect( normalizeEditValue( dt, '2024-02-24T15:05' ) ).toBe( '2024-02-24T15:05:00' );
			expect( normalizeEditValue( dt, '2024-02-24T15:05:30' ) ).toBe( '2024-02-24T15:05:30' );
		} );

		it( 'turns numeric columns into numbers regardless of the html input type, garbage into null', () => {
			expect( normalizeEditValue( secs, '3600' ) ).toBe( 3600 );
			expect( normalizeEditValue( secsAsText, '3600' ) ).toBe( 3600 );   // WithInputType("text") on a duration
			expect( normalizeEditValue( secs, 'abc' ) ).toBeNull();
			expect( normalizeEditValue( date, '2024-02-25' ) ).toBe( '2024-02-25' );
		} );

		it( 'maps a whitespace-only input to null, not 0, on a numeric column', () => {
			expect( normalizeEditValue( secs, '   ' ) ).toBeNull();
		} );
	} );

	describe( 'inline editing', () => {
		it( 'should not start edit if column is not editable', () => {
			const column = { id: 'name', name: 'Name', editable: false };
			component.options.editUrl = '/edit';
			const row = { id: 1, name: 'Test' };

			component.startInlineEdit( row, column as XiriTableField );
			expect( component.editingCell() ).toBeNull();
		} );

		it( 'should not start edit if editUrl is missing', () => {
			const column = { id: 'name', name: 'Name', editable: true };
			component.options.editUrl = undefined;
			const row = { id: 1, name: 'Test' };

			component.startInlineEdit( row, column as XiriTableField );
			expect( component.editingCell() ).toBeNull();
		} );

		it( 'should set editingCell when starting inline edit', () => {
			const column = { id: 'name', name: 'Name', editable: true };
			component.options.editUrl = '/edit';
			const row = { id: 1, name: 'Test' };

			component.startInlineEdit( row, column as XiriTableField );
			expect( component.editingCell() ).toEqual( { row, field: 'name' } );
		} );

		it( 'should cancel inline edit and restore original value', () => {
			const column = { id: 'name', name: 'Name', editable: true };
			component.options.editUrl = '/edit';
			const row = { id: 1, name: 'Original' };

			component.startInlineEdit( row, column as XiriTableField );
			row.name = 'Changed';
			component.cancelInlineEdit();

			expect( row.name ).toBe( 'Original' );
			expect( component.editingCell() ).toBeNull();
		} );

		it( 'should return true for isEditing when cell matches', () => {
			const column = { id: 'name', name: 'Name', editable: true };
			component.options.editUrl = '/edit';
			const row = { id: 1, name: 'Test' };

			component.startInlineEdit( row, column as XiriTableField );
			expect( component.isEditing( row, 'name' ) ).toBe( true );
			expect( component.isEditing( row, 'other' ) ).toBe( false );
		} );

		it( 'should return false for isEditing when not editing', () => {
			expect( component.isEditing( {}, 'name' ) ).toBe( false );
		} );

		it( 'should return false for isSaving when not saving', () => {
			expect( component.isSaving( {}, 'name' ) ).toBe( false );
		} );

		it( 'should save inline edit and POST to editUrl', () => {
			const column = { id: 'name', name: 'Name', editable: true };
			component.options.editUrl = '/edit';
			const row = { id: 1, name: 'Original' };

			component.startInlineEdit( row, column as XiriTableField );
			row.name = 'Updated';

			mockDataService.post.mockReturnValue( of( {} ) );
			component.saveInlineEdit( row, column as XiriTableField );

			expect( mockDataService.post ).toHaveBeenCalledWith( '/edit', {
				id: 1,
				field: 'name',
				value: 'Updated',
			} );
		} );

		it( 'should not save if value unchanged', () => {
			const column = { id: 'name', name: 'Name', editable: true };
			component.options.editUrl = '/edit';
			const row = { id: 1, name: 'Same' };

			component.startInlineEdit( row, column as XiriTableField );
			// Don't change the value
			component.saveInlineEdit( row, column as XiriTableField );

			expect( mockDataService.post ).not.toHaveBeenCalledWith( '/edit', expect.anything() );
		} );

		it( 'should reopen the cell with the rejected value on save error', () => {
			const column = { id: 'name', name: 'Name', editable: true };
			component.options.editUrl = '/edit';
			const row = { id: 1, name: 'Original' };
			component.dataSource.data = [ row ];

			component.startInlineEdit( row, column as XiriTableField );
			row.name = 'Changed';

			mockDataService.post.mockReturnValue(
				throwError( () => ( { error: { error: 'Save failed' } } ) )
			);
			component.saveInlineEdit( row, column as XiriTableField );

			expect( row.name ).toBe( 'Changed' );
			expect( component.editingCell() ).toEqual( { row, field: 'name' } );
			expect( component.isSaving( row, 'name' ) ).toBe( false );
			expect( mockSnackbar.error ).toHaveBeenCalledWith( 'Save failed' );

			row.name = 'Fixed';
			mockDataService.post.mockReturnValue( of( {} ) );
			component.saveInlineEdit( row, column as XiriTableField );
			expect( mockDataService.post ).toHaveBeenLastCalledWith( '/edit', { id: 1, field: 'name', value: 'Fixed' } );
		} );

		it( 'should restore the original value on Escape after a rejected save', () => {
			const column = { id: 'name', name: 'Name', editable: true };
			component.options.editUrl = '/edit';
			const row = { id: 1, name: 'Original' };
			component.dataSource.data = [ row ];

			component.startInlineEdit( row, column as XiriTableField );
			row.name = 'Changed';
			mockDataService.post.mockReturnValue( throwError( () => ( { error: { error: 'Save failed' } } ) ) );
			component.saveInlineEdit( row, column as XiriTableField );
			expect( row.name ).toBe( 'Changed' );
			expect( component.editingCell() ).toEqual( { row, field: 'name' } );

			const event = new KeyboardEvent( 'keydown', { key: 'Escape' } );
			component.onInlineEditKeydown( event, row, column as XiriTableField );
			expect( row.name ).toBe( 'Original' );
			expect( component.editingCell() ).toBeNull();
		} );

		it( 'should not reopen when the user pressed Escape while the save was pending', () => {
			const column = { id: 'name', name: 'Name', editable: true } as XiriTableField;
			component.options.editUrl = '/edit';
			const row = { id: 1, name: 'Original' };
			component.dataSource.data = [ row ];

			component.startInlineEdit( row, column );
			row.name = 'Changed';
			const pending = new Subject<unknown>();
			mockDataService.post.mockReturnValue( pending );
			component.saveInlineEdit( row, column );

			component.cancelInlineEdit();
			pending.error( { error: { error: 'Save failed' } } );

			expect( row.name ).toBe( 'Original' );
			expect( component.editingCell() ).toBeNull();
		} );

		it( 'should revert instead of reopening when the user has moved on', () => {
			const colA = { id: 'a', name: 'A', editable: true } as XiriTableField;
			const colB = { id: 'b', name: 'B', editable: true } as XiriTableField;
			component.options.editUrl = '/edit';
			const row = { id: 1, a: 'OrigA', b: 'OrigB' };
			component.dataSource.data = [ row ];

			component.startInlineEdit( row, colA );
			row.a = 'ChangedA';
			const pending = new Subject<unknown>();
			mockDataService.post.mockReturnValue( pending );
			component.saveInlineEdit( row, colA );

			component.startInlineEdit( row, colB, true );
			pending.error( { error: { error: 'Save failed' } } );

			expect( row.a ).toBe( 'OrigA' );
			expect( row.b ).toBe( 'OrigB' );
			expect( component.editingCell() ).toEqual( { row, field: 'b' } );
		} );

		it( 'should not reopen when the user cancelled another edit in the meantime', () => {
			const colA = { id: 'a', name: 'A', editable: true } as XiriTableField;
			const colB = { id: 'b', name: 'B', editable: true } as XiriTableField;
			component.options.editUrl = '/edit';
			const row = { id: 1, a: 'OrigA', b: 'OrigB' };
			component.dataSource.data = [ row ];

			component.startInlineEdit( row, colA );
			row.a = 'ChangedA';
			const pending = new Subject<unknown>();
			mockDataService.post.mockReturnValue( pending );
			component.saveInlineEdit( row, colA );

			component.startInlineEdit( row, colB, true );
			component.cancelInlineEdit();
			pending.error( { error: { error: 'Save failed' } } );

			expect( row.a ).toBe( 'OrigA' );
			expect( component.editingCell() ).toBeNull();
		} );

		it( 'should stay on the rejected cell on Tab when the save fails synchronously', () => {
			const colA = { id: 'a', name: 'A', editable: true } as XiriTableField;
			const colB = { id: 'b', name: 'B', editable: true } as XiriTableField;
			component.displayedColumns = [ colA, colB ];
			component.options.editUrl = '/edit';
			const row = { id: 1, a: 'OrigA', b: 'OrigB' };
			component.dataSource.data = [ row ];

			component.startInlineEdit( row, colA );
			row.a = 'ChangedA';
			mockDataService.post.mockReturnValue( throwError( () => ( { error: { error: 'Save failed' } } ) ) );
			const event = new KeyboardEvent( 'keydown', { key: 'Tab' } );
			Object.defineProperty( event, 'target', { value: document.createElement( 'input' ) } );
			component.onInlineEditKeydown( event, row, colA );

			expect( component.editingCell() ).toEqual( { row, field: 'a' } );
			expect( row.a ).toBe( 'ChangedA' );
		} );

		it( 'should keep search-only chip options after a rejected save', () => {
			vi.useFakeTimers();
			try {
				const column = {
					id: 'tags', name: 'Tags', editable: true, format: 'chips',
					editableOptions: [], editableSearchUrl: '/search',
				} as XiriTableField;
				component.options.editUrl = '/edit';
				const row = { id: 1, tags: [] as { label: string; color?: string }[] };
				component.dataSource.data = [ row ];

				component.startInlineEdit( row, column );
				mockDataService.post.mockReturnValue( of( [ { value: '42', label: 'Berlin', color: 'primary' } ] ) );
				component.inlineSearchControl.setValue( 'Ber' );
				vi.advanceTimersByTime( 200 );
				component.onChipsSelectionChange( row, column, [ '42' ] );
				expect( row.tags ).toEqual( [ { label: 'Berlin', color: 'primary' } ] );

				mockDataService.post.mockReturnValue( throwError( () => ( { error: { error: 'Save failed' } } ) ) );
				component.saveInlineEdit( row, column );

				expect( component.editingChipsValues() ).toEqual( [ '42' ] );
				expect( component.getEditableOptions( column ) ).toContainEqual( { value: '42', label: 'Berlin', color: 'primary' } );
				component.onChipsSelectionChange( row, column, [ '42' ] );
				expect( row.tags ).toEqual( [ { label: 'Berlin', color: 'primary' } ] );
			} finally {
				vi.useRealTimers();
			}
		} );

		it( 'should not reopen when the row was replaced by a reload', () => {
			const column = { id: 'name', name: 'Name', editable: true } as XiriTableField;
			component.options.editUrl = '/edit';
			const row = { id: 1, name: 'Original' };
			component.dataSource.data = [ row ];

			component.startInlineEdit( row, column );
			row.name = 'Changed';
			const pending = new Subject<unknown>();
			mockDataService.post.mockReturnValue( pending );
			component.saveInlineEdit( row, column );

			component.dataSource.data = [ { ...row } ];
			pending.error( { error: { error: 'Save failed' } } );

			expect( row.name ).toBe( 'Original' );
			expect( component.editingCell() ).toBeNull();
		} );

		it( 'should load editable options from URL', () => {
			const column = {
				id: 'status',
				name: 'Status',
				editable: true,
				editableOptionsUrl: '/options/status',
			};
			component.options.editUrl = '/edit';
			const row = { id: 1, status: 'active' };
			const options = [ { value: 'a', label: 'Active' }, { value: 'i', label: 'Inactive' } ];

			mockDataService.get.mockReturnValue( of( options ) );
			component.startInlineEdit( row, column as XiriTableField );

			// Synchronous observable completes immediately, so loading is already false
			expect( component.editableOptionsLoading() ).toBe( false );
			expect( mockDataService.get ).toHaveBeenCalled();
			expect( component.loadedEditableOptions() ).toEqual( options );
		} );

		it( 'should handle editable options load error', () => {
			const column = {
				id: 'status',
				name: 'Status',
				editable: true,
				editableOptionsUrl: '/options/status',
			};
			component.options.editUrl = '/edit';
			const row = { id: 1, status: 'active' };

			mockDataService.get.mockReturnValue(
				throwError( () => ( { error: 'fail' } ) )
			);
			component.startInlineEdit( row, column as XiriTableField );

			expect( component.editingCell() ).toBeNull();
			expect( mockSnackbar.error ).toHaveBeenCalledWith( 'Optionen konnten nicht geladen werden' );
		} );

		it.each( [
			[ 'Kein Zugriff.', 'Kein Zugriff.' ],
			[ 42, 'Optionen konnten nicht geladen werden' ],
		] )( 'should show the server message %j on editable options load error', ( message, expected ) => {
			const column = { id: 'status', name: 'Status', editable: true, editableOptionsUrl: '/options/status' };
			component.options.editUrl = '/edit';

			mockDataService.get.mockReturnValue( throwError( () => ( { status: 403, error: { error: message } } ) ) );
			component.startInlineEdit( { id: 1, status: 'active' }, column as XiriTableField );

			expect( mockSnackbar.error ).toHaveBeenCalledWith( expected );
		} );

		it( 'should handle onInlineEditKeydown Enter', () => {
			const column = { id: 'name', name: 'Name', editable: true };
			component.options.editUrl = '/edit';
			const row = { id: 1, name: 'Orig' };
			component.startInlineEdit( row, column as XiriTableField );
			row.name = 'New';

			mockDataService.post.mockReturnValue( of( {} ) );
			const event = new KeyboardEvent( 'keydown', { key: 'Enter' } );
			vi.spyOn( event, 'preventDefault' );
			component.onInlineEditKeydown( event, row, column as XiriTableField );

			expect( event.preventDefault ).toHaveBeenCalled();
		} );

		it( 'should handle onInlineEditKeydown Escape', () => {
			const column = { id: 'name', name: 'Name', editable: true };
			component.options.editUrl = '/edit';
			const row = { id: 1, name: 'Orig' };
			component.startInlineEdit( row, column as XiriTableField );

			const event = new KeyboardEvent( 'keydown', { key: 'Escape' } );
			vi.spyOn( event, 'preventDefault' );
			component.onInlineEditKeydown( event, row, column as XiriTableField );

			expect( event.preventDefault ).toHaveBeenCalled();
			expect( component.editingCell() ).toBeNull();
		} );

		it( 'should edit a draft of v, leave the cell untouched and post v', () => {
			const column = { id: 'd', name: 'D', editable: true, cellObject: 'string', inputType: 'date' } as XiriTableField;
			component.options.editUrl = '/edit';
			const row: XiriTableRow = { id: 1, d: { d: '24.02.2024', v: '2024-02-24' } };
			component.dataSource.data = [ row ];

			component.startInlineEdit( row, column );
			expect( component.editValue( row, column ) ).toBe( '2024-02-24' );
			component.setEditValue( row, column, '2024-02-25' );
			expect( component.editValue( row, column ) ).toBe( '2024-02-25' );
			expect( row.d ).toEqual( { d: '24.02.2024', v: '2024-02-24' } );   // draft only

			mockDataService.post.mockReturnValue( of( { done: true, updates: { d: { d: '25.02.2024', v: '2024-02-25' } } } ) );
			component.saveInlineEdit( row, column );

			expect( mockDataService.post ).toHaveBeenCalledWith( '/edit', { id: 1, field: 'd', value: '2024-02-25' } );
			expect( row.d ).toEqual( { d: '25.02.2024', v: '2024-02-25' } );
			expect( mockResponseHandler.handle ).not.toHaveBeenCalledWith( expect.objectContaining( { refresh: 'table' } ), expect.anything() );
		} );

		it( 'should show the draft as d and reload a url table when the server patches nothing', () => {
			createFixture( { url: '/rows', fields: [ { id: 'd', name: 'D', editable: true, cellObject: 'string', inputType: 'date' } ] } );
			const column = component.displayedColumns[ 0 ];
			component.options.editUrl = '/edit';
			const row: XiriTableRow = { id: 1, d: { d: '24.02.2024', v: '2024-02-24' } };
			component.dataSource.data = [ row ];

			component.startInlineEdit( row, column );
			component.setEditValue( row, column, '2024-02-25' );
			mockDataService.post.mockReturnValue( of( { done: true } ) );
			component.saveInlineEdit( row, column );

			expect( row.d ).toEqual( { d: '2024-02-25', v: '2024-02-25' } );
			expect( mockResponseHandler.handle ).toHaveBeenLastCalledWith(
				expect.objectContaining( { done: true, refresh: 'table' } ), expect.anything() );
		} );

		it( 'should not reload a static-data table, and not when the response already acts', () => {
			const column = { id: 'd', name: 'D', editable: true, cellObject: 'string', inputType: 'date' } as XiriTableField;
			component.options.editUrl = '/edit';
			const row: XiriTableRow = { id: 1, d: { d: '24.02.2024', v: '2024-02-24' } };
			component.dataSource.data = [ row ];   // fixture has settings.data, no url

			component.startInlineEdit( row, column );
			component.setEditValue( row, column, '2024-02-25' );
			mockDataService.post.mockReturnValue( of( { done: true } ) );
			component.saveInlineEdit( row, column );
			expect( row.d ).toEqual( { d: '2024-02-25', v: '2024-02-25' } );
			expect( mockResponseHandler.handle ).not.toHaveBeenCalledWith( expect.objectContaining( { refresh: 'table' } ), expect.anything() );

			mockResponseHandler.handle.mockClear();
			component.startInlineEdit( row, column );
			component.setEditValue( row, column, '2024-02-26' );
			mockDataService.post.mockReturnValue( of( { done: true, goto: '/x' } ) );
			component.saveInlineEdit( row, column );
			expect( mockResponseHandler.handle ).toHaveBeenCalledTimes( 1 );
			expect( mockResponseHandler.handle ).toHaveBeenCalledWith( expect.objectContaining( { goto: '/x' } ), expect.anything() );
		} );

		it( 'should treat a seconds-stripped datetime-local value as unchanged', () => {
			const column = { id: 't', name: 'T', editable: true, cellObject: 'string', inputType: 'datetime-local' } as XiriTableField;
			component.options.editUrl = '/edit';
			const row: XiriTableRow = { id: 1, t: { d: '24.02.2024 15:05', v: '2024-02-24T15:05:00' } };

			component.startInlineEdit( row, column );
			component.setEditValue( row, column, '2024-02-24T15:05' );   // what the browser emits
			component.saveInlineEdit( row, column );
			expect( mockDataService.post ).not.toHaveBeenCalled();
		} );

		it( 'should post null when the input was cleared, and drop the draft on cancel', () => {
			const column = { id: 'd', name: 'D', editable: true, cellObject: 'string', inputType: 'date' } as XiriTableField;
			component.options.editUrl = '/edit';
			const row: XiriTableRow = { id: 1, d: { d: '24.02.2024', v: '2024-02-24' } };
			component.dataSource.data = [ row ];

			component.startInlineEdit( row, column );
			component.setEditValue( row, column, '' );
			mockDataService.post.mockReturnValue( of( { done: true, updates: { d: { d: '', v: null } } } ) );
			component.saveInlineEdit( row, column );
			expect( mockDataService.post ).toHaveBeenCalledWith( '/edit', { id: 1, field: 'd', value: null } );

			component.startInlineEdit( row, column );
			component.setEditValue( row, column, '2024-03-01' );
			component.cancelInlineEdit();
			expect( row.d ).toEqual( { d: '', v: null } );
			expect( component.editValue( row, column ) ).toBeNull();
		} );

		it( 'should keep editing a plain cell through editValue/setEditValue', () => {
			const column = { id: 'name', name: 'Name', editable: true } as XiriTableField;
			const row: XiriTableRow = { id: 1, name: 'Original' };
			component.setEditValue( row, column, 'Changed' );
			expect( row.name ).toBe( 'Changed' );
			expect( component.editValue( row, column ) ).toBe( 'Changed' );
		} );

		it( 'should compare unchanged against the start value, not a cell the server updated meanwhile', () => {
			// A saved → Tab opens B → A's response patches B → B left untouched: B must not post its stale start value.
			const colA = { id: 'a', name: 'A', editable: true, cellObject: 'string', inputType: 'date' } as XiriTableField;
			const colB = { id: 'b', name: 'B', editable: true, cellObject: 'string', inputType: 'date' } as XiriTableField;
			component.displayedColumns = [ colA, colB ];
			component.options.editUrl = '/edit';
			const row: XiriTableRow = { id: 1, a: { d: '01.01.2024', v: '2024-01-01' }, b: { d: '24.02.2024', v: '2024-02-24' } };
			component.dataSource.data = [ row ];

			component.startInlineEdit( row, colA );
			component.setEditValue( row, colA, '2024-01-02' );
			const pending = new Subject<unknown>();
			mockDataService.post.mockReturnValue( pending );
			// Real Tab: saves A (pending) and opens B with skipSavingCheck — a plain startInlineEdit would be blocked by the saving guard.
			const tab = { key: 'Tab', shiftKey: false, preventDefault: () => { /* noop */ },
				target: document.createElement( 'input' ) } as unknown as KeyboardEvent;
			component.onInlineEditKeydown( tab, row, colA );
			expect( component.editingCell() ).toEqual( { row, field: 'b' } );
			pending.next( { done: true, updates: { a: { d: '02.01.2024', v: '2024-01-02' }, b: { d: '25.02.2024', v: '2024-02-25' } } } );
			pending.complete();
			expect( row.b ).toEqual( { d: '25.02.2024', v: '2024-02-25' } );

			mockDataService.post.mockClear();
			component.saveInlineEdit( row, colB );                        // B left untouched
			expect( mockDataService.post ).not.toHaveBeenCalled();
			expect( row.b ).toEqual( { d: '25.02.2024', v: '2024-02-25' } );
		} );

		it( 'should not mistake another save\'s patch for its own when two saves overlap', () => {
			// A saved → Tab to B → B changed and saved → A's response patches B → B's response is {done:true}:
			// B must still fall back to its draft and reload, not keep A's intermediate value.
			createFixture( { url: '/rows', fields: [
				{ id: 'a', name: 'A', editable: true, cellObject: 'string', inputType: 'date' },
				{ id: 'b', name: 'B', editable: true, cellObject: 'string', inputType: 'date' },
			] } );
			const [ colA, colB ] = component.displayedColumns;
			component.options.editUrl = '/edit';
			const row: XiriTableRow = { id: 1, a: { d: '01.01.2024', v: '2024-01-01' }, b: { d: '24.02.2024', v: '2024-02-24' } };
			component.dataSource.data = [ row ];

			const pendingA = new Subject<unknown>();
			const pendingB = new Subject<unknown>();
			component.startInlineEdit( row, colA );
			component.setEditValue( row, colA, '2024-01-02' );
			mockDataService.post.mockReturnValueOnce( pendingA );
			const tab = { key: 'Tab', shiftKey: false, preventDefault: () => { /* noop */ },
				target: document.createElement( 'input' ) } as unknown as KeyboardEvent;
			component.onInlineEditKeydown( tab, row, colA );
			component.setEditValue( row, colB, '2024-02-26' );
			mockDataService.post.mockReturnValueOnce( pendingB );
			component.saveInlineEdit( row, colB );

			pendingA.next( { done: true, updates: { a: { d: '02.01.2024', v: '2024-01-02' }, b: { d: '25.02.2024', v: '2024-02-25' } } } );
			pendingA.complete();
			mockResponseHandler.handle.mockClear();
			pendingB.next( { done: true } );
			pendingB.complete();

			expect( row.b ).toEqual( { d: '2024-02-26', v: '2024-02-26' } );          // B's own draft, not A's patch
			expect( mockResponseHandler.handle ).toHaveBeenLastCalledWith( expect.objectContaining( { refresh: 'table' } ), expect.anything() );
		} );

		it( 'should not reload when the single-cell update targets another row', () => {
			createFixture( { url: '/rows', fields: [ { id: 'd', name: 'D', editable: true, cellObject: 'string', inputType: 'date' } ] } );
			const column = component.displayedColumns[ 0 ];
			component.options.editUrl = '/edit';
			const row1: XiriTableRow = { id: 1, d: { d: '24.02.2024', v: '2024-02-24' } };
			const row2: XiriTableRow = { id: 2, d: { d: '01.01.2024', v: '2024-01-01' } };
			component.dataSource.data = [ row1, row2 ];
			mockResponseHandler.handle.mockImplementation( ( result: unknown, cb: ResponseCallbacks ) => {
				const r = result as { table?: string; id?: unknown; field?: string; content?: unknown; refresh?: string };
				if ( r.table === 'update' ) cb.onTableUpdate?.( r.id, r.field as string, r.content );
				if ( r.refresh === 'table' ) cb.onTableRefresh?.();
			} );

			component.startInlineEdit( row1, column );
			component.setEditValue( row1, column, '2024-02-25' );
			mockDataService.post.mockReturnValue( of( { done: true, table: 'update', id: 2, field: 'd',
				content: { d: '02.01.2024', v: '2024-01-02' } } ) );
			component.saveInlineEdit( row1, column );

			expect( row2.d ).toEqual( { d: '02.01.2024', v: '2024-01-02' } );
			expect( row1.d ).toEqual( { d: '2024-02-25', v: '2024-02-25' } );          // text fallback, not the stale display
			expect( mockResponseHandler.handle ).toHaveBeenLastCalledWith( expect.objectContaining( { refresh: 'table' } ), expect.anything() );
		} );

		it( 'should keep the numeric type of v when the column uses a text input, and match string options', () => {
			const column = { id: 's', name: 'S', editable: true, cellObject: 'number', inputType: 'text',
				editableOptions: [ { value: '3600', label: '1 h' }, { value: '7200', label: '2 h' } ] } as XiriTableField;
			component.options.editUrl = '/edit';
			const row: XiriTableRow = { id: 1, s: { d: '01:00', v: 3600 } };
			component.dataSource.data = [ row ];

			component.startInlineEdit( row, column );
			expect( component.compareEditValue( component.editValue( row, column ), '3600' ) ).toBe( true );
			component.setEditValue( row, column, '7200' );                 // what mat-select emits: the option string
			mockDataService.post.mockReturnValue( of( { done: true } ) );
			component.saveInlineEdit( row, column );
			expect( mockDataService.post ).toHaveBeenCalledWith( '/edit', { id: 1, field: 's', value: 7200 } );
			expect( row.s ).toEqual( { d: '7200', v: 7200 } );
		} );

		it( 'should keep the server display and set v from the draft when updates patches the edited cell with a bare value', () => {
			const warn = vi.spyOn( console, 'warn' ).mockImplementation( () => { /* intentionally empty */ } );
			mockDataService.post.mockReturnValue( of( { data: [] } ) );
			createFixture( { url: '/rows', fields: [ { id: 'd', name: 'D', editable: true, cellObject: 'string', inputType: 'date' } ] } );
			const column = component.displayedColumns[ 0 ];
			component.options.editUrl = '/edit';
			const row: XiriTableRow = { id: 1, d: { d: '24.02.2024', v: '2024-02-24' } };
			component.dataSource.data = [ row ];

			component.startInlineEdit( row, column );
			component.setEditValue( row, column, '2024-02-25' );
			mockDataService.post.mockReturnValue( of( { done: true, updates: { d: '25.02.2024' } } ) );
			component.saveInlineEdit( row, column );

			expect( row.d ).toEqual( { d: '25.02.2024', v: '2024-02-25' } );
			expect( warn ).toHaveBeenCalledTimes( 1 );
			expect( mockResponseHandler.handle ).not.toHaveBeenCalledWith( expect.objectContaining( { refresh: 'table' } ), expect.anything() );
			warn.mockRestore();
		} );

		it( 'should keep the server display and set v from the draft when a table:update alias delivers a bare value', () => {
			createFixture( { url: '/rows', fields: [ { id: 'd', name: 'D', editable: true, cellObject: 'string', inputType: 'date' } ] } );
			const column = component.displayedColumns[ 0 ];
			component.options.editUrl = '/edit';
			const row: XiriTableRow = { id: 1, d: { d: '24.02.2024', v: '2024-02-24' } };
			component.dataSource.data = [ row ];
			mockResponseHandler.handle.mockImplementation( ( result: unknown, cb: ResponseCallbacks ) => {
				const r = result as { table?: string; id?: unknown; field?: string; content?: unknown };
				if ( r.table === 'update' ) cb.onTableUpdate?.( r.id, r.field as string, r.content );
			} );

			component.startInlineEdit( row, column );
			component.setEditValue( row, column, '2024-02-25' );
			mockDataService.post.mockReturnValue( of( { done: true, table: 'update', id: 1, field: 'd', content: '25.02.2024' } ) );
			component.saveInlineEdit( row, column );

			expect( row.d ).toEqual( { d: '25.02.2024', v: '2024-02-25' } );
			expect( mockResponseHandler.handle ).toHaveBeenCalledTimes( 1 );
		} );

		it( 'should not reload when a table:update alias patched the edited cell', () => {
			createFixture( { url: '/rows', fields: [ { id: 'd', name: 'D', editable: true, cellObject: 'string', inputType: 'date' } ] } );
			const column = component.displayedColumns[ 0 ];
			component.options.editUrl = '/edit';
			const row: XiriTableRow = { id: 1, d: { d: '24.02.2024', v: '2024-02-24' } };
			component.dataSource.data = [ row ];
			mockResponseHandler.handle.mockImplementation( ( result: unknown, cb: ResponseCallbacks ) => {
				const r = result as { update?: string; id?: unknown; field?: string; content?: unknown };
				if ( r.update === 'table' ) cb.onTableUpdate?.( r.id, r.field as string, r.content );
			} );

			component.startInlineEdit( row, column );
			component.setEditValue( row, column, '2024-02-25' );
			mockDataService.post.mockReturnValue( of( { done: true, update: 'table', id: 1, field: 'd',
				content: { d: '25.02.2024', v: '2024-02-25' } } ) );
			component.saveInlineEdit( row, column );

			expect( row.d ).toEqual( { d: '25.02.2024', v: '2024-02-25' } );
			expect( mockResponseHandler.handle ).toHaveBeenCalledTimes( 1 );
		} );

		it( 'should reopen a cellObject cell with the rejected draft on error and drop it on Escape', () => {
			const column = { id: 'd', name: 'D', editable: true, cellObject: 'string', inputType: 'date' } as XiriTableField;
			component.displayedColumns = [ column ];
			component.options.editUrl = '/edit';
			const row: XiriTableRow = { id: 1, d: { d: '24.02.2024', v: '2024-02-24' } };
			component.dataSource.data = [ row ];

			component.startInlineEdit( row, column );
			component.setEditValue( row, column, '2024-02-30' );
			mockDataService.post.mockReturnValue( throwError( () => ( { error: { error: 'Kein gültiges Datum' } } ) ) );
			component.saveInlineEdit( row, column );

			expect( component.editingCell() ).toEqual( { row, field: 'd' } );
			expect( component.editValue( row, column ) ).toBe( '2024-02-30' );       // rejected draft stays visible
			expect( row.d ).toEqual( { d: '24.02.2024', v: '2024-02-24' } );          // cell untouched

			// Retry with a corrected draft succeeds …
			component.setEditValue( row, column, '2024-02-29' );
			mockDataService.post.mockReturnValue( of( { done: true, updates: { d: { d: '29.02.2024', v: '2024-02-29' } } } ) );
			component.saveInlineEdit( row, column );
			expect( mockDataService.post ).toHaveBeenLastCalledWith( '/edit', { id: 1, field: 'd', value: '2024-02-29' } );
			expect( row.d ).toEqual( { d: '29.02.2024', v: '2024-02-29' } );

			// … and Escape after a second rejection drops the draft without touching the cell.
			component.startInlineEdit( row, column );
			component.setEditValue( row, column, '2024-02-31' );
			mockDataService.post.mockReturnValue( throwError( () => ( { error: { error: 'Kein gültiges Datum' } } ) ) );
			component.saveInlineEdit( row, column );
			component.onInlineEditKeydown( new KeyboardEvent( 'keydown', { key: 'Escape' } ), row, column );
			expect( component.editingCell() ).toBeNull();
			expect( component.editValue( row, column ) ).toBe( '2024-02-29' );
			expect( row.d ).toEqual( { d: '29.02.2024', v: '2024-02-29' } );
		} );

		it( 'should type an empty numeric cell by the column kind, not by v or inputType', () => {
			const column = { id: 's', name: 'S', editable: true, cellObject: 'number', inputType: 'text' } as XiriTableField;
			component.options.editUrl = '/edit';
			const row: XiriTableRow = { id: 1, s: { d: '', v: null } };
			component.dataSource.data = [ row ];

			component.startInlineEdit( row, column );
			component.setEditValue( row, column, '7200' );
			mockDataService.post.mockReturnValue( of( { done: true } ) );
			component.saveInlineEdit( row, column );
			expect( mockDataService.post ).toHaveBeenCalledWith( '/edit', { id: 1, field: 's', value: 7200 } );
			expect( row.s ).toEqual( { d: '7200', v: 7200 } );
		} );

		it( 'should warn when an updates entry for a cellObject column is not a cell object', () => {
			const warn = vi.spyOn( console, 'warn' ).mockImplementation( () => { /* intentionally empty */ } );
			const column = { id: 'd', name: 'D', editable: true, cellObject: 'string', inputType: 'date' } as XiriTableField;
			const other = { id: 'lastModified', name: 'LM', cellObject: 'string' } as XiriTableField;
			component.displayedColumns = [ column, other ];
			component.options.editUrl = '/edit';
			const row: XiriTableRow = { id: 1, d: { d: '24.02.2024', v: '2024-02-24' }, lastModified: { d: '01.01.2024', v: '2024-01-01' } };
			component.dataSource.data = [ row ];

			component.startInlineEdit( row, column );
			component.setEditValue( row, column, '2024-02-25' );
			mockDataService.post.mockReturnValue( of( { done: true,
				updates: { d: { d: '25.02.2024', v: '2024-02-25' }, lastModified: '25.02.2024' } } ) );
			component.saveInlineEdit( row, column );

			expect( row.lastModified ).toEqual( { d: '25.02.2024', v: null } );
			expect( warn ).toHaveBeenCalledTimes( 1 );
			warn.mockRestore();
		} );

		it( 'should keep a patch applied by another cell\'s save on Escape, not the stale original', () => {
			// A edited → Tab (pending save) → B opened → A's response patches B via updates → Escape in
			// B must keep B's patched cell object, not revert to the value B had when it started editing.
			const colA = { id: 'a', name: 'A', editable: true, cellObject: 'string', inputType: 'date' } as XiriTableField;
			const colB = { id: 'b', name: 'B', editable: true, cellObject: 'string', inputType: 'date' } as XiriTableField;
			component.displayedColumns = [ colA, colB ];
			component.options.editUrl = '/edit';
			const row: XiriTableRow = { id: 1, a: { d: '01.01.2024', v: '2024-01-01' }, b: { d: '24.02.2024', v: '2024-02-24' } };
			component.dataSource.data = [ row ];

			component.startInlineEdit( row, colA );
			component.setEditValue( row, colA, '2024-01-02' );
			const pending = new Subject<unknown>();
			mockDataService.post.mockReturnValue( pending );
			const tab = { key: 'Tab', shiftKey: false, preventDefault: () => { /* noop */ },
				target: document.createElement( 'input' ) } as unknown as KeyboardEvent;
			component.onInlineEditKeydown( tab, row, colA );
			expect( component.editingCell() ).toEqual( { row, field: 'b' } );

			pending.next( { done: true, updates: { a: { d: '02.01.2024', v: '2024-01-02' }, b: { d: '25.02.2024', v: '2024-02-25' } } } );
			pending.complete();
			expect( row.b ).toEqual( { d: '25.02.2024', v: '2024-02-25' } );

			mockDataService.post.mockClear();
			component.onInlineEditKeydown( new KeyboardEvent( 'keydown', { key: 'Escape' } ), row, colB );
			expect( mockDataService.post ).not.toHaveBeenCalled();
			expect( row.b ).toEqual( { d: '25.02.2024', v: '2024-02-25' } );
			expect( component.editingCell() ).toBeNull();
		} );

		it( 'should keep the raw draft while typing a numeric cellObject cell, normalising only on save', () => {
			const column = { id: 's', name: 'S', editable: true, cellObject: 'number', inputType: 'text' } as XiriTableField;
			component.options.editUrl = '/edit';
			const row: XiriTableRow = { id: 1, s: { d: '01:00', v: 3600 } };
			component.dataSource.data = [ row ];

			component.startInlineEdit( row, column );
			component.setEditValue( row, column, '-' );
			expect( component.editValue( row, column ) ).toBe( '-' );

			mockDataService.post.mockReturnValue( of( { done: true } ) );
			component.saveInlineEdit( row, column );
			expect( mockDataService.post ).toHaveBeenCalledWith( '/edit', { id: 1, field: 's', value: null } );
		} );
	} );

	describe( 'getEditableOptions', () => {
		it( 'should return column editableOptions if available', () => {
			const opts = [ { value: 'a', label: 'A' } ];
			const column = { id: 'x', name: 'X', editableOptions: opts } as XiriTableField;
			expect( component.getEditableOptions( column ) ).toBe( opts );
		} );

		it( 'should fall back to loadedEditableOptions signal', () => {
			const loaded = [ { value: 'b', label: 'B' } ];
			component.loadedEditableOptions.set( loaded );
			const column = { id: 'x', name: 'X' } as XiriTableField;
			expect( component.getEditableOptions( column ) ).toEqual( loaded );
		} );
	} );

	describe( 'chips editing', () => {
		it( 'should update chips values on selection change', () => {
			const opts = [ { value: 'v1', label: 'L1', color: 'red' } ];
			const column = { id: 'tags', name: 'Tags', editable: true, editableOptions: opts } as XiriTableField;
			const row = { id: 1, tags: [] };

			component.onChipsSelectionChange( row, column, [ 'v1' ] );

			expect( component.editingChipsValues() ).toEqual( [ 'v1' ] );
			expect( row.tags ).toEqual( [ { label: 'L1', color: 'red' } ] );
		} );
	} );

	describe( 'callReturn behavior', () => {
		it( 'should delegate to responseHandler.handle', () => {
			const result = { page: 'refresh' };
			internals( component ).callReturn( result );
			expect( mockResponseHandler.handle ).toHaveBeenCalledWith( result, expect.objectContaining( {
				onTableRefresh: expect.any( Function ),
				onTableUpdate: expect.any( Function ),
			} ) );
		} );

		it( 'should not fail on null result', () => {
			expect( () => internals( component ).callReturn( null ) ).not.toThrow();
		} );

		it( 'reicht onPanelRefresh an den injizierten Panel-Host durch', () => {
			const panelHost = { reloadPanel: vi.fn() };
			fixture?.destroy();
			TestBed.resetTestingModule();
			TestBed.configureTestingModule( {
				imports: [ TestHostComponent ],
				providers: [
					provideRouter( [] ),
					{ provide: XiriDataService, useValue: mockDataService },
					{ provide: XiriDownloadService, useValue: mockDownloadService },
					{ provide: XiriSnackbarService, useValue: mockSnackbar },
					{ provide: MatDialog, useValue: mockDialog },
					{ provide: XiriSessionStorageService, useValue: mockSessionStorage },
					{ provide: XiriResponseHandlerService, useValue: mockResponseHandler },
					{ provide: XIRI_PANEL_HOST, useValue: panelHost },
				],
			} );
			fixture = TestBed.createComponent( TestHostComponent );
			host = fixture.componentInstance;
			fixture.detectChanges();
			component = host.table();

			internals( component ).callReturn( { done: true, refresh: 'panel' } );

			const callbacks = mockResponseHandler.handle.mock.calls[ 0 ][ 1 ] as { onPanelRefresh?: () => void };
			expect( callbacks.onPanelRefresh ).toEqual( expect.any( Function ) );
			callbacks.onPanelRefresh!();
			expect( panelHost.reloadPanel ).toHaveBeenCalledTimes( 1 );
		} );

		it( 'gibt refresh:panel ohne umschließende Card als refresh:page an den Handler weiter statt zu warnen', () => {
			const warn = vi.spyOn( console, 'warn' ).mockImplementation( () => undefined );
			internals( component ).callReturn( { done: true, refresh: 'panel' } );
			const callbacks = mockResponseHandler.handle.mock.calls[ 0 ][ 1 ] as { onPanelRefresh?: () => void };
			callbacks.onPanelRefresh!();
			expect( mockResponseHandler.handle ).toHaveBeenCalledTimes( 2 );
			expect( mockResponseHandler.handle.mock.calls[ 1 ][ 0 ] ).toEqual( { refresh: 'page' } );
			expect( warn ).not.toHaveBeenCalled();
			warn.mockRestore();
		} );

		// Integrationsebene: echter XiriResponseHandlerService, echter Router. Der Header-Button antwortet
		// refresh:'panel'; xiri-button behandelt es, die Tabelle darf es nicht noch einmal auslösen.
		describe( 'refresh:panel aus einem Header-Button (echter Handler)', () => {
			let navigate: ReturnType<typeof vi.spyOn>;

			function createWithRealHandler( panelHost?: { reloadPanel: ReturnType<typeof vi.fn> } ) {
				fixture?.destroy();
				TestBed.resetTestingModule();
				TestBed.configureTestingModule( {
					imports: [ TestHostComponent ],
					providers: [
						provideRouter( [] ),
						{ provide: XiriDataService, useValue: mockDataService },
						{ provide: XiriDownloadService, useValue: mockDownloadService },
						{ provide: XiriSnackbarService, useValue: mockSnackbar },
						{ provide: MatDialog, useValue: mockDialog },
						{ provide: XiriSessionStorageService, useValue: mockSessionStorage },
						...( panelHost ? [ { provide: XIRI_PANEL_HOST, useValue: panelHost } ] : [] ),
					],
				} );
				navigate = vi.spyOn( TestBed.inject( Router ), 'navigateByUrl' ).mockResolvedValue( true );
				mockDataService.post.mockReturnValue( of( { done: true, refresh: 'panel' } ) );
				fixture = TestBed.createComponent( TestHostComponent );
				host = fixture.componentInstance;
				host.settings.set( {
					fields:  [ { id: 'name', name: 'Name' } ],
					data:    [ { id: 1, name: 'A' } ],
					options: { buttons: { class: '', buttons: [ { text: 'Speichern', type: 'raised', action: 'api', url: '/save' } ] } },
				} );
				fixture.detectChanges();
				component = host.table();
				fixture.nativeElement.querySelector( 'xiri-buttonline xiri-buttonstyle' )?.click();
			}

			it( 'lädt mit Panel-Host genau einmal das Panel und navigiert nicht', () => {
				const panelHost = { reloadPanel: vi.fn() };
				createWithRealHandler( panelHost );
				expect( panelHost.reloadPanel ).toHaveBeenCalledTimes( 1 );
				expect( navigate ).not.toHaveBeenCalled();
			} );

			it( 'lädt ohne Panel-Host genau einmal die Seite neu', () => {
				createWithRealHandler();
				expect( navigate ).toHaveBeenCalledTimes( 1 );
			} );
		} );

		// Integrationsebene: echter Handler, echter Router, echter xiri-button im Tabellenkopf.
		// Jede Antwort wird genau einmal ausgewertet; refresh:'table' lädt die Tabelle, bei statischer Tabelle die Seite.
		describe( 'Antworten von Kopf-Button und Zeilen-Aktion (echter Handler)', () => {
			let navigate: ReturnType<typeof vi.spyOn>;
			let reload: ReturnType<typeof vi.spyOn>;

			const rows = [ { id: 1, name: 'A' } ];
			let tableRows: XiriTableRow[] = rows;

			beforeEach( () => {
				tableRows = rows;
			} );

			// source: { url } = Ajax-Tabelle (Default, lädt über mockDataService.post), { data } = statische Tabelle.
			function createTable( response: Record<string, unknown>, source: Partial<XiriTableSettings> = { url: '/rows' },
			                      action: 'api' | 'dialog' = 'api', panelHost?: { reloadPanel: ReturnType<typeof vi.fn> } ) {
				fixture?.destroy();
				TestBed.resetTestingModule();
				TestBed.configureTestingModule( {
					imports: [ TestHostComponent ],
					providers: [
						provideRouter( [] ),
						{ provide: XiriDataService, useValue: mockDataService },
						{ provide: XiriDownloadService, useValue: mockDownloadService },
						{ provide: XiriSnackbarService, useValue: mockSnackbar },
						{ provide: MatDialog, useValue: mockDialog },
						{ provide: XiriSessionStorageService, useValue: mockSessionStorage },
						...( panelHost ? [ { provide: XIRI_PANEL_HOST, useValue: panelHost } ] : [] ),
					],
				} );
				navigate = vi.spyOn( TestBed.inject( Router ), 'navigateByUrl' ).mockResolvedValue( true );
				mockDataService.post.mockImplementation( ( url: string ) => of( url === '/rows' ? { data: tableRows } : response ) );
				mockDialog.open.mockReturnValue( { afterClosed: () => of( response ), close: vi.fn() } );
				fixture = TestBed.createComponent( TestHostComponent );
				host = fixture.componentInstance;
				host.settings.set( {
					fields:  [ { id: 'name', name: 'Name' } ],
					...source,
					options: { buttons: { class: '', buttons: [ { text: 'Hinzufügen', type: 'raised', action, url: '/add' } ] }, ...source.options },
				} );
				fixture.detectChanges();
				component = host.table();
				reload = vi.spyOn( component, 'reload' ).mockImplementation( () => undefined );
			}

			function clickHeaderButton( action: 'api' | 'dialog', response: Record<string, unknown>,
			                            source?: Partial<XiriTableSettings> ) {
				createTable( response, source, action );
				fixture.nativeElement.querySelector( 'xiri-buttonline xiri-buttonstyle' )?.click();
			}

			function rowApiCall( response: Record<string, unknown>, source?: Partial<XiriTableSettings> ) {
				createTable( response, source );
				mockDataService.get.mockReturnValue( of( response ) );
				component.apiCall( new MouseEvent( 'click' ), '/row/1' );
			}

			it( 'lädt bei refresh:table aus einer Api-Aktion genau einmal die Tabelle und navigiert nicht', () => {
				clickHeaderButton( 'api', { done: true, refresh: 'table' } );
				expect( reload ).toHaveBeenCalledTimes( 1 );
				expect( navigate ).not.toHaveBeenCalled();
			} );

			it( 'lädt bei refresh:table aus einem Dialog genau einmal die Tabelle und navigiert nicht', () => {
				clickHeaderButton( 'dialog', { done: true, refresh: 'table' } );
				expect( reload ).toHaveBeenCalledTimes( 1 );
				expect( navigate ).not.toHaveBeenCalled();
			} );

			it( 'lädt bei refresh:table einer statischen Tabelle genau einmal die Seite und nicht die Tabelle', () => {
				clickHeaderButton( 'api', { done: true, refresh: 'table' }, { data: rows } );
				expect( navigate ).toHaveBeenCalledTimes( 1 );
				expect( reload ).not.toHaveBeenCalled();
			} );

			it( 'lädt bei refresh:table einer statischen Tabelle in einem Panel das Panel statt der Seite', () => {
				const panelHost = { reloadPanel: vi.fn() };
				createTable( { done: true, refresh: 'table' }, { data: rows }, 'api', panelHost );
				fixture.nativeElement.querySelector( 'xiri-buttonline xiri-buttonstyle' )?.click();
				expect( panelHost.reloadPanel ).toHaveBeenCalledTimes( 1 );
				expect( navigate ).not.toHaveBeenCalled();
				expect( reload ).not.toHaveBeenCalled();
			} );

			// Der laufende Request kann vor der Änderung gestartet sein; ein verworfener Refresh zeigte alte Daten.
			it( 'holt refresh:table nach, wenn die Tabelle gerade lädt', () => {
				createTable( { done: true, refresh: 'table' } );
				reload.mockRestore();
				const rowLoads = () => mockDataService.post.mock.calls.filter( c => c[ 0 ] === '/rows' ).length;
				const pending = new Subject<unknown>();
				mockDataService.post.mockImplementation( ( url: string ) => url === '/rows' ? pending : of( { done: true, refresh: 'table' } ) );
				component.reload();
				const before = rowLoads();

				fixture.nativeElement.querySelector( 'xiri-buttonline xiri-buttonstyle' )?.click();
				expect( rowLoads() ).toBe( before );

				pending.next( { data: rows } );
				fixture.detectChanges();
				expect( rowLoads() ).toBe( before + 1 );
			} );

			// Fehlt der Filter (null), bleibt die Tabelle ohne Load im Ladezustand (Kopf-Buttons sind dann deaktiviert, die
			// Zeilen bleiben stehen). Der Load nach gültigem Filter bedient einen vorgemerkten Refresh mit.
			it( 'lädt nach refresh:table aus einer Zeilen-Aktion bei fehlendem Filter nur einmal, sobald der Filter gültig ist', () => {
				createTable( { done: true, refresh: 'table' } );
				reload.mockRestore();
				const rowLoads = () => mockDataService.post.mock.calls.filter( c => c[ 0 ] === '/rows' ).length;
				host.filterData.set( null );
				fixture.detectChanges();

				mockDataService.get.mockReturnValue( of( { done: true, refresh: 'table' } ) );
				component.apiCall( new MouseEvent( 'click' ), '/row/1' );
				const before = rowLoads();
				host.filterData.set( { status: 'offen' } );
				fixture.detectChanges();
				// Ein nachgeholter Reload liefe erst im nächsten Durchlauf.
				fixture.detectChanges();

				expect( rowLoads() ).toBe( before + 1 );
			} );

			it( 'lädt bei refresh:table aus dem Empty-State-Button die Tabelle und navigiert nicht', () => {
				tableRows = [];
				createTable( { done: true, refresh: 'table' }, { url: '/rows', options: {
					emptyState: { title: 'Leer', button: { text: 'Anlegen', type: 'raised', action: 'api', url: '/add' } },
				} } );
				fixture.nativeElement.querySelector( 'xiri-empty-state xiri-buttonstyle' )?.click();
				expect( reload ).toHaveBeenCalledTimes( 1 );
				expect( navigate ).not.toHaveBeenCalled();
			} );

			it( 'lädt bei refresh:page genau einmal die Seite und nicht die Tabelle', () => {
				clickHeaderButton( 'api', { done: true, refresh: 'page' } );
				expect( navigate ).toHaveBeenCalledTimes( 1 );
				expect( reload ).not.toHaveBeenCalled();
			} );

			it( 'navigiert bei goto genau einmal', () => {
				clickHeaderButton( 'api', { done: true, goto: '/next' } );
				expect( navigate ).toHaveBeenCalledTimes( 1 );
				expect( navigate ).toHaveBeenCalledWith( '/next' );
			} );

			it( 'lädt bei refresh:table aus einer Zeilen-Aktion einer statischen Tabelle genau einmal die Seite', () => {
				rowApiCall( { done: true, refresh: 'table' }, { data: rows } );
				expect( navigate ).toHaveBeenCalledTimes( 1 );
				expect( reload ).not.toHaveBeenCalled();
			} );

			it( 'lädt bei refresh:table aus einer Zeilen-Aktion einer Ajax-Tabelle genau einmal die Tabelle', () => {
				rowApiCall( { done: true, refresh: 'table' } );
				expect( reload ).toHaveBeenCalledTimes( 1 );
				expect( navigate ).not.toHaveBeenCalled();
			} );

			it( 'aktualisiert bei table:update die Zelle', () => {
				clickHeaderButton( 'api', { done: true, table: 'update', id: 1, field: 'name', content: 'B' } );
				expect( component.dataSource.data[ 0 ].name ).toBe( 'B' );
				expect( navigate ).not.toHaveBeenCalled();
			} );
		} );

		it( 'should not fail on undefined result', () => {
			expect( () => internals( component ).callReturn( undefined ) ).not.toThrow();
		} );

		it( 'should update table row via onTableUpdate callback', () => {
			component.dataSource.data = [ { id: 5, name: 'Old' } ];
			mockResponseHandler.handle.mockImplementation( ( _result: unknown, callbacks?: ResponseCallbacks ) => {
				callbacks?.onTableUpdate?.( 5, 'name', 'New' );
			} );
			internals( component ).callReturn( { table: 'update', id: 5, field: 'name', content: 'New' } );
			expect( component.dataSource.data[ 0 ].name ).toBe( 'New' );
		} );
	} );

	describe( 'saveCallCheck', () => {
		it( 'should return true when all checked fields have values', () => {
			const button = { check: [ 'name', 'age' ] } as unknown as XiriButton;
			const row = { name: 'Test', age: 5 };
			expect( component.saveCallCheck( button, row ) ).toBe( true );
		} );

		it( 'should return false when a checked field is empty', () => {
			const button = { check: [ 'name' ] } as unknown as XiriButton;
			const row = { name: '' };
			expect( component.saveCallCheck( button, row ) ).toBe( false );
		} );

		it( 'should return false when a checked field is null', () => {
			const button = { check: [ 'name' ] } as unknown as XiriButton;
			const row = { name: null };
			expect( component.saveCallCheck( button, row ) ).toBe( false );
		} );

		it( 'should return false when a checked field is undefined', () => {
			const button = { check: [ 'name' ] } as unknown as XiriButton;
			const row = { name: undefined };
			expect( component.saveCallCheck( button, row ) ).toBe( false );
		} );

		it( 'should return false when a checked cell object has no value', () => {
			const button = { check: [ 'datum' ] } as unknown as XiriButton;
			const row = { datum: { d: '', v: null } };
			expect( component.saveCallCheck( button, row ) ).toBe( false );
		} );

		it( 'should return true when a checked cell object has a value', () => {
			const button = { check: [ 'datum' ] } as unknown as XiriButton;
			const row = { datum: { d: '24.02.2024', v: '2024-02-24' } };
			expect( component.saveCallCheck( button, row ) ).toBe( true );
		} );

		it( 'should return true when a checked cell object has the number zero as value', () => {
			const button = { check: [ 'dauer' ] } as unknown as XiriButton;
			const row = { dauer: { d: '00:00', v: 0 } };
			expect( component.saveCallCheck( button, row ) ).toBe( true );
		} );
	} );

	describe( 'sorting data accessor', () => {
		it( 'should return raw value for non-number columns', () => {
			const accessor = internals( component ).getSortingDataAccessor();
			component.displayedColumns = [ { id: 'name', name: 'Name' } as XiriTableField ];
			expect( accessor( { name: 'Alice' }, 'name' ) ).toBe( 'Alice' );
		} );

		it( 'should return index 1 for number format columns', () => {
			const accessor = internals( component ).getSortingDataAccessor();
			component.displayedColumns = [ { id: 'val', name: 'Val', format: 'number' } as XiriTableField ];
			expect( accessor( { val: [ 'display', 42 ] }, 'val' ) ).toBe( 42 );
		} );

		it( 'should return the first chip label for chips format columns', () => {
			const accessor = internals( component ).getSortingDataAccessor();
			component.displayedColumns = [ { id: 'tags', name: 'Tags', format: 'chips' } as XiriTableField ];
			expect( accessor( { tags: [ { label: 'Beta' }, { label: 'Alpha' } ] }, 'tags' ) ).toBe( 'Beta' );
		} );

		it( 'should return empty string for an empty chips cell', () => {
			const accessor = internals( component ).getSortingDataAccessor();
			component.displayedColumns = [ { id: 'tags', name: 'Tags', format: 'chips' } as XiriTableField ];
			expect( accessor( { tags: [] }, 'tags' ) ).toBe( '' );
		} );

		it( 'should return empty string for a missing chips cell', () => {
			const accessor = internals( component ).getSortingDataAccessor();
			component.displayedColumns = [ { id: 'tags', name: 'Tags', format: 'chips' } as XiriTableField ];
			expect( accessor( { tags: null }, 'tags' ) ).toBe( '' );
		} );

		it( 'should return v of a cellObject column, string or number', () => {
			const accessor = internals( component ).getSortingDataAccessor();
			component.displayedColumns = [ { id: 'd', name: 'D', cellObject: 'string' } as XiriTableField ];
			expect( accessor( { d: { d: '24.02.2024', v: '2024-02-24' } }, 'd' ) ).toBe( '2024-02-24' );
			expect( accessor( { d: { d: '4d 04:00', v: 360000 } }, 'd' ) ).toBe( 360000 );
		} );

		it( 'should sort a cellObject cell without v like an empty cell', () => {
			const accessor = internals( component ).getSortingDataAccessor();
			component.displayedColumns = [ { id: 'd', name: 'D', cellObject: 'string' } as XiriTableField ];
			expect( accessor( { d: { d: '', v: null } }, 'd' ) ).toBe( '' );
			// a server patched a plain string into the cell: never mix it with the values
			expect( accessor( { d: '24.02.2024' }, 'd' ) ).toBe( '' );
		} );

		it( 'should sort a DMY date column chronologically through MatTableDataSource', () => {
			const rows: XiriTableRow[] = [
				{ id: 1, d: { d: '01.02.2024', v: '2024-02-01' } },
				{ id: 2, d: { d: '15.01.2024', v: '2024-01-15' } },
				{ id: 3, d: { d: '31.01.2024', v: '2024-01-31' } },
				{ id: 4, d: { d: '', v: null } },
			];
			createFixture( { fields: [ { id: 'd', name: 'D', cellObject: 'string' } ], data: rows } );
			const sorted = component.dataSource.sortData( rows, { active: 'd', direction: 'asc' } as unknown as MatSort );
			// string sort of the display would give 01.02 < 15.01 < 31.01
			expect( sorted.map( r => r.id ) ).toEqual( [ 4, 2, 3, 1 ] );
		} );

		it( 'should render d of a cellObject cell for text, text2 and textn', async () => {
			createFixture( {
				fields: [
					{ id: 'd', name: 'D', cellObject: 'string' },
					{ id: 't', name: 'T', format: 'text2', cellObject: 'string' },
					{ id: 'n', name: 'N', format: 'textn', cellObject: 'string' },
				],
				data: [ { id: 1, d: { d: '24.02.2024', v: '2024-02-24' }, t: { d: [ 'a', 'b' ], v: 1 }, n: { d: [ 'x', 'y', 'z' ], v: 2 } } ],
			} );
			await fixture.whenStable();
			fixture.detectChanges();
			const text = ( sel: string ) => ( fixture.nativeElement.querySelector( sel )?.textContent ?? '' ) as string;
			expect( text( 'td.mat-column-d' ).trim() ).toBe( '24.02.2024' );
			expect( text( 'td.mat-column-d' ) ).not.toContain( '2024-02-24' );
			expect( text( 'td.mat-column-t' ).replace( /\s/g, '' ) ).toBe( 'ab' );
			expect( fixture.nativeElement.querySelectorAll( 'td.mat-column-n div' ).length ).toBe( 3 );
		} );

		it( 'should render a scalar patched into a text2/textn cell as one line, not as characters', async () => {
			createFixture( {
				fields: [
					{ id: 't', name: 'T', format: 'text2', cellObject: 'string' },
					{ id: 'n', name: 'N', format: 'textn', cellObject: 'string' },
				],
				data: [ { id: 1, t: 'Neu', n: null } ],
			} );
			await fixture.whenStable();
			fixture.detectChanges();
			expect( ( fixture.nativeElement.querySelector( 'td.mat-column-t' )?.textContent ?? '' ).replace( /\s/g, '' ) ).toBe( 'Neu' );
			expect( fixture.nativeElement.querySelectorAll( 'td.mat-column-n div' ).length ).toBe( 0 );
		} );

		it( 'should search the display of a cellObject cell, not [object Object]', () => {
			createFixture( {
				fields: [ { id: 'd', name: 'D', cellObject: 'string' } ],
				data: [ { id: 1, d: { d: '24.02.2024', v: '2024-02-24' } }, { id: 2, d: { d: '01.03.2024', v: '2024-03-01' } } ],
			} );
			component.dataSource.filter = '24.02';
			expect( component.dataSource.filteredData.map( r => r.id ) ).toEqual( [ 1 ] );
		} );

		it( 'should normalise non-object cells of cellObject columns on load and on table update', () => {
			const warn = vi.spyOn( console, 'warn' ).mockImplementation( () => { /* intentionally empty */ } );
			createFixture( { fields: [ { id: 'd', name: 'D', cellObject: 'string' } ], data: [ { id: 1, d: '24.02.2024' } ] } );
			expect( component.dataSource.data[ 0 ].d ).toEqual( { d: '24.02.2024', v: null } );
			expect( warn ).toHaveBeenCalledTimes( 1 );

			internals( component ).onTableUpdate( 1, 'd', '25.02.2024' );
			expect( component.dataSource.data[ 0 ].d ).toEqual( { d: '25.02.2024', v: null } );
			warn.mockRestore();
		} );

		it( 'should unpack a server footer cell object to its display', () => {
			component.displayedColumns = [
				{ id: 'tl', name: 'TL', cellObject: 'number' },
				{ id: 'n', name: 'N', format: 'number' },
			] as XiriTableField[];
			internals( component ).setFooter( { tl: { d: '4d 04:00', v: 360000 }, n: [ '1.234', 1234 ] } );
			expect( component.footer[ 'tl' ] ).toBe( '4d 04:00' );
			expect( component.footer[ 'n' ] ).toBe( '1.234' );
		} );

		it( 'should reduce a plain array footer value to its first element', () => {
			component.displayedColumns = [ { id: 't', name: 'T', format: 'text2' } ] as XiriTableField[];
			internals( component ).setFooter( { t: [ 'a', 'b' ] } );
			expect( component.footer[ 't' ] ).toBe( 'a' );
		} );
	} );

	describe( 'tree sorting', () => {
		it( 'orders siblings of a cellObject tree column chronologically', () => {
			createFixture( {
				fields: [ { id: 'd', name: 'D', cellObject: 'string' } ],
				tree: { idField: 'id', parentIdField: 'parentId', treeColumn: 'd' },
				data: [
					{ id: 1, parentId: 0, d: { d: '01.02.2024', v: '2024-02-01' } },
					{ id: 2, parentId: 0, d: { d: '15.01.2024', v: '2024-01-15' } },
					{ id: 3, parentId: 0, d: { d: '31.01.2024', v: '2024-01-31' } },
				],
			} );
			fixture.detectChanges();
			expect( component.dataSource.data.map( r => r.id ) ).toEqual( [ 2, 3, 1 ] );
		} );
	} );

	// The tree toggle was taken out of the tab order: keyboard users could not open a node.
	it( 'keeps the tree toggle reachable by keyboard', () => {
		createFixture( {
			fields: [ { id: 'name', name: 'Name' } ],
			tree: { idField: 'id', parentIdField: 'parentId', treeColumn: 'name' },
			data: [ { id: 1, parentId: 0, name: 'Root' }, { id: 2, parentId: 1, name: 'Child' } ],
		} );
		fixture.detectChanges();
		const toggle: HTMLElement | null = fixture.nativeElement.querySelector( 'button.xiri-tree-toggle' );
		expect( toggle ).toBeTruthy();
		expect( toggle!.getAttribute( 'tabindex' ) ).not.toBe( '-1' );
	} );

	// Mobile: the header wraps. Spacing comes from the container gap and a little vertical padding, not from
	// per-item paddings/margins tuned for one line (title stuck to the top edge, buttons indented or sticking out).
	it( 'spaces the header items with a gap so a wrapped header stays aligned', () => {
		createFixture( {
			fields: [ { id: 'name', name: 'Name' } ], data: [],
			options: {
				title: 'Titel', search: true, saveInput: '/save',
				buttons: { class: '', buttons: [ { text: 'Speichern', type: 'raised', action: 'api', url: '/save' } ] },
			},
		} );
		fixture.detectChanges();
		const style = ( sel: string ) => getComputedStyle( fixture.nativeElement.querySelector( sel ) );

		// jsdom cannot resolve a padding shorthand with var(); check the shipped rule.
		const headerRule = Array.from( document.styleSheets ).flatMap( sheet => Array.from( sheet.cssRules ) ).map( r => r.cssText )
		                        .find( t => /^\.xiritable \.header \{/.test( t ) ) ?? '';
		expect( headerRule ).toContain( 'padding: var(--xiri-spacing-xs, 4px) 16px' );
		expect( style( '.header' ).columnGap ).toBe( 'var(--xiri-spacing-sm, 8px)' );
		expect( style( '.header xiri-buttonline' ).paddingLeft ).toMatch( /^0(px)?$/ );
		expect( style( '.header .buttons.saveInput' ).marginLeft ).toMatch( /^0(px)?$/ );
		expect( style( '.header .buttons.saveInput' ).paddingLeft ).toMatch( /^0(px)?$/ );
	} );

	const cssRule = ( re: RegExp ) => Array.from( document.styleSheets ).flatMap( sheet => Array.from( sheet.cssRules ) )
	                                       .map( r => r.cssText ).find( t => re.test( t ) ) ?? '';
	const rows = ( n: number ) => Array.from( { length: n }, ( _, i ) => ( { id: i, name: 'R' + i } ) );

	// Mobile: the paginator wraps into two lines and "items per page" sat flush against the divider (or the
	// summary row). Symmetric margin keeps it centred in the single-line row (field + 2 × 4px = row height).
	it( 'gives the paginator page size vertical margin so a wrapped paginator does not touch the row above', () => {
		createFixture( { fields: [ { id: 'name', name: 'Name' } ], data: rows( 11 ) } );
		fixture.detectChanges();
		expect( fixture.nativeElement.querySelector( 'mat-paginator .mat-mdc-paginator-page-size' ) ).toBeTruthy();

		// jsdom does not resolve logical properties; check the shipped rule.
		expect( cssRule( /^\.xiritable \.table-full mat-paginator \.mat-mdc-paginator-page-size \{/ ) )
			.toContain( 'margin-block: var(--xiri-spacing-xs, 4px)' );
	} );

	describe( 'footer row', () => {
		it( 'carries the density class so its height follows the table density', () => {
			createFixture( { fields: [ { id: 'name', name: 'Name' } ], data: rows( 1 ), options: { density: 'compact' } } );
			const row = () => fixture.nativeElement.querySelector( 'mat-paginator' ).closest( '.xrow' ) as HTMLElement;
			expect( row().classList ).toContain( 'density-compact' );
			expect( row().classList ).toContain( 'xrow' );

			host.settings.set( { fields: [ { id: 'name', name: 'Name' } ], data: rows( 1 ), options: { density: 'relaxed' } } );
			fixture.detectChanges();
			expect( row().classList ).toContain( 'density-relaxed' );
			expect( row().classList ).not.toContain( 'density-compact' );
		} );

		it( 'ships footer heights per density', () => {
			createFixture( { fields: [ { id: 'name', name: 'Name' } ], data: rows( 1 ) } );
			expect( cssRule( /^\.xiritable \.table-full \.xrow\.density-compact \{/ ) ).toContain( '--mat-paginator-container-size: 36px' );
			expect( cssRule( /^\.xiritable \.table-full \.xrow\.density-regular \{/ ) ).toContain( '--mat-paginator-container-size: 40px' );
			expect( cssRule( /^\.xiritable \.table-full \.xrow\.density-relaxed \{/ ) ).toContain( '--mat-paginator-container-size: 48px' );
		} );

		// The page size select is a plain "25 ▾" without the outlined box; the outline only returns on focus.
		it( 'hides the page size outline unless focused', () => {
			createFixture( { fields: [ { id: 'name', name: 'Name' } ], data: rows( 1 ) } );
			expect( cssRule( /mat-paginator \.mat-mdc-paginator-page-size \.mat-mdc-form-field:not\(\.mat-focused\) \.mdc-notched-outline \{/ ) )
				.toContain( 'display: none' );
		} );

		// 0.3rem padding around the 36px icon buttons pushed the footer to 47px instead of the density height.
		it( 'keeps the select-buttons column within the footer height', () => {
			createFixture( { fields: [ { id: 'name', name: 'Name' } ], data: rows( 1 ) } );
			expect( cssRule( /^\.xiritable \.select-buttons \{/ ) ).toContain( 'padding: 0px 0.8rem' );
		} );

		// Material's 48px touch targets stick out of the 40px footer; with overflow: auto every table scrolled 4px vertically.
		it( 'clips vertical overflow of the table container instead of scrolling it', () => {
			createFixture( { fields: [ { id: 'name', name: 'Name' } ], data: rows( 1 ) } );
			const rule = cssRule( /^\.xiritable \{/ );
			expect( rule ).toContain( 'overflow-x: auto' );
			expect( rule ).toContain( 'overflow-y: hidden' );
		} );

		it( 'hides the page size select when all rows fit on the smallest page size', () => {
			const pageSize = ( n: number ) => {
				createFixture( { fields: [ { id: 'name', name: 'Name' } ], data: rows( n ), options: { pageSizes: [ 10, 25 ] } } );
				fixture.detectChanges();
				return fixture.nativeElement.querySelector( 'mat-paginator .mat-mdc-paginator-page-size' );
			};
			expect( pageSize( 10 ) ).toBeNull();
			expect( pageSize( 11 ) ).toBeTruthy();
		} );
	} );

	// An empty select-buttons column added a 10px stripe above the paginator on mobile.
	it( 'renders no select-buttons column without visible selection buttons', () => {
		const render = ( selectButtons?: XiriButton[] ) => {
			createFixture( { fields: [ { id: 'name', name: 'Name' } ], data: [ { id: 1, name: 'A' } ], options: { select: true, selectButtons } } );
			fixture.detectChanges();
			return fixture.nativeElement.querySelector( '.select-buttons' );
		};
		expect( render() ).toBeNull();
		expect( render( [ { text: '', type: 'icon', action: 'api', icon: 'send', url: '/a', hide: true } ] ) ).toBeNull();
		expect( render( [ { text: '', type: 'icon', action: 'api', icon: 'send', url: '/a' } ] ) ).toBeTruthy();
	} );

	describe( 'selectMin/selectMax', () => {
		const compare: XiriButton = {
			text: '', type: 'icon', action: 'api', icon: 'compare_arrows', url: '/compare', hint: 'Genau zwei Zeilen', selectMin: 2, selectMax: 2,
		};
		const plain: XiriButton = { text: '', type: 'icon', action: 'api', icon: 'send', url: '/send', hint: 'Senden' };
		const isBlocked = ( b: HTMLButtonElement ) => b.disabled || b.getAttribute( 'aria-disabled' ) === 'true';

		it( 'enables a select button only while the selected row count is within its limits', () => {
			createFixture( {
				fields: [ { id: 'name', name: 'Name' } ],
				data: [ { id: 1, name: 'A' }, { id: 2, name: 'B' }, { id: 3, name: 'C' } ],
				options: { select: true, selectButtons: [ compare, plain ] },
			} );
			fixture.detectChanges();
			const boxes = fixture.nativeElement.querySelectorAll( 'td.mat-mdc-cell mat-checkbox input' ) as NodeListOf<HTMLInputElement>;
			const blocked = () => {
				fixture.detectChanges();
				return Array.from( fixture.nativeElement.querySelectorAll( '.select-buttons button' ) as NodeListOf<HTMLButtonElement> ).map( isBlocked );
			};
			expect( boxes.length ).toBe( 3 );

			expect( blocked() ).toEqual( [ true, true ] );
			boxes[ 0 ].click();
			expect( blocked() ).toEqual( [ true, false ] );

			// The hint explains the lock, so the blocked button stays hoverable — its click must not run the action.
			( fixture.nativeElement.querySelector( '.select-buttons button' ) as HTMLButtonElement ).click();
			expect( mockDataService.post ).not.toHaveBeenCalled();

			boxes[ 1 ].click();
			expect( blocked() ).toEqual( [ false, false ] );
			boxes[ 2 ].click();
			expect( blocked() ).toEqual( [ true, false ] );
		} );

		it( 'counts bulk actions by bulkCount, so "all results" can exceed selectMax', () => {
			const limited: XiriButton = { text: 'Merge', type: 'button', action: 'api', url: '/bulk/merge', hint: 'Höchstens zwei', selectMax: 2 };
			createFixture( {
				fields: [ { id: 'name', name: 'Name' } ],
				data: [ { id: 1, name: 'A' }, { id: 2, name: 'B' } ],
				options: { bulkActions: [ limited ], serverSide: true, selectAllResults: true },
			} );
			internals( component )._displayeddata = component.dataSource.data;
			const bulkButton = () => {
				internals( component )._changeDetectorRef.markForCheck();
				fixture.detectChanges();
				return fixture.nativeElement.querySelector( '[data-testid="table-bulk-bar"] .xiri-bulk-spacer ~ button' ) as HTMLButtonElement;
			};

			component.masterToggle();
			expect( isBlocked( bulkButton() ) ).toBe( false );

			( component as unknown as { _totalCount: { set( n: number ): void } } )._totalCount.set( 100 );
			component.selectAllResults();
			expect( isBlocked( bulkButton() ) ).toBe( true );
			bulkButton().click();
			expect( mockDataService.post ).not.toHaveBeenCalled();
		} );

		it( 'keeps disabled select buttons and bulk actions blocked whatever the selection', () => {
			const off: XiriButton = { ...plain, disabled: true };
			createFixture( {
				fields: [ { id: 'name', name: 'Name' } ],
				data: [ { id: 1, name: 'A' }, { id: 2, name: 'B' } ],
				options: { select: true, selectButtons: [ off ], bulkActions: [ { ...off, type: 'button', text: 'Senden' } ] },
			} );
			fixture.detectChanges();
			( fixture.nativeElement.querySelector( 'td.mat-mdc-cell mat-checkbox input' ) as HTMLInputElement ).click();
			fixture.detectChanges();

			const selectButton = fixture.nativeElement.querySelector( '.select-buttons button' ) as HTMLButtonElement;
			const bulkButton = fixture.nativeElement.querySelector( '[data-testid="table-bulk-bar"] .xiri-bulk-spacer ~ button' ) as HTMLButtonElement;
			expect( isBlocked( selectButton ) ).toBe( true );
			expect( isBlocked( bulkButton ) ).toBe( true );
			selectButton.click();
			bulkButton.click();
			expect( mockDataService.post ).not.toHaveBeenCalled();
		} );
	} );

	describe( 'ngOnDestroy', () => {
		it( 'should cleanup subscriptions and close dialog', () => {
			const closeSpy = vi.fn();
			internals( component ).dialogRef = { close: closeSpy };
			component.ngOnDestroy();
			expect( closeSpy ).toHaveBeenCalledWith( null );
		} );
	} );

	describe( 'pasteInput', () => {
		it( 'should return false when inputPaste is not true', () => {
			const column = { id: 'name', name: 'Name', inputPaste: false } as XiriTableField;
			const event = { clipboardData: { getData: vi.fn().mockReturnValue( '' ) } } as unknown as ClipboardEvent;
			expect( component.pasteInput( event, {}, column ) ).toBe( false );
		} );

		it( 'should paste only into input columns and leave structured cells alone', () => {
			component.displayedColumns = [
				{ id: 'a', name: 'A', format: 'input', inputPaste: true },
				{ id: 'd', name: 'D', cellObject: 'string' },
				{ id: 'b', name: 'B', format: 'input' },
			] as XiriTableField[];
			const row: XiriTableRow = { id: 1, a: '', d: { d: '24.02.2024', v: '2024-02-24' }, b: '' };
			component.dataSource.data = [ row ];
			const event = { clipboardData: { getData: vi.fn().mockReturnValue( 'x\ty\tz' ) } } as unknown as ClipboardEvent;
			component.pasteInput( event, row, component.displayedColumns[ 0 ] );
			expect( row.a ).toBe( 'x' );
			expect( row.d ).toEqual( { d: '24.02.2024', v: '2024-02-24' } );
			expect( row.b ).toBe( 'z' );
		} );
	} );

	describe( 'edge cases', () => {
		it( 'should handle settings with no fields', () => {
			createFixture( { data: [] } );

			expect( component.displayedColumns.length ).toBe( 0 );
			expect( component.columnsToDisplay.length ).toBe( 0 );
		} );

		it( 'should handle settings with no options', () => {
			createFixture( {
				fields: [ { id: 'name', name: 'Name' } ],
				data: [],
			} );

			expect( component.options.sort ).toBe( true );
		} );

		it( 'should assign fallback id to field without id', () => {
			createFixture( {
				fields: [ { id: undefined as unknown as string, name: 'NoId' } ],
				data: [],
			} );

			expect( component.displayedColumns[ 0 ].id ).toBe( '0' );
		} );
	} );

	describe( 'server side', () => {
		it( 'should use server-side search', () => {
			mockDataService.post.mockReturnValue( of( {
				data: [],
				fields: [ { id: 'name', name: 'Name' } ],
				totalCount: 100,
			} ) );

			createFixture( {
				url: 'test/server',
				fields: [ { id: 'name', name: 'Name' } ],
				options: { serverSide: true, search: true },
			} );

			component.searchDo( 'query' );
			expect( component.searchText ).toBe( 'query' );
		} );
	} );

	describe( 'change detection', () => {
		it( 'should call markForCheck after successful data load from URL', () => {
			const responseData = {
				data: [ { id: 1, name: 'Loaded' } ],
				fields: [ { id: 'name', name: 'Name' } ],
			};
			mockDataService.post.mockReturnValue( of( responseData ) );

			createFixture( { url: 'test/data' } );

			const cdr = internals( component )._changeDetectorRef;
			const spy = vi.spyOn( cdr, 'markForCheck' );

			// Trigger reload which calls loadData → POST → success → markForCheck
			mockDataService.post.mockReturnValue( of( responseData ) );
			component.reload();

			expect( spy ).toHaveBeenCalled();
		} );

		it( 'should call markForCheck after data load error', () => {
			mockDataService.post.mockReturnValue( of( { data: [], fields: [ { id: 'name', name: 'Name' } ] } ) );

			createFixture( { url: 'test/data' } );

			const cdr = internals( component )._changeDetectorRef;
			const spy = vi.spyOn( cdr, 'markForCheck' );

			mockDataService.post.mockReturnValue(
				throwError( () => ( { error: { error: 'fail' }, statusText: 'Error' } ) )
			);
			component.reload();

			expect( spy ).toHaveBeenCalled();
		} );

		it( 'should call markForCheck after null/empty response', () => {
			mockDataService.post.mockReturnValue( of( { data: [], fields: [ { id: 'name', name: 'Name' } ] } ) );

			createFixture( { url: 'test/data' } );

			const cdr = internals( component )._changeDetectorRef;
			const spy = vi.spyOn( cdr, 'markForCheck' );

			mockDataService.post.mockReturnValue( of( null ) );
			component.reload();

			expect( spy ).toHaveBeenCalled();
		} );
	} );

	describe( 'auto-refresh (poll)', () => {
		beforeEach( () => {
			vi.useFakeTimers();
		} );

		afterEach( () => {
			vi.useRealTimers();
		} );

		it( 'should activate auto-refresh when response contains poll', () => {
			mockDataService.post.mockReturnValue( of( { data: [], poll: 2000 } ) );

			createFixture( { url: 'test/poll', fields: [ { id: 'name', name: 'Name' } ] } );

			expect( component.autoRefresh() ).not.toBeNull();
			expect( component.autoRefresh()!.intervalMs ).toBe( 2000 );
			expect( component.countdown() ).toBeGreaterThan( 0 );
		} );

		it( 'should not activate auto-refresh without poll', () => {
			mockDataService.post.mockReturnValue( of( { data: [] } ) );

			createFixture( { url: 'test/poll', fields: [ { id: 'name', name: 'Name' } ] } );

			expect( component.autoRefresh() ).toBeNull();
		} );

		it( 'should reload the table after the poll interval', () => {
			mockDataService.post.mockReturnValue( of( { data: [], poll: 2000 } ) );

			createFixture( { url: 'test/poll', fields: [ { id: 'name', name: 'Name' } ] } );

			const callsAfterInit = mockDataService.post.mock.calls.length;
			vi.advanceTimersByTime( 2000 );
			expect( mockDataService.post.mock.calls.length ).toBe( callsAfterInit + 1 );
		} );

		it( 'should stop polling when a later response omits poll', () => {
			mockDataService.post.mockReturnValue( of( { data: [], poll: 2000 } ) );

			createFixture( { url: 'test/poll', fields: [ { id: 'name', name: 'Name' } ] } );
			expect( component.autoRefresh() ).not.toBeNull();

			// Next response without poll → polling must stop
			mockDataService.post.mockReturnValue( of( { data: [] } ) );
			vi.advanceTimersByTime( 2000 );
			expect( component.autoRefresh() ).toBeNull();

			const calls = mockDataService.post.mock.calls.length;
			vi.advanceTimersByTime( 5000 );
			expect( mockDataService.post.mock.calls.length ).toBe( calls );
		} );

		it( 'should clear auto-refresh on destroy', () => {
			mockDataService.post.mockReturnValue( of( { data: [], poll: 2000 } ) );

			createFixture( { url: 'test/poll', fields: [ { id: 'name', name: 'Name' } ] } );
			expect( component.autoRefresh() ).not.toBeNull();

			component.ngOnDestroy();
			expect( component.autoRefresh() ).toBeNull();

			const calls = mockDataService.post.mock.calls.length;
			vi.advanceTimersByTime( 5000 );
			expect( mockDataService.post.mock.calls.length ).toBe( calls );
		} );
	} );

	// Der Header-Streifen ist 51px hoch, grau und hat eine Trennlinie: ohne Inhalt bliebe darüber
	// eine leere graue Leiste stehen (sichtbar z. B. bei einer eingebetteten Tabelle ohne Suche).
	describe( 'header bar', () => {
		const header = () => fixture.nativeElement.querySelector( '.table-full > .header' );
		const fields = [ { id: 'name', name: 'Name' } ];

		it( 'is omitted when there is nothing to put in it', () => {
			createFixture( { fields, data: [ { id: 1, name: 'Alice' } ], options: { search: false } } );

			expect( header() ).toBeNull();
		} );

		it.each( [
			[ 'a title', { search: false, title: 'Geräte' } ],
			[ 'search', { search: true } ],
			[ 'buttons', { search: false, buttons: { class: '', buttons: [ { text: 'Neu', type: 'raised', action: 'none' } ] } } ],
			[ 'a save button', { search: false, saveInput: 'Speichern' } ],
		] as [ string, XiriTableOptions ][] )( 'is rendered with %s', ( _name, options ) => {
			createFixture( { fields, data: [ { id: 1, name: 'Alice' } ], options } );

			expect( header() ).toBeTruthy();
		} );

		// Eine URL-Tabelle zeigt nach dem Laden immer die "Stand HH:mm"-Anzeige, hat also Inhalt.
		it( 'is rendered for a url table because of the last-updated indicator', () => {
			createFixture( { url: 'test/rows', fields, options: { search: false } } );

			expect( header() ).toBeTruthy();
		} );
	} );

	describe( 'flat', () => {
		const card = () => fixture.nativeElement.querySelector( 'mat-card.xiritablecard' ) as HTMLElement;

		it( 'renders without elevation and with class flat', () => {
			createFixture( { fields: [ { id: 'name', name: 'Name' } ], data: [], options: { flat: true } } );

			expect( card().classList ).toContain( 'flat' );
			expect( card().classList ).not.toContain( 'xiri-surface' );
			expect( card().classList ).not.toContain( 'mat-elevation-z3' );
		} );

		it( 'keeps the elevation when flat is not set', () => {
			createFixture( { fields: [ { id: 'name', name: 'Name' } ], data: [] } );

			expect( card().classList ).toContain( 'xiri-surface' );
			expect( card().classList ).not.toContain( 'mat-elevation-z3' );
			expect( card().classList ).not.toContain( 'flat' );
		} );
	} );

	describe( 'icon column row hint', () => {

		it( 'prefers the per-row hint over the icon set hint', () => {
			createFixture( {
				fields: [ {
					id:     'status',
					name:   'Status',
					format: 'icon',
					icons:  { online: { icon: 'check_circle', color: 'success', hint: 'Online' } } as unknown as XiriTableField[ 'icons' ],
				} ],
				data: [
					{ id: 1, status: 'online', statusHint: 'Online seit 08:12' },
					{ id: 2, status: 'online' },
				],
			} );

			const tooltips = fixture.debugElement.queryAll( By.directive( MatTooltip ) )
				.filter( d => d.nativeElement.tagName === 'MAT-ICON' )
				.map( d => d.injector.get( MatTooltip ).message );
			expect( tooltips ).toEqual( [ 'Online seit 08:12', 'Online' ] );
		} );
	} );

	// A menu entry { disabled: hint } stays visible, focusable and explains itself in a tooltip,
	// but must neither navigate nor open a dialog: disabledInteractive alone does not stop
	// RouterLink or a (click) handler on the same element.
	describe( 'disabled menu items', () => {

		async function openMenu() {
			createFixture( {
				fields: [ {
					id:      'actions',
					name:    '',
					format:  'buttons',
					buttons: [ {
						text:      '',
						type:      'icon',
						action:    'menu',
						icon:      'more_vert',
						hint:      'Zeilenaktionen',
						menuItems: [
							{ action: 'link', text: 'Öffnen' },
							{ action: 'dialog', text: 'Stornieren' },
							{ action: 'link', text: 'Bearbeiten' },
						],
					} ],
				} ],
				data: [ { id: 1, actions: [ [ '/a', { disabled: 'Schon verbucht' }, { disabled: 'Gesperrt' } ] ] } ],
			} );
			const loader = TestbedHarnessEnvironment.documentRootLoader( fixture );
			const menu = await loader.getHarness( MatMenuHarness );
			await menu.open();
			return { loader, menu, navigate: vi.spyOn( TestBed.inject( Router ), 'navigateByUrl' ).mockResolvedValue( true ) };
		}

		it( 'renders disabled entries as focusable but disabled', async () => {
			const { menu } = await openMenu();
			const items = await menu.getItems();
			expect( await Promise.all( items.map( i => i.getText() ) ) ).toEqual( [ 'Öffnen', 'Stornieren', 'Bearbeiten' ] );
			expect( await Promise.all( items.map( i => i.isDisabled() ) ) ).toEqual( [ false, true, true ] );

			const host = await ( await menu.getItems( { text: 'Stornieren' } ) )[ 0 ].host();
			expect( await host.getAttribute( 'aria-disabled' ) ).toBe( 'true' );
			expect( await host.getAttribute( 'disabled' ) ).toBeNull();
			expect( await host.getAttribute( 'tabindex' ) ).toBe( '0' );
		} );

		it( 'shows the reason as tooltip', async () => {
			const { loader } = await openMenu();
			const tooltips = await loader.getAllHarnesses( MatTooltipHarness.with( { selector: '.mat-mdc-menu-item-disabled-interactive' } ) );
			await tooltips[ 0 ].show();
			expect( await tooltips[ 0 ].getTooltipText() ).toBe( 'Schon verbucht' );
		} );

		it( 'neither opens a dialog nor navigates on click', async () => {
			const { menu, navigate } = await openMenu();
			await ( await menu.getItems( { text: 'Stornieren' } ) )[ 0 ].click();
			await ( await menu.getItems( { text: 'Bearbeiten' } ) )[ 0 ].click();
			expect( mockDialog.open ).not.toHaveBeenCalled();
			expect( navigate ).not.toHaveBeenCalled();

			// positive control: the spy does see navigation of an active entry
			await ( await menu.getItems( { text: 'Öffnen' } ) )[ 0 ].click();
			expect( navigate ).toHaveBeenCalled();
		} );
	} );

	describe( 'reorder (drag&drop)', () => {
		const fields: XiriTableField[] = [ { id: 'name', name: 'Name' } ];
		const rows = () => [ 1, 2, 3, 4 ].map( id => ( { id, name: 'Row ' + id } ) );
		let reorderResponse: () => unknown;

		// Data and reorder requests both go through dataService.post; split them by url.
		function createReorderTable( options: XiriTableOptions = {}, extra: Partial<XiriTableSettings> = {} ) {
			mockDataService.post.mockImplementation( ( url: string ) =>
				url === 'test/reorder' ? reorderResponse() : of( { data: rows() } ) );
			createFixture( { url: 'test/data', fields, options: { reorderUrl: 'test/reorder', ...options }, ...extra } );
		}

		const dataCalls = () => mockDataService.post.mock.calls.filter( c => c[ 0 ] === 'test/data' ).length;
		const reorderCalls = () => mockDataService.post.mock.calls.filter( c => c[ 0 ] === 'test/reorder' ).map( c => c[ 1 ] );

		function drop( previousIndex: number, currentIndex: number ) {
			const list = fixture.debugElement.query( By.directive( CdkDropList ) ).injector.get( CdkDropList );
			list.dropped.emit( { previousIndex, currentIndex } as CdkDragDrop<unknown> );
			fixture.detectChanges();
		}

		beforeEach( () => {
			reorderResponse = () => of( {} );
		} );

		// CDK state at cdkDragStarted: the placeholder (a copy of the row) sits in the table, the preview next to it.
		function dragStart( widths: number[] ): { start: CdkDragStart; preview: HTMLElement } {
			const tbody = document.createElement( 'tbody' );
			const row = ( cls: string ) => {
				const tr = document.createElement( 'tr' );
				tr.className = cls;
				widths.forEach( () => tr.appendChild( document.createElement( 'td' ) ) );
				tbody.appendChild( tr );
				return tr;
			};
			const placeholder = row( 'cdk-drag-placeholder' );
			[ ...placeholder.children ].forEach( ( td, i ) =>
				vi.spyOn( td, 'getBoundingClientRect' ).mockReturnValue( { width: widths[ i ] } as DOMRect ) );
			const preview = row( 'cdk-drag-preview' );
			const start = { source: { getPlaceholderElement: () => placeholder } } as unknown as CdkDragStart;
			return { start, preview };
		}

		it( 'Vorschau-Zeile übernimmt die Spaltenbreiten der Tabelle', () => {
			createReorderTable();
			const { start, preview } = dragStart( [ 40, 115, 293 ] );

			component.reorderStarted( start );

			expect( [ ...preview.children ].map( td => ( td as HTMLElement ).style.width ) ).toEqual( [ '40px', '115px', '293px' ] );
		} );

		it( 'ohne reorderUrl: keine Griff-Spalte, Sortierung nicht aufhebbar', () => {
			mockDataService.post.mockReturnValue( of( { data: rows() } ) );
			createFixture( { url: 'test/data', fields } );

			expect( component.columnsToDisplay ).toEqual( [ 'name' ] );
			expect( fixture.nativeElement.querySelector( '.xiri-reorder-handle' ) ).toBeNull();
			expect( fixture.nativeElement.querySelector( 'tr.cdk-drag' ) ).toBeNull();
			expect( fixture.debugElement.query( By.directive( CdkDropList ) ).injector.get( CdkDropList ).disabled ).toBe( true );
			expect( component.canReorder ).toBe( false );

			const header = fixture.nativeElement.querySelector( 'th.mat-sort-header' ) as HTMLElement;
			header.click();
			header.click();
			header.click();
			expect( component.sort().direction ).toBe( 'asc' );
		} );

		it( 'mit reorderUrl: Griff-Spalte ganz vorne, auch vor der Auswahl-Spalte', () => {
			createReorderTable( { select: true } );

			expect( component.columnsToDisplay ).toEqual( [ '_reorder', 'select', 'name' ] );
			expect( fixture.nativeElement.querySelectorAll( 'tr.mat-mdc-row .xiri-reorder-handle' ).length ).toBe( 4 );
		} );

		it( 'Drop nach oben schickt {id, before, after: null} und lädt neu', () => {
			createReorderTable();
			const loads = dataCalls();

			drop( 3, 0 );

			expect( reorderCalls() ).toEqual( [ { id: 4, before: 1, after: null } ] );
			expect( dataCalls() ).toBe( loads + 1 );
		} );

		it( 'Drop in die Mitte nennt beide Nachbarn', () => {
			createReorderTable();
			drop( 0, 2 );
			expect( reorderCalls() ).toEqual( [ { id: 1, before: 4, after: 3 } ] );
		} );

		// Gefilterte Liste: before: null allein hieße „ans Ende der ganzen Liste“, after nennt die sichtbare Zeile darüber.
		it( 'Drop ans Ende schickt before: null und after = letzte Zeile', () => {
			createReorderTable();
			drop( 0, 3 );
			expect( reorderCalls() ).toEqual( [ { id: 1, before: null, after: 4 } ] );
		} );

		it( 'Drop an alter Stelle schickt nichts', () => {
			createReorderTable();
			const loads = dataCalls();
			drop( 2, 2 );
			expect( reorderCalls() ).toEqual( [] );
			expect( dataCalls() ).toBe( loads );
		} );

		it( 'verschiebt die Zeile sofort lokal, bis die Antwort da ist', () => {
			const pending = new Subject<unknown>();
			reorderResponse = () => pending;
			createReorderTable();

			drop( 3, 0 );

			expect( component.dataSource.data.map( r => r.id ) ).toEqual( [ 4, 1, 2, 3 ] );
			expect( component.canReorder ).toBe( false );
			pending.next( {} );
			pending.complete();
			expect( component.canReorder ).toBe( true );
		} );

		it( 'Fehler: Snackbar und Reload mit der Server-Reihenfolge', () => {
			reorderResponse = () => throwError( () => ( { error: { error: 'Version veraltet' } } ) );
			createReorderTable();
			const loads = dataCalls();

			drop( 3, 0 );

			expect( mockSnackbar.error ).toHaveBeenCalledWith( 'Version veraltet' );
			expect( dataCalls() ).toBe( loads + 1 );
			expect( component.dataSource.data.map( r => r.id ) ).toEqual( [ 1, 2, 3, 4 ] );
		} );

		it( 'wertet die Antwort nicht als refresh aus: genau ein Reload', () => {
			reorderResponse = () => of( { refresh: 'table' } );
			createReorderTable();
			const loads = dataCalls();

			drop( 3, 0 );

			expect( mockResponseHandler.handle ).not.toHaveBeenCalled();
			expect( dataCalls() ).toBe( loads + 1 );
		} );

		it( 'ein Filterwechsel während des Speicherns bricht es nicht ab', () => {
			const pending = new Subject<unknown>();
			reorderResponse = () => pending;
			createReorderTable( {}, { hasFilter: true } );
			host.filterData.set( { status: 'a' } );
			fixture.detectChanges();

			drop( 3, 0 );
			host.filterData.set( { status: 'b' } );
			fixture.detectChanges();
			const loads = dataCalls();
			pending.next( {} );
			pending.complete();

			expect( component.reordering() ).toBe( false );
			expect( dataCalls() ).toBe( loads + 1 );
		} );

		it( 'ziehbar mit Filter-Formular, sonst nicht bei Sortierung, Suche, mehreren Seiten', () => {
			createReorderTable( { itemsPerPage: 10 }, { hasFilter: true } );
			host.filterData.set( { status: 'a' } );
			fixture.detectChanges();
			expect( component.canReorder ).toBe( true );

			component.sort().sort( { id: 'name', start: 'asc', disableClear: false } );
			expect( component.canReorder ).toBe( false );
			component.sort().direction = '';
			expect( component.canReorder ).toBe( true );

			component.searchDo( 'row' );
			expect( component.canReorder ).toBe( false );
			component.searchDo( '' );
			expect( component.canReorder ).toBe( true );

			component.paginator()._changePageSize( 2 );
			expect( component.canReorder ).toBe( false );

			component.paginator()._changePageSize( 10 );
			component.loading.set( true );
			expect( component.canReorder ).toBe( false );
		} );

		it( 'nicht ziehbar bei serverSide, Tree-Modus und statischen Daten', () => {
			createReorderTable( { serverSide: true } );
			expect( component.canReorder ).toBe( false );

			createReorderTable( { tree: { idField: 'id', parentIdField: 'parent' } } );
			expect( component.canReorder ).toBe( false );

			mockDataService.post.mockReturnValue( of( {} ) );
			createFixture( { fields, data: rows(), options: { reorderUrl: 'test/reorder' } } );
			expect( component.canReorder ).toBe( false );
		} );

		it( 'gesperrt: Liste deaktiviert, Griff ausgegraut', () => {
			createReorderTable();
			component.searchDo( 'row' ); // im echten Ablauf über das Such-Event, das die View markiert
			internals( component )._changeDetectorRef.markForCheck();
			fixture.detectChanges();

			const list = fixture.debugElement.query( By.directive( CdkDropList ) ).injector.get( CdkDropList );
			expect( list.disabled ).toBe( true );
			expect( fixture.nativeElement.querySelector( '.xiri-reorder-handle.disabled' ) ).not.toBeNull();
		} );

		const handleTooltip = () =>
			fixture.debugElement.query( By.css( 'tr.mat-mdc-row .xiri-reorder-handle' ) ).injector.get( MatTooltip, null );
		const handleGrey = () => !!fixture.nativeElement.querySelector( 'tr.mat-mdc-row .xiri-reorder-handle.disabled' );

		it( 'Griff ohne Tooltip, aktiv nicht grau', () => {
			createReorderTable();
			expect( handleTooltip() ).toBeNull();
			expect( handleGrey() ).toBe( false );
		} );

		it( 'während Speichern und Neuladen: Ziehen gesperrt, Griff aber nicht grau und ohne Sperr-Hinweis', () => {
			const pending = new Subject<unknown>();
			reorderResponse = () => pending;
			createReorderTable();

			drop( 3, 0 );

			expect( fixture.debugElement.query( By.directive( CdkDropList ) ).injector.get( CdkDropList ).disabled ).toBe( true );
			expect( handleGrey() ).toBe( false );
			pending.next( {} );
			pending.complete();
		} );

		it( 'gesperrt durch Sortierung: grau, ohne Tooltip', () => {
			createReorderTable();
			( fixture.nativeElement.querySelector( 'th.mat-sort-header' ) as HTMLElement ).click();
			fixture.detectChanges();
			expect( handleGrey() ).toBe( true );
			expect( handleTooltip() ).toBeNull();
		} );

		it( 'mit reorderUrl hebt der dritte Klick auf den Header die Sortierung auf', () => {
			createReorderTable();
			const header = fixture.nativeElement.querySelector( 'th.mat-sort-header' ) as HTMLElement;
			header.click();
			header.click();
			header.click();
			expect( component.sort().direction ).toBe( '' );
			expect( component.canReorder ).toBe( true );
		} );

		it( 'Klick auf den Griff löst keinen Zeilenklick aus', () => {
			createReorderTable();
			const emitSpy = vi.fn();
			component.clickedRow.subscribe( emitSpy );

			( fixture.nativeElement.querySelector( 'tr.mat-mdc-row .xiri-reorder-handle' ) as HTMLElement ).click();

			expect( emitSpy ).not.toHaveBeenCalled();
		} );

		it( 'saveState: aufgehobene Sortierung wird nicht als aufsteigend wiederhergestellt', () => {
			mockSessionStorage.getTimeout.mockReturnValue( { sort: 'name', sortDirection: '' } );
			createReorderTable( { saveState: true, saveStateId: 'regeln' } );

			expect( component.sort().direction ).toBe( '' );
			expect( component.canReorder ).toBe( true );
		} );

		describe( 'Poll während des Ziehens', () => {
			beforeEach( () => vi.useFakeTimers() );
			afterEach( () => vi.useRealTimers() );

			function createPolling() {
				mockDataService.post.mockImplementation( ( url: string ) =>
					url === 'test/reorder' ? of( {} ) : of( { data: rows(), poll: 2000 } ) );
				createFixture( { url: 'test/data', fields, options: { reorderUrl: 'test/reorder' } } );
			}

			it( 'pausiert beim Ziehen und läuft nach einem Drop an alter Stelle weiter', () => {
				createPolling();
				const list = fixture.debugElement.query( By.directive( CdkDropList ) ).injector.get( CdkDropList );
				const loads = dataCalls();

				component.reorderStarted( dragStart( [] ).start );
				vi.advanceTimersByTime( 3000 );
				expect( dataCalls() ).toBe( loads );

				list.dropped.emit( { previousIndex: 1, currentIndex: 1 } as CdkDragDrop<unknown> );
				vi.advanceTimersByTime( 2000 );
				expect( dataCalls() ).toBe( loads + 1 );
			} );
		} );
	} );

	describe( 'clientExport', () => {
		const obst: XiriTableSettings = {
			fields: [ { id: 'name', name: 'Obst' }, { id: 'kg', name: 'Kilo', format: 'number' } ],
			data: [ { id: 1, name: 'Apfel', kg: [ '2', 2 ] }, { id: 2, name: 'Birne', kg: [ '3', 3 ] }, { id: 3, name: 'Kiwi', kg: [ '1', 1 ] } ],
			options: { clientExport: true, search: true, title: 'Obst' },
		};
		const button = ( cls: string ) => fixture.nativeElement.querySelector( '.' + cls + ' button' ) as HTMLButtonElement | null;

		it( 'clientExport lädt die gefilterte Tabelle als CSV', async () => {
			createFixture( obst );
			component.searchDo( 'apfel' );
			button( 'export-csv' )!.click();
			expect( mockDownloadService.download ).toHaveBeenCalledTimes( 1 );
			const [ result, filename ] = mockDownloadService.download.mock.calls[ 0 ];
			expect( filename ).toBe( 'Obst.csv' );
			const text = await ( result.body as Blob ).text();
			expect( text ).toContain( 'Apfel' );
			expect( text ).not.toContain( 'Birne' );
			expect( text ).not.toContain( 'Kiwi' );
		} );

		it( 'clientExport lädt Excel', async () => {
			createFixture( obst );
			button( 'export-excel' )!.click();
			await vi.waitFor( () => expect( mockDownloadService.download ).toHaveBeenCalled() );
			const [ result, filename ] = mockDownloadService.download.mock.calls[ 0 ];
			expect( filename ).toBe( 'Obst.xlsx' );
			expect( ( result.body as Blob ).size ).toBeGreaterThan( 0 );
		} );

		it( 'clientExport exportiert sortiert und über alle Seiten', async () => {
			const data = Array.from( { length: 30 }, ( _, i ) => ( { id: i, name: 'Obst' + i, kg: [ String( i ), i ] } ) );
			createFixture( {
				fields: [ { id: 'name', name: 'Obst', sort: true }, { id: 'kg', name: 'Kilo', format: 'number', sort: true } ],
				data, options: { clientExport: true, sort: true, pagination: true, itemsPerPage: 25 },
			} );
			await fixture.whenStable();
			component.dataSource.sort!.sort( { id: 'kg', start: 'desc', disableClear: false } );
			button( 'export-csv' )!.click();
			const lines = ( await ( mockDownloadService.download.mock.calls[ 0 ][ 0 ].body as Blob ).text() ).trim().split( '\n' );
			expect( lines.length ).toBe( 31 );
			expect( lines[ 1 ] ).toBe( '"Obst29";29' );
			expect( lines[ 30 ] ).toBe( '"Obst0";0' );
		} );

		// Wie die CSV/Excel-Buttons, die Go für Server-Tabellen schickt: rechts neben dem Titel, rund mit Icon, Akzentfarbe.
		it( 'clientExport-Buttons sehen aus und stehen wie die Export-Buttons von Go', () => {
			createFixture( obst );
			const header = fixture.nativeElement.querySelector( '.header' ) as HTMLElement;
			const order = [ ...header.querySelectorAll( '.middle, .export-csv, .export-excel, xiri-search' ) ].map( e => e.className.split( ' ' )[ 0 ] || e.tagName );
			expect( order ).toEqual( [ 'middle', 'export-csv', 'export-excel', 'XIRI-SEARCH' ] );
			// Go: NewTableButton(download, "csv" | "explicit", url, "CSV" | "Excel", accent) = runder Icon-Button mit Hinweis.
			expect( button( 'export-csv' )!.classList ).toContain( 'mat-mdc-icon-button' );
			expect( button( 'export-csv' )!.classList ).toContain( 'mat-accent' );
			expect( button( 'export-csv' )!.textContent!.trim() ).toBe( 'csv' );
			expect( button( 'export-csv' )!.getAttribute( 'aria-label' ) ).toBe( 'CSV' );
			expect( button( 'export-excel' )!.textContent!.trim() ).toBe( 'explicit' );
			expect( button( 'export-excel' )!.getAttribute( 'aria-label' ) ).toBe( 'Excel' );
		} );

		it( 'clientExport ohne Buttons bei Server-Tabelle', () => {
			createFixture( { ...obst, data: undefined, url: 'api/obst' } );
			expect( button( 'export-csv' ) ).toBeNull();
			expect( button( 'export-excel' ) ).toBeNull();
		} );
	} );

	describe( 'Zustandsübergänge beim Laden', () => {
		const fields = [ { id: 'name', name: 'Name' } ];
		const options = { serverSide: true, search: true, itemsPerPage: 50 };
		let requests: Subject<unknown>[];
		const answer = ( i: number ) => {
			requests[ i ].next( { data: [ { id: i, name: 'n' + i } ], totalCount: 500 } );
			fixture.detectChanges();
		};
		const payloads = () => mockDataService.post.mock.calls.map( c => c[ 1 ] as Record<string, unknown> );

		beforeEach( () => {
			requests = [];
			mockDataService.post.mockReset().mockImplementation( () => {
				const s = new Subject<unknown>();
				requests.push( s );
				return s;
			} );
		} );

		it( 'holt Suche, Seite und Sortierung nach, die während eines Loads kamen, mit einem Request', () => {
			createFixture( { url: 'srv', fields, options } );
			component.searchDo( 'abc' );
			component.sort().sort( { id: 'name', start: 'desc', disableClear: false } );
			expect( requests.length ).toBe( 1 );
			answer( 0 );
			expect( payloads().slice( 1 ) ).toEqual( [ { _page: 0, _pageSize: 50, _search: 'abc', _sort: 'name', _sortDir: 'desc' } ] );
			answer( 1 );
			expect( requests.length ).toBe( 2 );
		} );

		it( 'lädt bei Suche und Sortierung von Seite 2 aus je genau einmal', () => {
			createFixture( { url: 'srv', fields, options } );
			answer( 0 );
			component.paginator().nextPage();
			answer( 1 );
			component.searchDo( 'abc' );
			answer( 2 );
			expect( payloads().slice( 2 ) ).toEqual( [ { _page: 0, _pageSize: 50, _search: 'abc' } ] );

			component.paginator().nextPage();
			answer( 3 );
			component.sort().sort( { id: 'name', start: 'asc', disableClear: false } );
			answer( 4 );
			expect( payloads().slice( 4 ) ).toEqual( [ { _page: 0, _pageSize: 50, _search: 'abc', _sort: 'name', _sortDir: 'asc' } ] );
		} );

		it( 'lädt mit saveState die gespeicherte Seite und Sortierung, nicht nur deren Anzeige', () => {
			mockSessionStorage.getTimeout.mockReturnValue( { pageIndex: 2, pageSize: 50, filter: '', sort: 'name', sortDirection: 'desc' } );
			createFixture( { url: 'srv', fields, options: { ...options, saveState: true, saveStateId: 'x' } } );
			answer( 0 );
			answer( 1 );
			expect( component.paginator().pageIndex ).toBe( 2 );
			expect( payloads().at( -1 ) ).toMatchObject( { _page: 2, _sort: 'name', _sortDir: 'desc' } );
			expect( requests.length ).toBe( 2 );
		} );
	} );

	describe( 'Zustandsübergänge beim Inline-Edit', () => {
		const settings: XiriTableSettings = {
			url: 'tb', hasFilter: true,
			fields: [
				{ id: 'name', name: 'Name', editable: true },
				{ id: 'art', name: 'Art', editable: true, editableOptionsUrl: 'opts' },
			],
			options: { editUrl: 'edit' },
		};
		let save: Subject<unknown>;

		const startSave = () => {
			save = new Subject<unknown>();
			mockDataService.post.mockImplementation( ( url: string ) =>
				url === 'edit' ? save : of( { data: [ { id: 1, name: 'alt', art: 'x' } ] } ) );
			createFixture( settings );
			const row = component.dataSource.data[ 0 ], column = component.displayedColumns[ 0 ];
			component.startInlineEdit( row, column );
			component.setEditValue( row, column, 'neu' );
			component.saveInlineEdit( row, column );
			host.filterData.set( { x: 1 } );
			fixture.detectChanges();
			expect( component.dataSource.data[ 0 ] ).not.toBe( row );
			expect( save.observed ).toBe( true );
			mockResponseHandler.handle.mockClear();
		};
		const canEdit = () => {
			component.startInlineEdit( component.dataSource.data[ 0 ], component.displayedColumns[ 0 ] );
			return component.savingCell() === null && component.editingCell()?.field === 'name';
		};

		it( 'speichert trotz Filterwechsel zu Ende, lädt neu und sperrt nichts', () => {
			startSave();
			save.next( { done: true } );
			expect( mockResponseHandler.handle ).toHaveBeenCalledWith( { done: true, refresh: 'table' }, expect.anything() );
			expect( canEdit() ).toBe( true );
		} );

		it( 'lädt nicht zusätzlich, wenn die Antwort selbst schon einen Refresh auslöst', () => {
			startSave();
			save.next( { done: true, refresh: 'table' } );
			expect( mockResponseHandler.handle ).toHaveBeenCalledTimes( 1 );
		} );

		it( 'meldet einen Speicherfehler nach dem Filterwechsel und sperrt nichts', () => {
			startSave();
			save.error( { error: { error: 'Save failed' } } );
			expect( mockSnackbar.error ).toHaveBeenCalledWith( 'Save failed' );
			expect( component.editingCell() ).toBeNull();
			expect( canEdit() ).toBe( true );
		} );

		it.each( [ 'Erfolg', 'Fehler' ] )( 'lässt eine späte Options-Antwort (%s) der vorigen Zelle die neue nicht anfassen', kind => {
			const opts = new Subject<unknown>();
			mockDataService.get.mockReturnValue( opts );
			mockDataService.post.mockReturnValue( of( { data: [ { id: 1, name: 'alt', art: 'x' } ] } ) );
			createFixture( settings );
			const row = component.dataSource.data[ 0 ];
			component.startInlineEdit( row, component.displayedColumns[ 1 ] );
			component.startInlineEdit( row, component.displayedColumns[ 0 ] );
			expect( component.editableOptionsLoading() ).toBe( false );
			if ( kind === 'Erfolg' )
				opts.next( [ { value: 'a', label: 'A' } ] );
			else
				opts.error( { status: 500 } );
			expect( component.editingCell() ).toEqual( { row, field: 'name' } );
			expect( component.loadedEditableOptions() ).toEqual( [] );
			expect( mockSnackbar.error ).not.toHaveBeenCalled();
		} );
	} );
} );
