import { Component, DestroyRef, inject, input, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subject } from "rxjs";
import { UntypedFormGroup } from '@angular/forms';
import { Location } from '@angular/common';
import { XiriButton } from "../button/button.component";
import { XiriFormService, XiriFormServiceData, XiriFormServiceError } from "../services/form.service";
import { XiriButtonstyleComponent } from '../buttonstyle/buttonstyle.component';
import { XiriDoneComponent } from '../done/done.component';
import { XiriErrorComponent } from '../error/error.component';
import { XiriFormFieldsComponent } from '../formfields/form-fields.component';
import { MatProgressSpinner } from '@angular/material/progress-spinner';
import { CdkTrapFocus } from '@angular/cdk/a11y';
import { XiriFormField } from "../formfields/field.interface";

import { formState } from '../formfields/form-state';
export interface XiriFormSettings {
	load?: boolean
	url: string
	fields?: XiriFormField[]
	buttons?: XiriButton[]
	header?: string
}

@Component( {
	            selector: 'xiri-form',
	            templateUrl: './form.component.html',
	            styleUrl: './form.component.scss',
	            imports: [ CdkTrapFocus,
	                       MatProgressSpinner,
	                       XiriFormFieldsComponent,
	                       XiriErrorComponent,
	                       XiriDoneComponent,
	                       XiriButtonstyleComponent ]
            } )
export class XiriFormComponent implements OnInit {

	settings = input.required<XiriFormSettings>();

	private location = inject( Location );
	private formService = inject( XiriFormService );
	private destroyRef = inject( DestroyRef );

	public formFields = signal<XiriFormField[] | null>( null );
	public loading = signal<boolean>( true );
	public loadingButton = signal<XiriButton | null>( null );
	public done = signal<boolean>( false );
	public error = signal<string>( '' );
	// Validierungsfehler pro Feld-ID aus einer 400-Antwort, geht als serverErrors an xiri-form-fields.
	public fieldErrors = signal<Record<string, string> | null>( null );

	private url!: string;
	public buttons: XiriButton[] = [];
	private extra = {};
	private formValues: object | null | undefined = null;
	public formValid = true;
	public checkSubject: Subject<void> = new Subject<void>();
	
	
	ngOnInit(): void {
		
		this.url = this.settings().url;
		
		if ( this.settings().load ) {
			this.send( null );
		} else
			this.loadData( this.formService.parse( this.settings() ) );
	}
	
	private send( data: object | null | undefined ) {
		
		this.loading.set( true );
		this.error.set( '' );
		this.fieldErrors.set( null );
		
		this.formService.get( this.url, data, this.extra ).pipe( takeUntilDestroyed( this.destroyRef ) ).subscribe(
			{
				next: ( res: XiriFormServiceData ) => {
					this.loadData( res );
				},
				error: ( err: XiriFormServiceError ) => {
					this.loading.set( false );
					this.loadingButton.set( null );
					this.fieldErrors.set( err.fields ?? null );
					// Banner immer zeigen: Fehler an unbekannten/unsichtbaren Feldern hätten sonst keine Anzeige.
					this.error.set( err.error ?? 'Unknown Error' );
					
					if ( this.buttons.length == 0 ) {
						this.buttons = [ {
							text: 'Close',
							action: 'close',
							type: 'raised',
						} ];
					}
				}
			} );
	}

	private loadData( res: XiriFormServiceData ): void {
		
		if ( res.buttons ) {
			if ( res.url )
				this.url = res.url;
			this.buttons = res.buttons;
			this.extra = res.extra ?? {};
			this.formFields.set( res.fields ?? null );
		} else if ( res.done ) {
			this.done.set( true );
			this.formFields.set( null );
			this.buttons = [];
			res.done.pipe( takeUntilDestroyed( this.destroyRef ) ).subscribe();
		}
		
		this.loading.set( false );
		this.loadingButton.set( null );
	}
	
	clickButton( button: XiriButton ): void {

		if ( button.action == 'back' )
			this.location.back();
		else if ( button.action == 'get' ) {
			this.url = button.url as string;
			this.loadingButton.set( button );
			this.startSend( null );
		} else if ( button.action == 'post' ) {
			this.url = button.url as string;
			this.loadingButton.set( button );
			this.startSend( button.data );
		} else if ( button.action == 'debug' ) {
			this.checkSubject.next();
		} else if ( button.action == 'simulate' ) {
			if ( this.formValid ) {
				this.loadingButton.set( button );
				this.loading.set( true );
				this.error.set( '' );
				setTimeout( () => {
					this.loadData( this.formService.parse( {
						                                       done: true,
					                                       } ) );
				}, 5000 );
			} else
				this.checkSubject.next();


		} else {
			if ( this.loading() )
				return;

			this.loadingButton.set( button );
			this.startSend( this.formValues );
		}
	}
	
	private startSend( data: object | null | undefined ): void {
		
		setTimeout( () => {
			if ( this.formValid )
				this.send( data );
			else {
				this.loadingButton.set( null );
				this.checkSubject.next();
			}
		}, 10 );
	}
	
	public formChanged( event: UntypedFormGroup ) {

		const state = formState( event );
		this.formValid = state.valid;
		this.formValues = state.value;
		
		// data = { ...data, ...this.extra }
		// this.events.push( '' + this.formValid + ' => ' + JSON.stringify( event.value ) );
	}
	
}
