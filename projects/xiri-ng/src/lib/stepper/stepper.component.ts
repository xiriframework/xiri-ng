import {
	Component,
	DestroyRef,
	inject,
	input,
	OnInit,
	signal,
	viewChild,
	WritableSignal
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { XiriButton } from "../button/button.component";
import { BreakpointObserver, Breakpoints } from "@angular/cdk/layout";
import { map, Observable, Subscription } from "rxjs";
import { MatStep, MatStepper } from "@angular/material/stepper";
import { XiriDataService } from "../services/data.service";
import { Location } from "@angular/common";
import { Router } from "@angular/router";
import { StepperSelectionEvent } from "@angular/cdk/stepper";
import { XiriFormField } from "../formfields/field.interface";
import { XiriDoneComponent } from '../done/done.component';
import { XiriButtonstyleComponent } from '../buttonstyle/buttonstyle.component';
import { XiriErrorComponent } from '../error/error.component';
import { XiriFormFieldsComponent } from '../formfields/form-fields.component';
import { MatProgressSpinner } from '@angular/material/progress-spinner';
import { HttpErrorResponse } from '@angular/common/http';
import { parseHttpError } from '../services/error.util';

import { formState } from '../formfields/form-state';
export interface XiriStepperSettings {
	url?: string
	steps: XiriStepperStep[]
}

export interface XiriStepperStep {
	url?: string
	title: string
	fields: XiriFormField[]
	data?: Record<string, unknown>
	extra?: Record<string, unknown>
	buttons: XiriButton[]
}

// Event emitted by xiri-form-fields (carries the underlying FormGroup, exposing valid/value/pristine).
export interface XiriStepperFormChangeEvent {
	valid: boolean
	// true, wenn alle Controls disabled sind — dann ist valid false, ohne dass etwas ungültig wäre.
	disabled?: boolean
	value: Record<string, unknown> | null
	pristine?: boolean
}

// Backend response to a step check (next step definition, step jump or final goto).
export interface XiriStepperResponse {
	step?: number
	fields?: XiriFormField[]
	buttons?: XiriButton[]
	url?: string
	goto?: string
	[ key: string ]: unknown
}

interface StepState {
	url?: string
	title: string
	completed: WritableSignal<boolean>
	check: WritableSignal<boolean>
	valid: WritableSignal<boolean>
	load: WritableSignal<boolean>
	gotonext: WritableSignal<boolean>
	errorMsg: WritableSignal<string | null>
	fields: WritableSignal<XiriFormField[]>
	buttons: WritableSignal<XiriButton[]>
	data?: Record<string, unknown>
	extra?: Record<string, unknown>
}


@Component( {
	            selector: 'xiri-stepper',
	            templateUrl: './stepper.component.html',
	            styleUrl: './stepper.component.scss',
	            imports: [ MatStepper,
	                       MatStep,
	                       MatProgressSpinner,
	                       XiriFormFieldsComponent,
	                       XiriErrorComponent,
	                       XiriButtonstyleComponent,
	                       XiriDoneComponent ]
            } )
export class XiriStepperComponent implements OnInit {

	private dataService: XiriDataService = inject( XiriDataService );
	private location: Location = inject( Location );
	private router: Router = inject( Router );
	private destroyRef = inject( DestroyRef );
	private breakpointObserver = inject( BreakpointObserver );

	settings = input.required<XiriStepperSettings>();

	// Auf Phone (XSmall) vertikal, damit die Schrittbezeichnungen nicht abgeschnitten werden.
	orientation = toSignal(
		this.breakpointObserver.observe( Breakpoints.XSmall ).pipe(
			map( result => result.matches ? 'vertical' : 'horizontal' as const )
		),
		{ initialValue: 'horizontal' as const }
	);

	public done = signal( false );
	private calls: Subscription[] = [];

	stepper = viewChild.required<MatStepper>( MatStepper );

	public steps = signal<StepState[]>( [] );


	ngOnInit(): void {
		const steps: StepState[] = [];
		for ( let i = 0; i != this.settings().steps.length; i++ ) {
			const step = this.settings().steps[ i ];

			steps.push( {
				url: step.url,
				title: step.title,
				completed: signal( false ),
				check: signal( false ),
				valid: signal( false ),
				load: signal( i > 0 ),
				gotonext: signal( false ),
				errorMsg: signal( null ),
				fields: signal<XiriFormField[]>( step.fields ),
				buttons: signal<XiriButton[]>( step.buttons ),
				data: step.data,
				extra: step.extra
			} );
		}
		this.steps.set( steps );
	}

	stepChanged( $event: StepperSelectionEvent ) {
		const step = this.steps()[ $event.selectedIndex ];

		if ( step.gotonext() ) {
			setTimeout( () => {
				this.stepper().next();
			}, 10 );
		}
	}

	formChanged( step: StepState, event: XiriStepperFormChangeEvent, i: number ) {

		const { valid, value } = formState( event );
		if ( valid )
			step.data = value as Record<string, unknown>;
		if ( !event.pristine ) {
			step.completed.set( false );
			const steps = this.steps();
			for ( let x = i + 1; x < steps.length; x++ ) {
				steps[ x ].completed.set( false );
				steps[ x ].load.set( true );
				steps[ x ].gotonext.set( false );
			}
		}

		step.valid.set( valid );
	}

	clickButton( button: XiriButton ): void {

		if ( button.action == 'back' )
			this.location.back();
		else if ( button.action == 'prev' ) {
			this.calls.forEach( c => c.unsubscribe() );
			this.calls = [];
			// Der abgebrochene Request meldet sich nicht mehr, der Schritt bliebe sonst gesperrt.
			this.steps().forEach( s => s.check.set( false ) );

			if ( this.stepper().selectedIndex != 0 ) {
				for ( let i = this.stepper().selectedIndex - 1; i != 0; i-- ) {
					if ( this.steps()[ i ].gotonext() )
						continue;

					this.stepper().selectedIndex = i;
					return;
				}

				this.stepper().selectedIndex = 0;
			} else
				this.location.back();
		} else if ( button.action == 'next' ) {
			const step = this.steps()[ this.stepper().selectedIndex ];
			if ( step.valid() && !step.check() )
				this.checkStep( this.stepper().selectedIndex );
		}
		else if ( button.action == 'get' ) {
			//
		} else if ( button.action == 'post' ) {
			//
		}
	}

	private checkStep( current: number ) {
		const steps = this.steps();
		const stepCurrent = steps[ current ];
		let stepNext: StepState | null = null;
		let needLoad: boolean;

		if ( current + 1 < steps.length ) {
			stepNext = steps[ current + 1 ];
			needLoad = stepNext.load();
		} else {
			needLoad = true;
		}

		if ( !needLoad ) {
			this.stepper().next();
			return;
		}

		stepCurrent.check.set( true );
		stepCurrent.errorMsg.set( null );

		const x = this.sendStep( current ).pipe( takeUntilDestroyed( this.destroyRef ) ).subscribe(
			{
				next: ( res: XiriStepperResponse | null ) => {

					if ( res == null ) {
						this.showError( stepCurrent, null );
						return;
					}

					// Nur vorwärts; steps.length heißt fertig (goto).
					if ( res.step && ( res.step <= current || res.step > steps.length ) ) {
						console.error( 'xiri-stepper: invalid step in response', res.step );
						this.showError( stepCurrent, null );
						return;
					}

					if ( res.step && res.step != current + 1 ) {

						for ( let i = current + 1; i != res.step; i++ ) {
							steps[ i ].completed.set( true );
							steps[ i ].gotonext.set( true );
							steps[ i ].load.set( false );
						}

						stepNext = steps[ res.step ];
					}

					if ( stepNext ) {
						if ( res.fields )
							stepNext.fields.set( res.fields );
						if ( res.buttons )
							stepNext.buttons.set( res.buttons );
						if ( res.url )
							stepNext.url = res.url;
						stepNext.load.set( false );
						stepNext.gotonext.set( false );
					}

					stepCurrent.check.set( false );
					stepCurrent.completed.set( true );

					if ( res.step && stepNext ) {
						const nextIndex = res.step;
						setTimeout( () => {
							this.stepper().selectedIndex = nextIndex;
						}, 0 )
					} else if ( res.goto ) {
						const goto = res.goto;
						this.done.set( true );
						setTimeout( () => {
							this.router.navigateByUrl( goto ).then();
						}, 1000 );
					}
				},
				error: ( err ) => {
					this.showError( stepCurrent, err );
				}
			} );

		this.calls.push( x );
	}

	private showError( stepCurrent: StepState, err: HttpErrorResponse | null ) {

		stepCurrent.errorMsg.set( err == null ? 'Unknown error' : parseHttpError( err ) );

		stepCurrent.check.set( false );
		stepCurrent.completed.set( false );
	}

	private sendStep( i: number ): Observable<XiriStepperResponse | null> {
		const steps = this.steps();
		let data: Record<string, unknown> = {};
		const step = steps[ i ];

		for ( let x = 0; x <= i; x++ )
			data = { ...data, ...steps[ x ].data };

		if ( step.extra )
			data = { ...data, ...step.extra };

		const url = step.url ? step.url : ( this.settings().url ?? '' );
		return this.dataService.post( url, data ) as Observable<XiriStepperResponse | null>;
	}

}
