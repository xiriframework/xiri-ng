import { describe, expect, it } from 'vitest';
import {
	XIRI_DATA_KEYS, XiriButtonlineData, XiriCalloutData, XiriCardData, XiriChatData, XiriDescriptionListData, XiriDividerData,
	XiriEmptyStateData, XiriExpansionData, XiriHeaderData, XiriImagetextData, XiriInfopointData, XiriLinksData, XiriListData,
	XiriMarkdownData, XiriMultiprogressData, XiriMultiStatData, XiriPageHeaderData, XiriProgressData, XiriSectionData, XiriStatData,
	XiriStatGridData, XiriStatusData, XiriTabsData, XiriTimelineData, XiriToolbarData, XiriBarchartData, XiriLinechartData,
	XiriPiechartData, XiriGaugechartData, XiriBulletchartData, XiriHeatmapData, XiriCalendarData, XiriSankeyData, XiriGanttData,
	XiriRadarchartData, XiriScatterchartData, XiriTreeData, XiriFormData, XiriQueryData, XiriStepperData, XiriTableData,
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
import { XiriHeaderSettings } from '../header/header.component';
import { XiriButtonlineSettings } from '../buttonline/buttonline.component';
import { XiriButton } from '../button/button.component';
import { XiriTabSettings, XiriTabsSettings } from '../tabs/tabs.component';
import { XiriExpansionPanelSettings, XiriExpansionSettings } from '../expansion/expansion.component';
import { XiriToolbarSettings } from '../toolbar/toolbar.component';
import { XiriSectionSettings } from '../section/section.component';
import { XiriPageHeaderSettings } from '../page-header/page-header.component';
import { XiriDividerSettings } from '../divider/divider.component';
import { XiriBarChartSettings } from '../barchart/barchart.component';
import { XiriLineChartSettings } from '../linechart/linechart.component';
import { XiriPieChartSettings } from '../piechart/piechart.component';
import { XiriGaugeChartSettings } from '../gaugechart/gaugechart.component';
import { XiriBulletChartSettings } from '../bulletchart/bulletchart.component';
import { XiriHeatmapSettings } from '../heatmap/heatmap.component';
import { XiriCalendarSettings } from '../calendar/calendar.component';
import { XiriSankeySettings } from '../sankey/sankey.component';
import { XiriGanttSettings } from '../gantt/gantt.component';
import { XiriRadarChartSettings } from '../radarchart/radarchart.component';
import { XiriScatterChartSettings } from '../scatterchart/scatterchart.component';
import { XiriTreeSettings } from '../tree/tree.component';
import { XiriFormSettings } from '../form/form.component';
import { XiriQuerySettings } from '../query/query.component';
import { XiriStepperSettings } from '../stepper/stepper.component';
import { XiriTableOptions, XiriTableSettings } from '../table/table.component';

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
	header: true satisfies SameKeys<XiriHeaderData, XiriHeaderSettings>,
	buttonline: true satisfies SameKeys<XiriButtonlineData, XiriButtonlineSettings>,
	tabs: true satisfies SameKeys<XiriTabsData, XiriTabsSettings>,
	expansion: true satisfies SameKeys<XiriExpansionData, XiriExpansionSettings>,
	toolbar: true satisfies SameKeys<XiriToolbarData, XiriToolbarSettings>,
	section: true satisfies SameKeys<XiriSectionData, XiriSectionSettings>,
	'page-header': true satisfies SameKeys<XiriPageHeaderData, XiriPageHeaderSettings>,
	divider: true satisfies SameKeys<XiriDividerData, XiriDividerSettings>,
	spacer: true, // kein Settings-Interface: Inline-Primitive im dyncomponent-Template, data ist null
	container: true, // kein Settings-Interface: Inline-Primitive im dyncomponent-Template (rendert components)
	barchart: true satisfies SameKeys<XiriBarchartData, XiriBarChartSettings>,
	// Fund: Go sendet 'color' (LineChart.Color, Default-Farbe der Linien), xiri-ng ignoriert ihn
	linechart: true satisfies SameKeys<Omit<XiriLinechartData, 'color'>, XiriLineChartSettings>,
	piechart: true satisfies SameKeys<XiriPiechartData, XiriPieChartSettings>,
	gaugechart: true satisfies SameKeys<XiriGaugechartData, XiriGaugeChartSettings>,
	bulletchart: true satisfies SameKeys<XiriBulletchartData, XiriBulletChartSettings>,
	heatmap: true satisfies SameKeys<XiriHeatmapData, XiriHeatmapSettings>,
	calendar: true satisfies SameKeys<XiriCalendarData, XiriCalendarSettings>,
	sankey: true satisfies SameKeys<XiriSankeyData, XiriSankeySettings>,
	gantt: true satisfies SameKeys<XiriGanttData, XiriGanttSettings>,
	radarchart: true satisfies SameKeys<XiriRadarchartData, XiriRadarChartSettings>,
	scatterchart: true satisfies SameKeys<XiriScatterchartData, XiriScatterChartSettings>,
	tree: true satisfies SameKeys<XiriTreeData, XiriTreeSettings>,
	// Fund: xiri-ng liest load (form.component.ts:64, Felder per POST nachladen), xiri-go kann es nicht setzen
	form: true satisfies SameKeys<XiriFormData, Omit<XiriFormSettings, 'load'>>,
	query: true satisfies SameKeys<XiriQueryData, XiriQuerySettings>,
	stepper: true satisfies SameKeys<XiriStepperData, XiriStepperSettings>,
	// Fund: Go sendet 'components' (immer null), xiri-ng ignoriert ihn (liest components nur aus der Lade-Antwort)
	// nur xiri-ng: tree für direkte Angular-Konsumenten; Go sendet den Baum-Modus als options.tree
	table: true satisfies SameKeys<Omit<XiriTableData, 'components'>, Omit<XiriTableSettings, 'tree'>>,
	tachotime: true, // kein Settings-Interface: Host-Apps rendern tachotime per Template
};

