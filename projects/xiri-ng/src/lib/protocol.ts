import { isDevMode } from '@angular/core';
import { HttpInterceptorFn, HttpResponse } from '@angular/common/http';
import { tap } from 'rxjs';

/**
 * Version des JSON-Formats, das xiri-ng rendert. xiri-go führt dieselbe Zahl als `protocol.Version` und meldet sie
 * über den Header `X-Xiri-Protocol` (Middleware `protocol.Middleware()`). Steigt nur bei einem Breaking Change am JSON.
 */
export const XIRI_PROTOCOL_VERSION = 1;

const warned = new Set<string>();

/**
 * Warnt im Dev-Modus einmal je abweichendem Wert, wenn das Backend über `X-Xiri-Protocol` eine andere
 * Protokollversion meldet. Ohne Header (Backend ohne Middleware) bleibt es still. Antworten und Fehler bleiben unverändert.
 *
 *     provideHttpClient( withInterceptors( [ xiriProtocolInterceptor ] ) )
 */
export const xiriProtocolInterceptor: HttpInterceptorFn = ( req, next ) => next( req ).pipe(
	tap( event => {
		if ( !( event instanceof HttpResponse ) || !isDevMode() )
			return;
		const backend = event.headers.get( 'X-Xiri-Protocol' );
		if ( backend === null || backend === String( XIRI_PROTOCOL_VERSION ) || warned.has( backend ) )
			return;
		warned.add( backend );
		console.warn( `xiri: Backend spricht Protokoll ${ backend }, xiri-ng erwartet ${ XIRI_PROTOCOL_VERSION }` );
	} ),
);
