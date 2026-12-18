import { describe, expect, it } from 'vitest';
import { XIRI_DATA_KEYS, XiriStatData } from './xiri-data';
import { XiriStatSettings } from '../stat/stat.component';

// Key-Abgleich zwischen dem Datenstruct aus xiri-go (generiert) und den handgeschriebenen Settings.
// Weichen die Keys ab, meldet `npm run typecheck` hier, welche Keys nur in Go bzw. nur in xiri-ng stehen.
type SameKeys<Go, Ng> = [ Exclude<keyof Go, keyof Ng>, Exclude<keyof Ng, keyof Go> ] extends [ never, never ]
	? true
	: { onlyInGo: Exclude<keyof Go, keyof Ng>; onlyInNg: Exclude<keyof Ng, keyof Go> };

const parity: Record<string, true> = {
	stat: true satisfies SameKeys<XiriStatData, XiriStatSettings>,
};

describe( 'Datenstructs aus xiri-go', () => {
	it( 'jeder generierte Typ hat einen Key-Abgleich', () => {
		expect( Object.keys( parity ).sort() ).toEqual( Object.keys( XIRI_DATA_KEYS ).sort() );
	} );
} );
