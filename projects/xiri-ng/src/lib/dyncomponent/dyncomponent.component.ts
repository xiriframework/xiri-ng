import { Component, computed, forwardRef, input, isDevMode, TemplateRef } from '@angular/core';
import { XiriDynData } from "./dyndata.interface";
import { XIRI_DATA_KEYS, XIRI_LAZY_KEYS } from '../generated/xiri-data';
import { colsToClasses } from '../layout/cols.directive';
import { SafehtmlPipe } from '../pipes/safehtml.pipe';
import { XiriImagetextComponent } from '../imagetext/imagetext.component';
import { XiriMultiprogressComponent } from '../multiprogress/multiprogress.component';
import { XiriProgressComponent } from '../progress/progress.component';
import { XiriInfopointComponent } from '../infopoint/infopoint.component';
import { XiriListComponent } from '../list/list.component';
import { XiriHeaderComponent } from '../header/header.component';
import { XiriStepperComponent } from '../stepper/stepper.component';
import { XiriQueryComponent } from '../query/query.component';
import { XiriFormComponent } from '../form/form.component';
import { NgTemplateOutlet } from '@angular/common';
import { MatCard, MatCardContent, MatCardHeader, MatCardTitle } from '@angular/material/card';
import { XiriLinksComponent } from '../links/links.component';
import { XiriCardlinkComponent } from '../cardlink/cardlink.component';
import { XiriTableComponent } from '../table/table.component';
import { XiriButtonlineComponent } from '../buttonline/buttonline.component';
import { XiriCardComponent } from '../card/card.component';
import { XiriTabsComponent } from '../tabs/tabs.component';
import { XiriExpansionComponent } from '../expansion/expansion.component';
import { XiriStatComponent } from '../stat/stat.component';
import { XiriEmptyStateComponent } from '../empty-state/empty-state.component';
import { XiriTimelineComponent } from '../timeline/timeline.component';
import { XiriChatComponent } from '../chat/chat.component';
import { XiriPageHeaderComponent } from '../page-header/page-header.component';
import { XiriSectionComponent } from '../section/section.component';
import { XiriDividerComponent } from '../divider/divider.component';
import { XiriStatGridComponent } from '../stat-grid/stat-grid.component';
import { XiriMultiStatComponent } from '../multi-stat/multi-stat.component';
import { XiriToolbarComponent } from '../toolbar/toolbar.component';
import { XiriDescriptionListComponent } from '../description-list/description-list.component';
import { XiriBarChartComponent } from '../barchart/barchart.component';
import { XiriLineChartComponent } from '../linechart/linechart.component';
import { XiriPieChartComponent } from '../piechart/piechart.component';
import { XiriRadarChartComponent } from '../radarchart/radarchart.component';
import { XiriScatterChartComponent } from '../scatterchart/scatterchart.component';
import { XiriMarkdownComponent } from '../markdown/markdown.component';
import { XiriGaugeChartComponent } from '../gaugechart/gaugechart.component';
import { XiriBulletChartComponent } from '../bulletchart/bulletchart.component';
import { XiriHeatmapComponent } from '../heatmap/heatmap.component';
import { XiriCalendarComponent } from '../calendar/calendar.component';
import { XiriTreeComponent } from '../tree/tree.component';
import { XiriSankeyComponent } from '../sankey/sankey.component';
import { XiriGanttComponent } from '../gantt/gantt.component';
import { XiriSkeletonComponent } from '../skeleton/skeleton.component';
import { XiriStatusComponent } from '../status/status.component';
import { XiriCalloutComponent } from '../callout/callout.component';


const warnedKeys = new Set<string>();

// Dev-Modus: meldet data-Keys, die das Schema aus xiri-go für diesen Typ nicht kennt (einmal je Typ und Key).
// Typen ohne Schema (XIRI_DATA_KEYS) bleiben still; {url, reload} einer Komponente mit SetURL ist erlaubt.
function warnUnknownDataKeys( d: XiriDynData ): void {
	const known = XIRI_DATA_KEYS[ d.type ];
	if ( !known || !d.data || typeof d.data !== 'object' )
		return;
	for ( const key of Object.keys( d.data ) ) {
		const id = `${ d.type }.data.${ key }`;
		if ( known.includes( key ) || XIRI_LAZY_KEYS.includes( key ) || warnedKeys.has( id ) )
			continue;
		warnedKeys.add( id );
		console.warn( `xiri: ${ id } ist unbekannt (xiri-go und xiri-ng passen nicht zusammen?)` );
	}
}

@Component( {
	            selector: 'xiri-dyncomponent',
	            templateUrl: './dyncomponent.component.html',
	            styleUrl: './dyncomponent.component.scss',
	            imports: [ forwardRef( () => XiriCardComponent ),
	                       XiriButtonlineComponent,
	                       XiriTableComponent,
	                       XiriCardlinkComponent,
	                       XiriLinksComponent,
	                       MatCard,
	                       MatCardHeader,
	                       MatCardTitle,
	                       MatCardContent,
	                       XiriFormComponent,
	                       XiriQueryComponent,
	                       XiriStepperComponent,
	                       XiriHeaderComponent,
	                       XiriListComponent,
	                       XiriInfopointComponent,
	                       XiriMultiprogressComponent,
	                       XiriProgressComponent,
	                       XiriImagetextComponent,
	                       NgTemplateOutlet,
	                       SafehtmlPipe,
	                       XiriTabsComponent,
	                       XiriExpansionComponent,
	                       XiriStatComponent,
	                       XiriEmptyStateComponent,
	                       XiriStatusComponent,
	                       XiriCalloutComponent,
	                       XiriTimelineComponent,
	                       XiriChatComponent,
	                       XiriPageHeaderComponent,
	                       XiriSectionComponent,
	                       XiriDividerComponent,
	                       XiriSkeletonComponent,
	                       XiriStatGridComponent,
	                       XiriMultiStatComponent,
	                       XiriToolbarComponent,
	                       XiriDescriptionListComponent,
	                       XiriBarChartComponent,
	                       XiriLineChartComponent,
	                       XiriPieChartComponent,
	                       XiriRadarChartComponent,
	                       XiriScatterChartComponent,
	                       XiriMarkdownComponent,
	                       XiriGaugeChartComponent,
	                       XiriBulletChartComponent,
	                       XiriHeatmapComponent,
	                       XiriCalendarComponent,
	                       XiriTreeComponent,
	                       XiriSankeyComponent,
	                       XiriGanttComponent ]
            } )
export class XiriDynComponentComponent {
	
	data = input.required<XiriDynData[]>();
	filterData = input<Record<string, unknown> | null | undefined>( undefined );
	dyncomponent = input<TemplateRef<unknown>>();
	
	dataInt = computed( () => {
		
		let data = this.data();
		
		if ( data === undefined || data === null )
			return [];
		if ( !Array.isArray( data ) )
			data = [ data ];
		
		return data.map( ( d: XiriDynData ) => {
			
			if ( d.id === undefined )
				d.id = Math.floor( Math.random() * 1000000 );
			if ( isDevMode() )
				warnUnknownDataKeys( d );
			
			return d;
		} );
	} );

	resolveClass( obj: XiriDynData, fallback = 'xcol' ): string {
		if ( obj.display )
			return obj.display;
		if ( obj.cols !== undefined )
			return colsToClasses( obj.cols );
		return fallback;
	}
}
