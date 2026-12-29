import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { TestBed, ComponentFixture } from '@angular/core/testing';
import { Component, signal } from '@angular/core';
import { By } from '@angular/platform-browser';
import { XiriButtonComponent, XiriButton, XiriButtonResult, XiriButtonResponse } from './button.component';
import { XiriDataService } from '../services/data.service';
import { XiriDownloadService } from '../services/download.service';
import { XiriSnackbarService } from '../services/snackbar.service';
import { HttpErrorResponse } from '@angular/common/http';
import { XIRI_PANEL_HOST } from '../services/response-handler.service';
import { MatDialog } from '@angular/material/dialog';
import { Router, ActivatedRoute, provideRouter } from '@angular/router';
import { Location } from '@angular/common';
import { of, throwError, Subject } from 'rxjs';

type AfterClosedSubject = Subject<XiriButtonResponse | Record<string, unknown> | null>;

function makeButton(overrides: Partial<XiriButton> = {}): XiriButton {
	return {
		text: 'Test',
		type: 'raised',
		action: 'link',
		url: '/test',
		...overrides,
	};
}

@Component({
	selector: 'test-host',
	template: `<xiri-button [button]="btn()" [disabled]="disabled()" [filterData]="filterData()" [url]="url()" (result)="onResult($event)" />`,
	imports: [XiriButtonComponent],
})
class TestHostComponent {
	btn = signal<XiriButton>(makeButton());
	disabled = signal(false);
	filterData = signal<Record<string, unknown> | null | undefined>(undefined);
	url = signal<string | undefined>(undefined);
	lastResult: XiriButtonResult | null = null;
	onResult(r: XiriButtonResult) {
		this.lastResult = r;
	}
}

