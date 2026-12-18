import { describe, expect, it } from 'vitest';
import {
	XIRI_DATA_KEYS, XiriCalloutData, XiriCardData, XiriChatData, XiriDescriptionListData, XiriEmptyStateData, XiriImagetextData,
	XiriInfopointData, XiriLinksData, XiriListData, XiriMarkdownData, XiriMultiprogressData, XiriMultiStatData, XiriProgressData,
	XiriStatData, XiriStatGridData, XiriStatusData, XiriTimelineData,
} from './xiri-data';
import { XiriStatSettings } from '../stat/stat.component';
import { XiriStatusSettings } from '../status/status.component';
import { XiriCalloutSettings } from '../callout/callout.component';
import { XiriEmptyStateSettings } from '../empty-state/empty-state.component';
import { XiriProgressSettings } from '../progress/progress.component';
import { XiriMultiprogressSettings } from '../multiprogress/multiprogress.component';
import { XiriCardSettings } from '../card/card.component';
import { XiriLinksSettings } from '../links/links.component';
import { XiriListSettings } from '../list/list.component';
import { XiriInfopointSettings } from '../infopoint/infopoint.component';
import { XiriImagetextSettings } from '../imagetext/imagetext.component';
import { XiriMarkdownSettings } from '../markdown/markdown.component';
import { XiriStatGridSettings } from '../stat-grid/stat-grid.component';
import { XiriMultiStatSettings } from '../multi-stat/multi-stat.component';
import { XiriDescriptionListSettings } from '../description-list/description-list.component';
import { XiriTimelineSettings } from '../timeline/timeline.component';
import { XiriChatSettings } from '../chat/chat.types';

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
	// Fund: Go sendet 'type' (CardType) und 'content' (Inhalt bei CardType ungleich table), xiri-ng ignoriert beide
	card: true satisfies SameKeys<Omit<XiriCardData, 'type' | 'content'>, XiriCardSettings>,
	links: true satisfies SameKeys<XiriLinksData, XiriLinksSettings>,
	list: true satisfies SameKeys<XiriListData, XiriListSettings>,
	infopoint: true satisfies SameKeys<XiriInfopointData, XiriInfopointSettings>,
	imagetext: true satisfies SameKeys<XiriImagetextData, XiriImagetextSettings>,
	infotext: true, // kein Settings-Interface: Inline-Primitive im dyncomponent-Template
	markdown: true satisfies SameKeys<XiriMarkdownData, XiriMarkdownSettings>,
	html: true, // kein Settings-Interface: Inline-Primitive im dyncomponent-Template
	'stat-grid': true satisfies SameKeys<XiriStatGridData, XiriStatGridSettings>,
	// nur xiri-ng: url/reload kommen über den Lazy-Zweig (XIRI_LAZY_KEYS)
	'multi-stat': true satisfies SameKeys<XiriMultiStatData, Omit<XiriMultiStatSettings, 'url' | 'reload'>>,
	'description-list': true satisfies SameKeys<XiriDescriptionListData, XiriDescriptionListSettings>,
	timeline: true satisfies SameKeys<XiriTimelineData, XiriTimelineSettings>,
	chat: true satisfies SameKeys<XiriChatData, XiriChatSettings>,
};

describe( 'Datenstructs aus xiri-go', () => {
	it( 'jeder generierte Typ hat einen Key-Abgleich', () => {
		expect( Object.keys( parity ).sort() ).toEqual( Object.keys( XIRI_DATA_KEYS ).sort() );
	} );
} );
