import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NavigationEnd, provideRouter, Router, withRouterConfig } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { XiriResponseHandlerService } from './response-handler.service';


@Component( { template: '' } )
class EmptyRouteComponent {}

// Echter Router wie in der App (onSameUrlNavigation: 'reload', siehe setup.md): Ein gemockter Router fängt nicht,
// dass navigate( [ url ] ) Query und Fragment als Teil eines Pfadsegments kodiert.
describe( 'XiriResponseHandlerService', () => {
	let service: XiriResponseHandlerService;
	let router: Router;
	let harness: RouterTestingHarness;
	let navigations: string[];

	beforeEach( async () => {
		TestBed.configureTestingModule( {
			providers: [ provideRouter( [ { path: '**', component: EmptyRouteComponent } ],
				withRouterConfig( { onSameUrlNavigation: 'reload' } ) ) ],
		} );
		harness = await RouterTestingHarness.create( '/current?a=1#x' );
		router = TestBed.inject( Router );
		service = TestBed.inject( XiriResponseHandlerService );
		navigations = [];
		router.events.subscribe( e => { if ( e instanceof NavigationEnd ) navigations.push( e.urlAfterRedirects ); } );
	} );

	const settle = () => harness.fixture.whenStable();

	it( 'does nothing on null/undefined result', async () => {
		service.handle( null );
		service.handle( undefined );
		await settle();
		expect( navigations ).toEqual( [] );
	} );

	it( 'lädt bei refresh:page die aktuelle URL samt Query und Fragment neu', async () => {
		service.handle( { refresh: 'page' } );
		await settle();
		expect( navigations ).toEqual( [ '/current?a=1#x' ] );
	} );

	it( 'accepts legacy "page":"refresh" form', async () => {
		service.handle( { page: 'refresh' } );
		await settle();
		expect( navigations ).toEqual( [ '/current?a=1#x' ] );
	} );

	it( 'invokes onTableRefresh and does NOT navigate when callback is registered', async () => {
		const onTableRefresh = vi.fn();
		service.handle( { refresh: 'table' }, { onTableRefresh } );
		await settle();
		expect( onTableRefresh ).toHaveBeenCalledTimes( 1 );
		expect( navigations ).toEqual( [] );
	} );

	it( 'lädt bei refresh:table ohne Tabelle die aktuelle URL samt Query und Fragment neu', async () => {
		service.handle( { refresh: 'table' } );
		await settle();
		expect( navigations ).toEqual( [ '/current?a=1#x' ] );
	} );

	it( 'navigiert zur goto-URL samt Query und Fragment', async () => {
		service.handle( { goto: '/other?b=2#y' } );
		await settle();
		expect( navigations ).toEqual( [ '/other?b=2#y' ] );
	} );

	// Nur ReturnInlineEdit kann refresh und goto zugleich tragen: Die Navigation verlässt die Seite ohnehin.
	it( 'goto hat Vorrang vor refresh:table', async () => {
		const onTableRefresh = vi.fn();
		service.handle( { refresh: 'table', goto: '/x' }, { onTableRefresh } );
		await settle();
		expect( navigations ).toEqual( [ '/x' ] );
		expect( onTableRefresh ).not.toHaveBeenCalled();
	} );

	it( 'goto hat Vorrang vor refresh:page', async () => {
		service.handle( { refresh: 'page', goto: '/x' } );
		await settle();
		expect( navigations ).toEqual( [ '/x' ] );
	} );

	it( 'calls onTableUpdate with id/field/content', async () => {
		const onTableUpdate = vi.fn();
		service.handle( { update: 'table', id: 7, field: 'name', content: 'X' }, { onTableUpdate } );
		expect( onTableUpdate ).toHaveBeenCalledWith( 7, 'name', 'X' );
		await settle();
		expect( navigations ).toEqual( [] );
	} );

	it( 'ruft onPanelRefresh bei refresh:panel und navigiert nicht', async () => {
		const onPanelRefresh = vi.fn();
		service.handle( { done: true, refresh: 'panel' }, { onPanelRefresh } );
		expect( onPanelRefresh ).toHaveBeenCalledTimes( 1 );
		await settle();
		expect( navigations ).toEqual( [] );
	} );

	it( 'navigiert bei refresh:panel ohne Callback nicht (Regressionsschutz)', async () => {
		service.handle( { done: true, refresh: 'panel' } );
		await settle();
		expect( navigations ).toEqual( [] );
	} );
} );
