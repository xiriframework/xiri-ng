import { describe, expect, it } from 'vitest';
import {
	XIRI_DATA_KEYS, XiriCalloutData, XiriEmptyStateData, XiriMultiprogressData, XiriProgressData, XiriStatData, XiriStatusData,
} from './xiri-data';
import { XiriStatSettings } from '../stat/stat.component';
import { XiriStatusSettings } from '../status/status.component';
import { XiriCalloutSettings } from '../callout/callout.component';
import { XiriEmptyStateSettings } from '../empty-state/empty-state.component';
import { XiriProgressSettings } from '../progress/progress.component';
import { XiriMultiprogressSettings } from '../multiprogress/multiprogress.component';

// Key-Abgleich zwischen dem Datenstruct aus xiri-go (generiert) und den handgeschriebenen Settings.
// Weichen die Keys ab, meldet `npm run typecheck` hier, welche Keys nur in Go bzw. nur in xiri-ng stehen.
type SameKeys<Go, Ng> = [ Exclude<keyof Go, keyof Ng>, Exclude<keyof Ng, keyof Go> ] extends [ never, never ]
	? true
	: { onlyInGo: Exclude<keyof Go, keyof Ng>; onlyInNg: Exclude<keyof Ng, keyof Go> };

const parity: Record<string, true> = {
	stat: true satisfies SameKeys<XiriStatData, XiriStatSettings>,
	status: true satisfies SameKeys<XiriStatusData, XiriStatusSettings>,
	callout: true satisfies SameKeys<XiriCalloutData, XiriCalloutSettings>,
	'empty-state': true satisfies SameKeys<XiriEmptyStateData, XiriEmptyStateSettings>,
	progress: true satisfies SameKeys<XiriProgressData, XiriProgressSettings>,
	// Fund: xiri-ng liest headerIcon/headerIconColor (multiprogress.component.html), xiri-go kann sie nicht setzen
	multiprogress: true satisfies SameKeys<XiriMultiprogressData, Omit<XiriMultiprogressSettings, 'headerIcon' | 'headerIconColor'>>,
};

describe( 'Datenstructs aus xiri-go', () => {
	it( 'jeder generierte Typ hat einen Key-Abgleich', () => {
		expect( Object.keys( parity ).sort() ).toEqual( Object.keys( XIRI_DATA_KEYS ).sort() );
	} );
} );