describe('XiriButtonComponent', () => {
	let fixture: ComponentFixture<TestHostComponent>;
	let host: TestHostComponent;
	let mockDataService: { post: ReturnType<typeof vi.fn>; get: ReturnType<typeof vi.fn>; postFileResponse: ReturnType<typeof vi.fn> };
	let mockDownloadService: { download: ReturnType<typeof vi.fn>; openTab: ReturnType<typeof vi.fn> };
	let mockDialog: { open: ReturnType<typeof vi.fn> };
	let mockRouter: { navigateByUrl: ReturnType<typeof vi.fn>; url: string };
	let mockLocation: { back: ReturnType<typeof vi.fn> };
	let mockSnackbar: { error: ReturnType<typeof vi.fn> };

	beforeEach(async () => {
		mockDataService = {
			post: vi.fn().mockReturnValue(of({})),
			get: vi.fn().mockReturnValue(of({})),
			postFileResponse: vi.fn().mockReturnValue(of({})),
		};
		mockDownloadService = { download: vi.fn(), openTab: vi.fn().mockReturnValue(null) };
		mockDialog = { open: vi.fn() };
		mockRouter = { navigateByUrl: vi.fn().mockReturnValue(Promise.resolve(true)), url: '/current' };
		mockLocation = { back: vi.fn() };
		mockSnackbar = { error: vi.fn() };

		await TestBed.configureTestingModule({
			imports: [TestHostComponent],
			providers: [
				{ provide: XiriDataService, useValue: mockDataService },
				{ provide: XiriDownloadService, useValue: mockDownloadService },
				{ provide: MatDialog, useValue: mockDialog },
				{ provide: Router, useValue: mockRouter },
				{ provide: Location, useValue: mockLocation },
				{ provide: ActivatedRoute, useValue: {} },
				{ provide: XiriSnackbarService, useValue: mockSnackbar },
			],
		}).compileComponents();

		fixture = TestBed.createComponent(TestHostComponent);
		host = fixture.componentInstance;
		fixture.detectChanges();
	});

	it('should create the component', () => {
		expect(fixture.componentInstance).toBeTruthy();
	});

	it('should emit result with done=true for link action', () => {
		host.btn.set(makeButton({ action: 'link' }));
		fixture.detectChanges();

		const el = fixture.nativeElement.querySelector('a');
		el?.click();

		expect(host.lastResult).toBeTruthy();
		expect(host.lastResult!.done).toBe(true);
		expect(host.lastResult!.loading).toBe(false);
	});

	it('should emit result with done=true for href action', () => {
		host.btn.set(makeButton({ action: 'href' }));
		fixture.detectChanges();

		const el = fixture.nativeElement.querySelector('a');
		el?.click();

		expect(host.lastResult).toBeTruthy();
		expect(host.lastResult!.done).toBe(true);
	});

	it('should emit result with done=false when disabled', () => {
		host.disabled.set(true);
		fixture.detectChanges();

		const el = fixture.nativeElement.querySelector('a');
		el?.click();

		expect(host.lastResult).toBeTruthy();
		expect(host.lastResult!.done).toBe(false);
		expect(host.lastResult!.result).toBeNull();
	});

	it('should be disabled when filterData is null', () => {
		host.filterData.set(null);
		fixture.detectChanges();

		const el = fixture.nativeElement.querySelector('a');
		el?.click();

		expect(host.lastResult).toBeTruthy();
		expect(host.lastResult!.done).toBe(false);
	});

	it('should be disabled when button.disabled is true', () => {
		host.btn.set(makeButton({ disabled: true }));
		fixture.detectChanges();

		const el = fixture.nativeElement.querySelector('a');
		el?.click();

		expect(host.lastResult).toBeTruthy();
		expect(host.lastResult!.done).toBe(false);
	});

	it('should call location.back() for back action', () => {
		host.btn.set(makeButton({ action: 'back' }));
		fixture.detectChanges();

		const buttonEl = fixture.nativeElement.querySelector('xiri-buttonstyle');
		buttonEl?.click();

		expect(mockLocation.back).toHaveBeenCalled();
	});

	it('should emit result with done=true and result=true for debug action', () => {
		host.btn.set(makeButton({ action: 'debug' }));
		fixture.detectChanges();

		const buttonEl = fixture.nativeElement.querySelector('xiri-buttonstyle');
		buttonEl?.click();

		expect(host.lastResult).toBeTruthy();
		expect(host.lastResult!.done).toBe(true);
		expect(host.lastResult!.result).toBe(true);
	});

	it('should emit result with done=true and result=true for simulate action', () => {
		host.btn.set(makeButton({ action: 'simulate' }));
		fixture.detectChanges();

		const buttonEl = fixture.nativeElement.querySelector('xiri-buttonstyle');
		buttonEl?.click();

		expect(host.lastResult).toBeTruthy();
		expect(host.lastResult!.done).toBe(true);
		expect(host.lastResult!.result).toBe(true);
	});

	it('should call dataService.post for api action', () => {
		host.btn.set(makeButton({ action: 'api', url: '/api-endpoint', data: { key: 'val' } }));
		fixture.detectChanges();

		const buttonEl = fixture.nativeElement.querySelector('xiri-buttonstyle');
		buttonEl?.click();

		expect(mockDataService.post).toHaveBeenCalledWith('/api-endpoint', { key: 'val' });
	});

	it('should emit loading=true then done=true for api action', () => {
		const results: XiriButtonResult[] = [];
		host.onResult = (r: XiriButtonResult) => {
			results.push(r);
			host.lastResult = r;
		};

		mockDataService.post.mockReturnValue(of({ success: true }));
		host.btn.set(makeButton({ action: 'api', url: '/test' }));
		fixture.detectChanges();

		const buttonEl = fixture.nativeElement.querySelector('xiri-buttonstyle');
		buttonEl?.click();

		expect(results.length).toBe(2);
		expect(results[0].loading).toBe(true);
		expect(results[0].done).toBe(false);
		expect(results[1].loading).toBe(false);
		expect(results[1].done).toBe(true);
	});

	it('should handle api error gracefully', () => {
		const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => { /* intentionally empty */ });
		mockDataService.post.mockReturnValue(throwError(() => new Error('fail')));
		host.btn.set(makeButton({ action: 'api', url: '/fail' }));
		fixture.detectChanges();

		const buttonEl = fixture.nativeElement.querySelector('xiri-buttonstyle');
		buttonEl?.click();

		expect(host.lastResult).toBeTruthy();
		expect(host.lastResult!.done).toBe(true);
		expect(host.lastResult!.result).toBeNull();
		consoleSpy.mockRestore();
	});

	it('should navigate on api result with goto', () => {
		mockDataService.post.mockReturnValue(of({ goto: '/new-page' }));
		host.btn.set(makeButton({ action: 'api', url: '/test' }));
		fixture.detectChanges();

		const buttonEl = fixture.nativeElement.querySelector('xiri-buttonstyle');
		buttonEl?.click();

		expect(mockRouter.navigateByUrl).toHaveBeenCalledWith( '/new-page' );
	});

	it('should open dialog for dialog action', () => {
		const afterClosedSubject: AfterClosedSubject = new Subject();
		const dialogRefMock = { afterClosed: () => afterClosedSubject.asObservable(), close: vi.fn() };
		mockDialog.open.mockReturnValue(dialogRefMock);

		host.btn.set(makeButton({ action: 'dialog', url: '/dialog-url' }));
		fixture.detectChanges();

		const buttonEl = fixture.nativeElement.querySelector('xiri-buttonstyle');
		buttonEl?.click();

		expect(mockDialog.open).toHaveBeenCalled();
	});

	it('should emit result after dialog closes', () => {
		const afterClosedSubject: AfterClosedSubject = new Subject();
		const dialogRefMock = { afterClosed: () => afterClosedSubject.asObservable(), close: vi.fn() };
		mockDialog.open.mockReturnValue(dialogRefMock);

		host.btn.set(makeButton({ action: 'dialog', url: '/dialog-url' }));
		fixture.detectChanges();

		const buttonEl = fixture.nativeElement.querySelector('xiri-buttonstyle');
		buttonEl?.click();

		afterClosedSubject.next({ some: 'data' });
		afterClosedSubject.complete();

		expect(host.lastResult).toBeTruthy();
		expect(host.lastResult!.done).toBe(true);
		expect(host.lastResult!.result).toEqual({ some: 'data' });
	});

	it('should close dialog on destroy', () => {
		const afterClosedSubject: AfterClosedSubject = new Subject();
		const dialogRefMock = { afterClosed: () => afterClosedSubject.asObservable(), close: vi.fn() };
		mockDialog.open.mockReturnValue(dialogRefMock);

		host.btn.set(makeButton({ action: 'dialog', url: '/dialog-url' }));
		fixture.detectChanges();

		const buttonEl = fixture.nativeElement.querySelector('xiri-buttonstyle');
		buttonEl?.click();

		fixture.destroy();

		expect(dialogRefMock.close).toHaveBeenCalledWith(null);
	});

	it('should use url input over button.url', () => {
		host.btn.set(makeButton({ action: 'link', url: '/button-url' }));
		host.url.set('/override-url');
		fixture.detectChanges();

		const el = fixture.nativeElement.querySelector('a');
		expect(el?.getAttribute('href')).toContain('/override-url');
	});

	it('should call download service for download action', () => {
		const mockResponse = { headers: { get: () => null }, body: new Blob() };
		mockDataService.postFileResponse.mockReturnValue(of(mockResponse));

		host.btn.set(makeButton({ action: 'download', url: '/dl', text: 'Export' }));
		fixture.detectChanges();

		const buttonEl = fixture.nativeElement.querySelector('xiri-buttonstyle');
		buttonEl?.click();

		expect(mockDownloadService.download).toHaveBeenCalled();
	});

	it('should use custom filename for download', () => {
		const mockResponse = { headers: { get: () => null }, body: new Blob() };
		mockDataService.postFileResponse.mockReturnValue(of(mockResponse));

		host.btn.set(makeButton({ action: 'download', url: '/dl', filename: 'custom.xlsx' }));
		fixture.detectChanges();

		const buttonEl = fixture.nativeElement.querySelector('xiri-buttonstyle');
		buttonEl?.click();

		expect(mockDownloadService.download).toHaveBeenCalledWith(mockResponse, 'custom.xlsx', null);
		expect(mockDownloadService.openTab).not.toHaveBeenCalled();
	});

	it('should open a tab and pass its handle for target _blank', () => {
		const mockResponse = { headers: { get: () => null }, body: new Blob() };
		mockDataService.postFileResponse.mockReturnValue(of(mockResponse));
		const tab = {} as Window;
		mockDownloadService.openTab.mockReturnValue(tab);

		host.btn.set(makeButton({ action: 'download', url: '/dl', filename: 'r.pdf', target: '_blank' }));
		fixture.detectChanges();

		fixture.nativeElement.querySelector('xiri-buttonstyle')?.click();

		expect(mockDownloadService.openTab).toHaveBeenCalled();
		expect(mockDownloadService.download).toHaveBeenCalledWith(mockResponse, 'r.pdf', tab);
	});

	it('should not append .csv to the filename when displaying in a tab', () => {
		const mockResponse = { headers: { get: () => null }, body: new Blob() };
		mockDataService.postFileResponse.mockReturnValue(of(mockResponse));
		mockDownloadService.openTab.mockReturnValue({} as Window);

		host.btn.set(makeButton({ action: 'download', url: '/dl', text: 'Report', target: '_blank' }));
		fixture.detectChanges();

		fixture.nativeElement.querySelector('xiri-buttonstyle')?.click();

		expect(mockDownloadService.download).toHaveBeenCalledWith(mockResponse, 'Report', expect.anything());
	});

	it('should show the server message in a snackbar when an api call fails', () => {
		mockDataService.post.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 409, error: { error: 'Reihenfolge gesperrt' } })));
		host.btn.set(makeButton({ action: 'api', url: '/optimize' }));
		fixture.detectChanges();

		fixture.nativeElement.querySelector('xiri-buttonstyle')?.click();

		expect(mockSnackbar.error).toHaveBeenCalledWith('Reihenfolge gesperrt');
	});

	it('should show the server message in a snackbar when a download fails', () => {
		mockDataService.postFileResponse.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 503, error: { error: 'PDF-Dienst nicht erreichbar' } })));
		host.btn.set(makeButton({ action: 'download', url: '/dl' }));
		fixture.detectChanges();

		fixture.nativeElement.querySelector('xiri-buttonstyle')?.click();

		expect(mockSnackbar.error).toHaveBeenCalledWith('PDF-Dienst nicht erreichbar');
	});

	it('should not append .csv to the filename without a filename', () => {
		const mockResponse = { headers: { get: () => null }, body: new Blob() };
		mockDataService.postFileResponse.mockReturnValue(of(mockResponse));

		host.btn.set(makeButton({ action: 'download', url: '/dl', text: 'Pdf' }));
		fixture.detectChanges();

		fixture.nativeElement.querySelector('xiri-buttonstyle')?.click();

		expect(mockDownloadService.download).toHaveBeenCalledWith(mockResponse, 'Pdf', null);
	});

	it('should close the opened tab when the download fails', () => {
		const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => { /* intentionally empty */ });
		mockDataService.postFileResponse.mockReturnValue(throwError(() => new Error('dl fail')));
		const tab = { close: vi.fn() };
		mockDownloadService.openTab.mockReturnValue(tab as unknown as Window);

		host.btn.set(makeButton({ action: 'download', url: '/dl', target: '_blank' }));
		fixture.detectChanges();

		fixture.nativeElement.querySelector('xiri-buttonstyle')?.click();

		expect(tab.close).toHaveBeenCalled();
		consoleSpy.mockRestore();
	});

	it('should handle download error gracefully', () => {
		const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => { /* intentionally empty */ });
		mockDataService.postFileResponse.mockReturnValue(throwError(() => new Error('dl fail')));

		host.btn.set(makeButton({ action: 'download', url: '/dl' }));
		fixture.detectChanges();

		const buttonEl = fixture.nativeElement.querySelector('xiri-buttonstyle');
		buttonEl?.click();

		expect(host.lastResult).toBeTruthy();
		expect(host.lastResult!.done).toBe(true);
		expect(host.lastResult!.result).toBeNull();
		consoleSpy.mockRestore();
	});

	// The menu branch renders its own mat-icon-button instead of going through
	// xiri-buttonstyle, so it does not inherit the aria-label from there.
	// matTooltip only contributes aria-describedby, never a name.
	it('should give the menu trigger an accessible name from hint', () => {
		host.btn.set(makeButton({
			action: 'menu',
			type: 'icon',
			icon: 'more_vert',
			hint: 'Aktionen',
			menuItems: [{ action: 'link', url: '/x', text: 'Öffnen' }],
		}));
		fixture.detectChanges();

		const trigger = fixture.nativeElement.querySelector('button[mat-icon-button]');
		expect(trigger?.getAttribute('aria-label')).toBe('Aktionen');
	});

	it('should fall back to text for the menu trigger name when no hint', () => {
		host.btn.set(makeButton({
			action: 'menu',
			type: 'icon',
			icon: 'more_vert',
			hint: undefined,
			text: 'Mehr',
			menuItems: [{ action: 'link', url: '/x', text: 'Öffnen' }],
		}));
		fixture.detectChanges();

		const trigger = fixture.nativeElement.querySelector('button[mat-icon-button]');
		expect(trigger?.getAttribute('aria-label')).toBe('Mehr');
	});

	// hide has been part of XiriButton since forever but was never read anywhere:
	// a backend sending hide: true still got its button rendered.
	describe('hide', () => {
		it('does not render a hidden button', () => {
			host.btn.set(makeButton({ hide: true }));
			fixture.detectChanges();

			expect(fixture.nativeElement.querySelector('xiri-buttonstyle')).toBeNull();
			expect(fixture.nativeElement.querySelector('a')).toBeNull();
		});

		it('renders the button when hide is absent or false', () => {
			host.btn.set(makeButton({ hide: false, action: 'api', url: '/x' }));
			fixture.detectChanges();

			expect(fixture.nativeElement.querySelector('xiri-buttonstyle')).toBeTruthy();
		});

		// A hidden button must not fire its action either — autoLoad runs from an
		// effect that never looked at hide.
		it('does not auto-load a hidden button', () => {
			host.btn.set(makeButton({ action: 'api', url: '/auto', autoLoad: true, hide: true }));
			fixture.detectChanges();

			expect(mockDataService.post).not.toHaveBeenCalled();
		});

		it('still auto-loads a visible button', () => {
			host.btn.set(makeButton({ action: 'api', url: '/auto', autoLoad: true }));
			fixture.detectChanges();

			expect(mockDataService.post).toHaveBeenCalled();
		});
	});

	// link/href: the enclosing <a> is the tab stop, the inner button must not be a second one.
	describe('tabIndex', () => {
		const inner = () => fixture.nativeElement.querySelector('xiri-buttonstyle button') as HTMLButtonElement;

		for (const action of ['link', 'href']) {
			it(`takes the inner button of a ${action} button out of the tab order`, () => {
				host.btn.set(makeButton({ action }));
				fixture.detectChanges();

				expect(inner().getAttribute('tabindex')).toBe('-1');
			});
		}

		it('takes the inner button of an icon link button out of the tab order', () => {
			host.btn.set(makeButton({ action: 'link', type: 'icon', icon: 'edit', hint: 'Bearbeiten' }));
			fixture.detectChanges();

			expect(inner().getAttribute('tabindex')).toBe('-1');
		});

		it('honours an explicit tabIndex on an icon button', () => {
			host.btn.set(makeButton({ action: 'api', type: 'icon', icon: 'edit', hint: 'Bearbeiten', tabIndex: -1 }));
			fixture.detectChanges();

			expect(inner().getAttribute('tabindex')).toBe('-1');
		});

		// Regression guard for itatbox: a disabled button with hint stays focusable so its tooltip is reachable.
		it('keeps a disabled api button with hint focusable', () => {
			host.btn.set(makeButton({ action: 'api', disabled: true, hint: 'Erst Filter setzen' }));
			fixture.detectChanges();

			const btn = inner();
			expect(btn.hasAttribute('disabled')).toBe(false);
			expect(btn.getAttribute('aria-disabled')).toBe('true');
			expect(btn.hasAttribute('tabindex')).toBe(false);
		});
	});

	it('should log unknown action to console', () => {
		const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => { /* intentionally empty */ });
		host.btn.set(makeButton({ action: 'unknown-action' }));
		fixture.detectChanges();

		const buttonEl = fixture.nativeElement.querySelector('xiri-buttonstyle');
		buttonEl?.click();

		expect(consoleSpy).toHaveBeenCalledWith('xiri-button unknown action', 'unknown-action');
		consoleSpy.mockRestore();
	});

	it('should merge filterData with button data for api calls', () => {
		mockDataService.post.mockReturnValue(of({}));
		host.btn.set(makeButton({ action: 'api', url: '/test', data: { a: 1 } }));
		host.filterData.set({ b: 2 });
		fixture.detectChanges();

		const buttonEl = fixture.nativeElement.querySelector('xiri-buttonstyle');
		buttonEl?.click();

		expect(mockDataService.post).toHaveBeenCalledWith('/test', { a: 1, b: 2 });
	});

	it('should emit result for close action', () => {
		host.btn.set(makeButton({ action: 'close' }));
		fixture.detectChanges();

		const buttonEl = fixture.nativeElement.querySelector('xiri-buttonstyle');
		buttonEl?.click();

		expect(host.lastResult).toBeTruthy();
		expect(host.lastResult!.done).toBe(true);
	});

	it('should emit result for return action', () => {
		host.btn.set(makeButton({ action: 'return' }));
		fixture.detectChanges();

		const buttonEl = fixture.nativeElement.querySelector('xiri-buttonstyle');
		buttonEl?.click();

		expect(host.lastResult).toBeTruthy();
		expect(host.lastResult!.done).toBe(true);
	});

	describe('self-polling', () => {
		afterEach(() => {
			vi.useRealTimers();
		});

		it('should start polling when api response contains poll', () => {
			vi.useFakeTimers();
			mockDataService.post.mockReturnValue(of({ done: true, poll: 2000, pollUrl: '/status' }));
			mockDataService.get.mockReturnValue(of({ done: true, poll: 2000, pollUrl: '/status' }));
			host.btn.set(makeButton({ action: 'api', url: '/start' }));
			fixture.detectChanges();

			fixture.nativeElement.querySelector('xiri-buttonstyle')?.click();

			// While polling no "done" emit yet (only the initial loading emit)
			expect(host.lastResult!.done).toBe(false);

			vi.advanceTimersByTime(2000);
			expect(mockDataService.get).toHaveBeenCalledWith('/status');
		});

		it('should fall back to button.url when pollUrl is missing', () => {
			vi.useFakeTimers();
			mockDataService.post.mockReturnValue(of({ done: true, poll: 1000 }));
			mockDataService.get.mockReturnValue(of({ done: true }));
			host.btn.set(makeButton({ action: 'api', url: '/start' }));
			fixture.detectChanges();

			fixture.nativeElement.querySelector('xiri-buttonstyle')?.click();
			vi.advanceTimersByTime(1000);

			expect(mockDataService.get).toHaveBeenCalledWith('/start');
		});

		it('should stop polling and handle the final response without poll', () => {
			vi.useFakeTimers();
			mockDataService.post.mockReturnValue(of({ done: true, poll: 2000, pollUrl: '/status' }));
			mockDataService.get.mockReturnValue(of({ done: true, goto: '/done-page' }));
			host.btn.set(makeButton({ action: 'api', url: '/start' }));
			fixture.detectChanges();

			fixture.nativeElement.querySelector('xiri-buttonstyle')?.click();
			vi.advanceTimersByTime(2000);

			expect(mockRouter.navigateByUrl).toHaveBeenCalledWith( '/done-page' );
			expect(host.lastResult!.done).toBe(true);

			const calls = mockDataService.get.mock.calls.length;
			vi.advanceTimersByTime(5000);
			expect(mockDataService.get.mock.calls.length).toBe(calls);
		});

		it('should show the server message in a snackbar when polling fails', () => {
			vi.useFakeTimers();
			mockDataService.post.mockReturnValue(of({ done: true, poll: 1000, pollUrl: '/status' }));
			mockDataService.get.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 503, error: { error: 'Job abgebrochen' } })));
			host.btn.set(makeButton({ action: 'api', url: '/start' }));
			fixture.detectChanges();

			fixture.nativeElement.querySelector('xiri-buttonstyle')?.click();
			vi.advanceTimersByTime(1000);

			expect(mockSnackbar.error).toHaveBeenCalledWith('Job abgebrochen');
			expect(host.lastResult!.done).toBe(true);
		});

		it('should start polling when a dialog result contains poll', () => {
			vi.useFakeTimers();
			const afterClosedSubject: AfterClosedSubject = new Subject();
			mockDialog.open.mockReturnValue({ afterClosed: () => afterClosedSubject.asObservable(), close: vi.fn() });
			mockDataService.get.mockReturnValue(of({ done: true }));
			host.btn.set(makeButton({ action: 'dialog', url: '/dlg' }));
			fixture.detectChanges();

			fixture.nativeElement.querySelector('xiri-buttonstyle')?.click();
			afterClosedSubject.next({ done: true, poll: 2000, pollUrl: '/status' });

			vi.advanceTimersByTime(2000);
			expect(mockDataService.get).toHaveBeenCalledWith('/status');
		});

		it('lässt laufendes Polling weiterlaufen, wenn ein weiterer Menü-Dialog abgebrochen wird', () => {
			vi.useFakeTimers();
			const dialogs: AfterClosedSubject[] = [new Subject(), new Subject(), new Subject()];
			let opened = 0;
			mockDialog.open.mockImplementation(() => ({ afterClosed: () => dialogs[opened++], close: vi.fn() }));
			mockDataService.get.mockReturnValue(of({ done: true, poll: 1000, pollUrl: '/status' }));
			const button = fixture.debugElement.query(By.directive(XiriButtonComponent)).componentInstance as XiriButtonComponent;
			const open = () => button.openMenuDialog(new MouseEvent('click'), { action: 'dialog', url: '/d' });

			open();
			dialogs[0].next({ done: true, poll: 1000, pollUrl: '/status' });
			open();
			dialogs[1].next(null);
			vi.advanceTimersByTime(2000);
			expect(mockDataService.get).toHaveBeenCalledTimes(2);

			// eine echte Antwort löst das Polling weiterhin ab
			open();
			dialogs[2].next({ done: true });
			vi.advanceTimersByTime(5000);
			expect(mockDataService.get).toHaveBeenCalledTimes(2);
		});

		it('should show backend-defined poll text in the button', () => {
			vi.useFakeTimers();
			mockDataService.post.mockReturnValue(of({ done: true, poll: 2000, pollUrl: '/status', text: 'läuft… 50 %' }));
			mockDataService.get.mockReturnValue(of({ done: true }));
			host.btn.set(makeButton({ action: 'api', url: '/start' }));
			fixture.detectChanges();

			fixture.nativeElement.querySelector('xiri-buttonstyle')?.click();
			fixture.detectChanges();

			const text = fixture.nativeElement.querySelector('.poll-countdown')?.textContent?.trim();
			expect(text).toBe('läuft… 50 %');
		});

		it('should stop polling on destroy', () => {
			vi.useFakeTimers();
			mockDataService.post.mockReturnValue(of({ done: true, poll: 2000, pollUrl: '/status' }));
			mockDataService.get.mockReturnValue(of({ done: true, poll: 2000, pollUrl: '/status' }));
			host.btn.set(makeButton({ action: 'api', url: '/start' }));
			fixture.detectChanges();

			fixture.nativeElement.querySelector('xiri-buttonstyle')?.click();
			fixture.destroy();

			const calls = mockDataService.get.mock.calls.length;
			vi.advanceTimersByTime(5000);
			expect(mockDataService.get.mock.calls.length).toBe(calls);
		});
	});

	describe('button patch', () => {
		it('should apply a backend button patch (text + disabled) from the response', () => {
			mockDataService.post.mockReturnValue(of({ done: true, button: { text: 'Erledigt', color: 'success', disabled: true } }));
			host.btn.set(makeButton({ action: 'api', url: '/start', text: 'Start' }));
			fixture.detectChanges();

			fixture.nativeElement.querySelector('xiri-buttonstyle')?.click();
			fixture.detectChanges();

			const btnEl = fixture.nativeElement.querySelector('xiri-buttonstyle button');
			expect(btnEl?.textContent?.trim()).toContain('Erledigt');
			expect(btnEl?.disabled).toBe(true);
		});

		it('should reset the button patch when the action is triggered again', () => {
			mockDataService.post.mockReturnValueOnce(of({ done: true, button: { text: 'Erledigt', color: 'success' } }));
			host.btn.set(makeButton({ action: 'api', url: '/start', text: 'Start' }));
			fixture.detectChanges();

			fixture.nativeElement.querySelector('xiri-buttonstyle')?.click();
			fixture.detectChanges();
			expect(fixture.nativeElement.querySelector('xiri-buttonstyle button')?.textContent?.trim()).toContain('Erledigt');

			// next call returns nothing special → override cleared, original label restored
			mockDataService.post.mockReturnValue(of({ done: true }));
			fixture.nativeElement.querySelector('xiri-buttonstyle button')?.click();
			fixture.detectChanges();
			expect(fixture.nativeElement.querySelector('xiri-buttonstyle button')?.textContent?.trim()).toContain('Start');
		});
	});

	describe('auto-load', () => {
		it('should auto-trigger the api action once on load when autoLoad is true', () => {
			mockDataService.post.mockReturnValue(of({}));
			host.filterData.set({ x: 1 });
			host.btn.set(makeButton({ action: 'api', url: '/auto', autoLoad: true }));
			fixture.detectChanges();

			expect(mockDataService.post).toHaveBeenCalledTimes(1);
			expect(mockDataService.post).toHaveBeenCalledWith('/auto', { x: 1 });
		});

		it('should not auto-trigger when autoLoad is not set', () => {
			mockDataService.post.mockReturnValue(of({}));
			host.filterData.set({ x: 1 });
			host.btn.set(makeButton({ action: 'api', url: '/manual' }));
			fixture.detectChanges();

			expect(mockDataService.post).not.toHaveBeenCalled();
		});

		it('should auto-trigger only once even when filterData changes afterwards', () => {
			mockDataService.post.mockReturnValue(of({}));
			host.filterData.set({ x: 1 });
			host.btn.set(makeButton({ action: 'api', url: '/auto', autoLoad: true }));
			fixture.detectChanges();

			host.filterData.set({ x: 2 });
			fixture.detectChanges();
			host.filterData.set({ x: 3 });
			fixture.detectChanges();

			expect(mockDataService.post).toHaveBeenCalledTimes(1);
		});

		it('should defer auto-trigger while disabled (filterData null) and fire once enabled', () => {
			mockDataService.post.mockReturnValue(of({}));
			host.filterData.set(null);
			host.btn.set(makeButton({ action: 'api', url: '/auto', autoLoad: true }));
			fixture.detectChanges();

			expect(mockDataService.post).not.toHaveBeenCalled();

			host.filterData.set({ x: 1 });
			fixture.detectChanges();

			expect(mockDataService.post).toHaveBeenCalledTimes(1);
			expect(mockDataService.post).toHaveBeenCalledWith('/auto', { x: 1 });
		});
	});

	it('lädt bei refresh:panel ohne umschließende Card die Seite neu statt zu warnen', () => {
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
		mockDataService.post.mockReturnValue(of({ done: true, refresh: 'panel' }));
		host.btn.set(makeButton({ action: 'api', url: '/lonely/save' }));
		fixture.detectChanges();

		fixture.nativeElement.querySelector('xiri-buttonstyle')?.click();

		expect(mockRouter.navigateByUrl).toHaveBeenCalledTimes(1);
		expect(mockRouter.navigateByUrl).toHaveBeenCalledWith( '/current' );
		expect(warn).not.toHaveBeenCalled();
		warn.mockRestore();
	});

	it('lädt bei refresh:panel aus einem Dialog ohne umschließende Card die Seite genau einmal neu', () => {
		const afterClosedSubject: AfterClosedSubject = new Subject();
		mockDialog.open.mockReturnValue({ afterClosed: () => afterClosedSubject.asObservable(), close: vi.fn() });
		host.btn.set(makeButton({ action: 'dialog', url: '/lonely/edit' }));
		fixture.detectChanges();

		fixture.nativeElement.querySelector('xiri-buttonstyle')?.click();
		afterClosedSubject.next({ done: true, refresh: 'panel' });
		afterClosedSubject.complete();

		expect(mockRouter.navigateByUrl).toHaveBeenCalledTimes(1);
		expect(mockRouter.navigateByUrl).toHaveBeenCalledWith( '/current' );
	});

	it('lädt bei refresh:table ohne umschließende Tabelle die Seite genau einmal neu', () => {
		mockDataService.post.mockReturnValue(of({ done: true, refresh: 'table' }));
		host.btn.set(makeButton({ action: 'api', url: '/lonely/save' }));
		fixture.detectChanges();

		fixture.nativeElement.querySelector('xiri-buttonstyle')?.click();

		expect(mockRouter.navigateByUrl).toHaveBeenCalledTimes(1);
		expect(mockRouter.navigateByUrl).toHaveBeenCalledWith( '/current' );
	});

	it('navigiert nicht, wenn der Dialog ohne Ergebnis geschlossen wird', () => {
		const afterClosedSubject: AfterClosedSubject = new Subject();
		mockDialog.open.mockReturnValue({ afterClosed: () => afterClosedSubject.asObservable(), close: vi.fn() });
		host.btn.set(makeButton({ action: 'dialog', url: '/lonely/edit' }));
		fixture.detectChanges();

		fixture.nativeElement.querySelector('xiri-buttonstyle')?.click();
		afterClosedSubject.next(null);
		afterClosedSubject.complete();

		expect(mockDialog.open).toHaveBeenCalledTimes(1);
		expect(mockRouter.navigateByUrl).not.toHaveBeenCalled();
	});
});

