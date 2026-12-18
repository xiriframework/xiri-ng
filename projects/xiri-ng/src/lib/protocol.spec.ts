import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { HttpClient, HttpErrorResponse, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { XIRI_PROTOCOL_VERSION, xiriProtocolInterceptor } from './protocol';

// Gemerkte Werte sind modulweit: jeder Test nutzt eigene Protokollnummern.
describe( 'xiriProtocolInterceptor', () => {
	let http: HttpClient;
	let backend: HttpTestingController;
	let warn: ReturnType<typeof vi.spyOn>;

	beforeEach( () => {
		TestBed.configureTestingModule( {
			providers: [ provideHttpClient( withInterceptors( [ xiriProtocolInterceptor ] ) ), provideHttpClientTesting() ],
		} );
		http = TestBed.inject( HttpClient );
		backend = TestBed.inject( HttpTestingController );
		warn = vi.spyOn( console, 'warn' ).mockImplementation( () => undefined );
	} );

	afterEach( () => {
		backend.verify();
		vi.restoreAllMocks();
	} );

	const call = ( protocol?: string, body: object = {} ): unknown => {
		let result: unknown;
		http.get( '/api/x' ).subscribe( r => result = r );
		backend.expectOne( '/api/x' ).flush( body, { headers: protocol === undefined ? {} : { 'X-Xiri-Protocol': protocol } } );
		return result;
	};

	it( 'warnt einmal bei abweichendem Protokoll', () => {
		call( '2' );
		call( '2' );
		expect( warn ).toHaveBeenCalledTimes( 1 );
		expect( warn ).toHaveBeenCalledWith( `xiri: Backend spricht Protokoll 2, xiri-ng erwartet ${ XIRI_PROTOCOL_VERSION }` );
	} );

	it( 'warnt bei jedem weiteren abweichenden Wert erneut', () => {
		call( '3' );
		call( '4' );
		expect( warn ).toHaveBeenCalledTimes( 2 );
	} );

	it( 'still bei passendem Protokoll und ohne Header', () => {
		call( String( XIRI_PROTOCOL_VERSION ) );
		call();
		expect( warn ).not.toHaveBeenCalled();
	} );

	it( 'Body unverändert', () => {
		expect( call( '5', [ { type: 'stat' } ] ) ).toEqual( [ { type: 'stat' } ] );
	} );

	it( 'Fehler unverändert', () => {
		let error: unknown;
		http.get( '/api/x' ).subscribe( { error: e => error = e } );
		backend.expectOne( '/api/x' ).flush( { error: 'kaputt' }, { status: 500, statusText: 'Server Error' } );
		expect( ( error as HttpErrorResponse ).error ).toEqual( { error: 'kaputt' } );
	} );
} );
