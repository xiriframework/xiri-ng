import { describe, it, expect } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { XiriLineChartComponent } from './linechart.component';
import { resolveColor } from '../echarts/color';

describe( 'XiriLineChartComponent', () => {
	function make( settings: object ): XiriLineChartComponent {
		TestBed.resetTestingModule();
		TestBed.configureTestingModule( { imports: [ XiriLineChartComponent ] } );
		const f = TestBed.createComponent( XiriLineChartComponent );
		f.componentRef.setInput( 'settings', settings );
		return f.componentInstance;
	}

	it( 'setzt axisLabel immer (nie undefined) — sonst rendert echarts keine x-Labels', () => {
		const opt = make( { xLabels: [ 'A', 'B' ], lines: [ { name: 'L', values: [ 1, 2 ] } ] } )
			.option() as { xAxis: { axisLabel?: unknown } };
		expect( opt.xAxis.axisLabel ).toBeDefined();
	} );

	it( 'vergrößert die Chart-Höhe bei rotierten x-Labels', () => {
		const base = { xLabels: [ 'A' ], lines: [ { name: 'L', values: [ 1 ] } ] };
		expect( make( { ...base, xLabelRotate: 90 } ).chartHeight() ).toBe( '280px' );
		expect( make( base ).chartHeight() ).toBe( '200px' );
	} );

	// Go SetColor: Standardfarbe der Linien ohne eigene Farbe; eine eigene Linienfarbe gewinnt.
	it( 'nimmt color der Settings für Linien ohne eigene Farbe', () => {
		const opt = make( {
			xLabels: [ 'A' ], color: 'red',
			lines: [ { name: 'L', values: [ 1 ] }, { name: 'M', values: [ 2 ], color: 'blue' } ],
		} ).option() as { series: { lineStyle: { color: string } }[] };
		expect( opt.series[ 0 ].lineStyle.color ).toBe( resolveColor( 'red' ) );
		expect( opt.series[ 1 ].lineStyle.color ).toBe( resolveColor( 'blue' ) );
	} );
} );