// Verschachtelte Objekte: SameKeys auf dem Typ prüft nur die oberste Ebene, deshalb hier eigene Abgleiche.
const nestedParity: Record<string, true> = {
	// Fund: Go sendet 'csv' und 'query', xiri-ng ignoriert beide (den CSV-Button baut Go selbst in buttons ein)
	// Fund: xiri-ng liest sort (Default true) und clientExport, xiri-go kann beide nicht setzen
	'table.options': true satisfies SameKeys<Omit<NonNullable<XiriTableData['options']>, 'csv' | 'query'>,
		Omit<XiriTableOptions, 'sort' | 'clientExport'>>,
	'tabs.tabs[]': true satisfies SameKeys<NonNullable<XiriTabsData['tabs']>[number], XiriTabSettings>,
	// nur xiri-ng: Zustand (loading), interne Verwendung (send/check, inline, menuItems) und Icon-Varianten, die Button.Print nicht ausgibt
	'button': true satisfies SameKeys<NonNullable<XiriButtonlineData['buttons']>[number],
		Omit<XiriButton, 'send' | 'check' | 'class' | 'iconColor' | 'fontIcon' | 'fontSet' | 'inline' | 'loading' | 'menuItems'>>,
	'expansion.panels[]': true satisfies SameKeys<NonNullable<XiriExpansionData['panels']>[number], XiriExpansionPanelSettings>,
};

describe( 'Datenstructs aus xiri-go', () => {
	it( 'verschachtelte Abgleiche sind eingetragen', () => {
		expect( Object.keys( nestedParity ) ).toEqual( [ 'table.options', 'tabs.tabs[]', 'button', 'expansion.panels[]' ] );
	} );

	it( 'jeder generierte Typ hat einen Key-Abgleich', () => {
		expect( Object.keys( parity ).sort() ).toEqual( Object.keys( XIRI_DATA_KEYS ).sort() );
	} );
} );