describe('XiriButtonComponent im Panel', () => {
	let fixture: ComponentFixture<TestHostComponent>;
	let host: TestHostComponent;
	let mockDataService: { post: ReturnType<typeof vi.fn>; get: ReturnType<typeof vi.fn>; postFileResponse: ReturnType<typeof vi.fn> };
	let mockDialog: { open: ReturnType<typeof vi.fn> };
	let mockRouter: { navigateByUrl: ReturnType<typeof vi.fn>; url: string };
	let panelHost: { reloadPanel: ReturnType<typeof vi.fn> };

	beforeEach(async () => {
		mockDataService = { post: vi.fn(), get: vi.fn(), postFileResponse: vi.fn() };
		mockDialog = { open: vi.fn() };
		mockRouter = { navigateByUrl: vi.fn().mockReturnValue(Promise.resolve(true)), url: '/current' };
		panelHost = { reloadPanel: vi.fn() };
		await TestBed.configureTestingModule({
			imports: [TestHostComponent],
			providers: [
				{ provide: XiriDataService, useValue: mockDataService },
				{ provide: XiriDownloadService, useValue: { download: vi.fn(), openTab: vi.fn() } },
				{ provide: MatDialog, useValue: mockDialog },
				{ provide: Router, useValue: mockRouter },
				{ provide: Location, useValue: { back: vi.fn() } },
				{ provide: ActivatedRoute, useValue: {} },
				{ provide: XIRI_PANEL_HOST, useValue: panelHost },
			],
		}).compileComponents();
		fixture = TestBed.createComponent(TestHostComponent);
		host = fixture.componentInstance;
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	it('ruft reloadPanel des Hosts bei refresh:panel aus einer Api-Aktion', () => {
		mockDataService.post.mockReturnValue(of({ done: true, refresh: 'panel' }));
		host.btn.set(makeButton({ action: 'api', url: '/panel/save' }));
		fixture.detectChanges();

		fixture.nativeElement.querySelector('xiri-buttonstyle')?.click();

		expect(panelHost.reloadPanel).toHaveBeenCalledTimes(1);
		expect(mockRouter.navigateByUrl).not.toHaveBeenCalled();
	});

	it('ruft reloadPanel, wenn ein Dialog mit refresh:panel schließt', () => {
		const afterClosed: AfterClosedSubject = new Subject();
		mockDialog.open.mockReturnValue({ afterClosed: () => afterClosed.asObservable(), close: vi.fn() });
		host.btn.set(makeButton({ action: 'dialog', url: '/panel/edit' }));
		fixture.detectChanges();

		fixture.nativeElement.querySelector('xiri-buttonstyle')?.click();
		expect(panelHost.reloadPanel).not.toHaveBeenCalled();

		afterClosed.next({ done: true, refresh: 'panel' });
		afterClosed.complete();

		expect(panelHost.reloadPanel).toHaveBeenCalledTimes(1);
	});

	it('ruft reloadPanel erst mit dem letzten Poll-Tick', () => {
		vi.useFakeTimers();
		mockDataService.post.mockReturnValue(of({ done: true, poll: 100, pollUrl: '/panel/status' }));
		mockDataService.get.mockReturnValue(of({ done: true, refresh: 'panel' }));
		host.btn.set(makeButton({ action: 'api', url: '/panel/start' }));
		fixture.detectChanges();

		fixture.nativeElement.querySelector('xiri-buttonstyle')?.click();
		expect(panelHost.reloadPanel).not.toHaveBeenCalled();

		vi.advanceTimersByTime(150);
		expect(mockDataService.get).toHaveBeenCalledWith('/panel/status');
		expect(panelHost.reloadPanel).toHaveBeenCalledTimes(1);
	});
});

// Echter Router statt Mock: Nur RouterLink selbst entscheidet, ob ein Klick SPA-Routing wird oder beim Browser bleibt.
describe('XiriButtonComponent link target (echter RouterLink)', () => {
	let fixture: ComponentFixture<TestHostComponent>;
	let host: TestHostComponent;

	beforeEach(async () => {
		await TestBed.configureTestingModule({
			imports: [TestHostComponent],
			providers: [
				provideRouter([]),
				{ provide: XiriDataService, useValue: {} },
				{ provide: XiriDownloadService, useValue: {} },
				{ provide: MatDialog, useValue: {} },
			],
		}).compileComponents();
		fixture = TestBed.createComponent(TestHostComponent);
		host = fixture.componentInstance;
	});

	function click(a: HTMLAnchorElement): MouseEvent {
		const event = new MouseEvent('click', { cancelable: true, bubbles: true, button: 0 });
		a.dispatchEvent(event);
		return event;
	}

	it('überlässt den Klick bei target _blank dem Browser', () => {
		host.btn.set(makeButton({ action: 'link', url: '/ziel', target: '_blank' }));
		fixture.detectChanges();
		const a: HTMLAnchorElement = fixture.nativeElement.querySelector('a');
		expect(a.getAttribute('target')).toBe('_blank');
		expect(a.getAttribute('href')).toContain('/ziel');
		const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl');
		expect(click(a).defaultPrevented).toBe(false);
		expect(navigate).not.toHaveBeenCalled();
	});

	it('routet ohne target weiter per SPA', () => {
		host.btn.set(makeButton({ action: 'link', url: '/ziel' }));
		fixture.detectChanges();
		const a: HTMLAnchorElement = fixture.nativeElement.querySelector('a');
		expect(a.hasAttribute('target')).toBe(false);
		const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
		expect(click(a).defaultPrevented).toBe(true);
		expect(navigate).toHaveBeenCalled();
	});

	// Clicks land where a user hits: on the inner <button> or, under a disabled one
	// (pointer-events: none), on the inline <xiri-buttonstyle> host.
	describe.each(['xiri-buttonstyle', 'xiri-buttonstyle button'])('Klick auf %s', (target) => {
		it('navigiert bei aktivem Link-Button', () => {
			host.btn.set(makeButton({ action: 'link', url: '/ziel', hint: 'Hinweis' }));
			fixture.detectChanges();
			const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
			fixture.nativeElement.querySelector(target).click();
			expect(navigate).toHaveBeenCalled();
		});

		it('navigiert bei deaktiviertem Link-Button nicht', () => {
			host.btn.set(makeButton({ action: 'link', url: '/ziel', hint: 'Gesperrt' }));
			host.disabled.set(true);
			fixture.detectChanges();
			const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
			fixture.nativeElement.querySelector(target).click();
			expect(navigate).not.toHaveBeenCalled();
		});
	});
});
