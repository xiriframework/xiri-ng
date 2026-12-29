import { Component, computed, DestroyRef, effect, inject, input, OnDestroy, output, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { XiriDialogComponent } from "../dialog/dialog.component";
import { XiriColor } from '../types/color.type';
import { MatDialog, MatDialogRef } from "@angular/material/dialog";
import { XiriDataService } from "../services/data.service";
import { RouterLink } from "@angular/router";
import { Location } from "@angular/common";
import { XiriButtonstyleComponent } from "../buttonstyle/buttonstyle.component";
import { XiriDownloadService } from "../services/download.service";
import { XiriSnackbarService } from "../services/snackbar.service";
import { parseHttpError } from "../services/error.util";
import { HttpErrorResponse } from "@angular/common/http";
import { XiriResponseHandlerService, XIRI_PANEL_HOST, XIRI_TABLE_HOST } from '../services/response-handler.service';
import { MatMenu, MatMenuItem, MatMenuTrigger } from "@angular/material/menu";
import { MatIcon } from "@angular/material/icon";
import { MatIconButton } from "@angular/material/button";
import { MatTooltip } from "@angular/material/tooltip";
import { XiriUrlPipe } from "../pipes/url.pipe";


export interface XiriButton {
	text: string
	type: string
	action: string
	
	default?: boolean
	url?: string
	hide?: boolean
	color?: XiriColor
	icon?: string
	iconColor?: XiriColor
	fontIcon?: string
	fontSet?: string
	class?: string
	hint?: string
	tabIndex?: number
	inline?: boolean
	disabled?: boolean
	// When true, the button triggers its action automatically once on load,
	// as soon as it is no longer disabled (i.e. filter is valid/present).
	autoLoad?: boolean

	data?: Record<string, unknown>
	// Link target for actions "link" and "href" (RouterLink leaves a non-_self target to the browser).
	// For action "download", "_blank" displays the file in a new tab instead of saving it — needs a
	// Content-Type the browser can render (e.g. application/pdf).
	target?: string
	loading?: boolean
	filename?: string

	// Table select buttons and bulk actions: active only while the selected count is within
	// [selectMin, selectMax]; missing or 0 means no limit on that side.
	selectMin?: number
	selectMax?: number

	// send btns
	check?: string[]
	send?: string[]

	// menu items (for action "menu")
	menuItems?: { action: string, url?: string, icon?: string, color?: string, text?: string, data?: Record<string, unknown> }[]
}

export interface XiriButtonResult {
	button: XiriButton
	result: unknown
	done: boolean
	loading: boolean
}

// Backend response handled by the button (api result, dialog afterClosed result or poll tick).
export interface XiriButtonResponse {
	poll?: number
	pollUrl?: string
	text?: string
	button?: Partial<XiriButton>
	[ key: string ]: unknown
}


@Component( {
	            selector: 'xiri-button',
	            templateUrl: './button.component.html',
	            styleUrl: './button.component.scss',
	            imports: [
		            XiriButtonstyleComponent,
		            RouterLink,
		            MatMenu, MatMenuItem, MatMenuTrigger,
		            MatIcon, MatIconButton, MatTooltip,
	            XiriUrlPipe
	            ],
            } )
export class XiriButtonComponent implements OnDestroy {
	button = input.required<XiriButton>();
	disabled = input<boolean>( false );
	filterData = input<Record<string, unknown> | null | undefined>( undefined );
	url = input<string | undefined>( undefined );
	
	// 		if ( JSON.stringify( this._filterData ) === JSON.stringify( values ) )
	// 			return;
	
	result = output<XiriButtonResult>();
	
	private dialogRef?: MatDialogRef<XiriDialogComponent> = undefined;
	private destroyRef = inject( DestroyRef );
	protected loading = signal<boolean>( false );
	// Guards the one-shot auto-load trigger (see constructor) so it fires only once.
	private _autoTriggered = false;

	// Self-polling: when a processed response (api result or dialog afterClosed) contains a
	// "poll" interval (ms), the button keeps GET-polling "pollUrl" until a response without
	// "poll" arrives, showing a countdown inside the button.
	private pollTimer?: ReturnType<typeof setTimeout>;
	private countdownTimer?: ReturnType<typeof setInterval>;
	protected polling = signal<{ intervalMs: number; nextAt: number; url: string; text?: string } | null>( null );
	private _now = signal<number>( Date.now() );
	protected countdown = computed<number>( () => {
		const p = this.polling();
		if ( !p )
			return 0;
		const secs = Math.ceil( ( p.nextAt - this._now() ) / 1000 );
		return secs > 0 ? secs : 0;
	} );
	// Optional backend-defined label shown in the button while polling (overrides the countdown).
	protected pollText = computed<string>( () => this.polling()?.text ?? '' );

	// Backend-driven overrides applied to the button via a "button" patch in a response
	// (text, color, icon, type, hint, disabled). Persists until the next action starts.
	private buttonOverride = signal<Partial<XiriButton> | null>( null );
	protected displayButton = computed<XiriButton>( () => {
		const o = this.buttonOverride();
		return o ? { ...this.button(), ...o } : this.button();
	} );
	// link/href: the enclosing <a> is the tab stop, so the inner button must not be a second one.
	protected linkButton = computed<XiriButton>( () => ( { ...this.displayButton(), tabIndex: -1 } ) );
	
	private dataService = inject( XiriDataService );
	private location = inject( Location );
	private dialog = inject( MatDialog );
	private downloadService = inject( XiriDownloadService );
	private snackbar = inject( XiriSnackbarService );
	private responseHandler = inject( XiriResponseHandlerService );
	// Nächstgelegene Card; null außerhalb einer Card. Ziel für refresh:'panel'.
	private panelHost = inject( XIRI_PANEL_HOST, { optional: true } );
	// Umschließende Tabelle (Kopf-Buttons, Empty-State); null außerhalb. Ziel für refresh:'table' und table:'update'.
	private tableHost = inject( XIRI_TABLE_HOST, { optional: true } );
	
	_disabled = computed( () => {
		
		if ( this.filterData() === null )
			return true;
		else if ( this.displayButton().disabled )
			return true;
		else if ( this.loading() )
			return true;

		return this.disabled();
	} );
	
	_url = computed( () => {
		if ( this.url() )
			return this.url();
		return this.displayButton().url;
	} );

	constructor() {
		// Auto-load: when the button opts in via autoLoad, run its action once as soon
		// as it becomes enabled (filter valid/present). Subsequent filter changes do not
		// re-trigger it — only the initial load is automatic.
		effect( () => {
			this.filterData(); // track filter changes so the effect re-evaluates
			// A hidden button is not rendered, so it must not fire its action either.
			if ( this.button().autoLoad && !this.displayButton().hide && !this._autoTriggered && !this._disabled() ) {
				this._autoTriggered = true;
				this.runAction();
			}
		} );
	}

	clicked( event: MouseEvent ) {
		event.stopPropagation();
		this.runAction();
	}

	private runAction() {

		if ( this._disabled() ) {
			this.result.emit( {
				                  button: this.button(),
				                  result: null,
				                  done: false,
				                  loading: false,
			                  } );
			return;
		}
		
		switch ( this.button().action ) {
			case 'link':
			case 'href':
			case 'close':
			case 'return':
				this.result.emit( {
					                  button: this.button(),
					                  result: null,
					                  done: true,
					                  loading: false,
				                  } );
				break;
			case 'dialog':
				this.actionDialog();
				break;
			case 'api':
				this.actionApi();
				break;
			case 'download':
				this.actionDownload();
				break;
			case 'back':
				this.location.back();
				break;
			case 'debug':
			case 'simulate':
				this.result.emit( {
					                  button: this.button(),
					                  result: true,
					                  done: true,
					                  loading: false,
				                  } );
				break;
			default:
				console.log( "xiri-button unknown action", this.button().action );
		}
	}
	
	private actionDialog( dialogData?: Record<string, unknown> ) {

		let data: Record<string, unknown>;
		if ( dialogData ) {
			data = dialogData;
		} else {
			data = Object.assign( {}, this.button() ) as unknown as Record<string, unknown>;
			data['type'] = 'load';
		}
		data['filter'] = this.filterData();

		this.buttonOverride.set( null );
		this.loading.set( true );

		this.dialogRef = this.dialog.open( XiriDialogComponent, {
			data: data,
		} );

		this.dialogRef.afterClosed().pipe( takeUntilDestroyed( this.destroyRef ) ).subscribe( result => {
			// Menü: ein abgebrochener Dialog darf das Polling eines früheren Eintrags nicht beenden.
			if ( !result && this.polling() )
				return;
			this.processResult( result );
		} );
	}

	openMenuDialog( event: MouseEvent, item: Record<string, unknown> ) {
		event.stopPropagation();
		const data = Object.assign( {}, item ) as Record<string, unknown>;
		data['type'] = 'load';
		this.actionDialog( data );
	}
	
	private actionApi() {

		const data = { ...this.filterData(), ...this.button().data };
		this.buttonOverride.set( null );
		this.loading.set( true );
		
		this.result.emit( {
			                  button: this.button(),
			                  result: null,
			                  done: false,
			                  loading: true,
		                  } );
		
		this.dataService.post( this.button().url ?? '', data )
			.pipe( takeUntilDestroyed( this.destroyRef ) )
			.subscribe( {
				            next: ( result: unknown ) => {
						            this.processResult( result as XiriButtonResponse );
					            },
					            error: ( err: unknown ) => {
						            this.snackbar.error( parseHttpError( err as HttpErrorResponse ) );
						            this.result.emit( {
							                              button: this.button(),
							                              result: null,
							                              done: true,
							                              loading: false,
						                              } );
						            this.loading.set( false );
					            }
				            } );
	}

	// Decides what to do with a response (api result or dialog afterClosed result):
	// poll present → keep polling; otherwise → final handling (snackbar/refresh/goto + emit).
	private processResult( result: XiriButtonResponse | null ) {
		if ( result && result.button )
			this.buttonOverride.set( { ...( this.buttonOverride() ?? {} ), ...result.button } );
		if ( result && result.poll && result.poll > 0 ) {
			this.startPolling( result.pollUrl || this.button().url || '', result.poll, result.text );
			return;
		}
		this.stopPolling();
		const tableHost = this.tableHost;
		this.responseHandler.handle( result, {
			onTableRefresh: tableHost ? () => tableHost.refreshTable() : undefined,
			onTableUpdate:  tableHost ? ( id, field, content ) => tableHost.onTableUpdate( id, field, content ) : undefined,
			onPanelRefresh: () => this.refreshPanel(),
		} );
		this.result.emit( {
			                  button: this.button(),
			                  result: result,
			                  done: true,
			                  loading: false,
		                  } );
	}

	// Ohne umschließende Card: wie eine Card ohne url → Page-Reload.
	private refreshPanel() {
		if ( this.panelHost )
			this.panelHost.reloadPanel();
		else
			this.responseHandler.handle( { refresh: 'page' } );
	}

	private startPolling( url: string, intervalMs: number, text?: string ) {
		this.cancelPollTimers();
		const now = Date.now();
		this.polling.set( { intervalMs, nextAt: now + intervalMs, url, text } );
		this._now.set( now );
		this.loading.set( true );
		this.pollTimer = setTimeout( () => {
			this.pollTimer = undefined;
			this.pollTick( url );
		}, intervalMs );
		this.countdownTimer = setInterval( () => this._now.set( Date.now() ), 1000 );
	}

	private pollTick( url: string ) {
		this.dataService.get( url )
			.pipe( takeUntilDestroyed( this.destroyRef ) )
			.subscribe( {
				            next: ( res: unknown ) => this.processResult( res as XiriButtonResponse ),
				            error: ( err: unknown ) => {
						            this.snackbar.error( parseHttpError( err as HttpErrorResponse ) );
						            this.stopPolling();
						            this.result.emit( {
							                              button: this.button(),
							                              result: null,
							                              done: true,
							                              loading: false,
						                              } );
					            }
			            } );
	}

	private cancelPollTimers() {
		if ( this.pollTimer ) {
			clearTimeout( this.pollTimer );
			this.pollTimer = undefined;
		}
		if ( this.countdownTimer ) {
			clearInterval( this.countdownTimer );
			this.countdownTimer = undefined;
		}
	}

	private stopPolling() {
		this.cancelPollTimers();
		this.polling.set( null );
		this.loading.set( false );
	}

	private actionDownload() {

		const data = { ...this.filterData(), ...this.button().data };
		this.loading.set( true );

		// Must happen before the request: openTab() needs the click's user activation.
		// Without one (e.g. autoLoad) it returns null and the file is saved instead.
		const tab = this.button().target === '_blank' ? this.downloadService.openTab() : null;

		this.dataService.postFileResponse( this._url() ?? '', data )
			.pipe( takeUntilDestroyed( this.destroyRef ) )
			.subscribe(
					{
						next: ( result ) => {

							// Ohne filename ergänzt download() die Endung aus dem Content-Type.
							const btn = this.button();
							this.downloadService.download( result, btn.filename ?? btn.text ?? 'Download', tab );

							this.result.emit( {
								                  button: this.button(),
								                  result: result,
								                  done: true,
								                  loading: false,
							                  } );
							this.loading.set( false );
						},
						error: ( err: unknown ) => {
							this.snackbar.error( parseHttpError( err as HttpErrorResponse ) );
							tab?.close();
							this.result.emit( {
								                  button: this.button(),
								                  result: null,
								                  done: true,
								                  loading: false,
							                  } );
							this.loading.set( false );
						}
					} );
	}

	ngOnDestroy(): void {
		this.stopPolling();
		if ( this.dialogRef ) {
			this.dialogRef.close( null );
		}
	}
}
