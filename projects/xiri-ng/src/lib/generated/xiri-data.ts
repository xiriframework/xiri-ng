// GENERIERT von npm run schema:types – nicht von Hand ändern. Quelle: xiri-go schema/xiri.schema.json

export interface XiriCalloutData {
	tone: string;
	text: string;
	title?: string;
	icon?: string;
	actions?:
		| null
		| {
				[k: string]: unknown;
		  }[];
	dismissible?: boolean;
	compact?: boolean;
}

export interface XiriEmptyStateData {
	icon: string;
	iconColor: string;
	title: string;
	description?: string;
	button?: {
		[k: string]: unknown;
	};
}

export interface XiriLazyData {
	url: string;
	reload?: null | boolean;
}

export interface XiriMultiprogressData {
	header: string;
	show: number;
	data:
		| null
		| {
				text: string;
				value: string;
				color: string;
				progress: number;
		  }[];
	compact?: boolean;
}

export interface XiriProgressData {
	label: string;
	current: number;
	total: number;
	value: number;
	color?: string;
	indeterminate?: boolean;
}

export interface XiriStatData {
	/**
	 * Kennzahl, string oder number
	 */
	value: string | number;
	label: string;
	compact?: boolean;
	icon?: string;
	iconColor?: string;
	trend?: null | {
		value: number;
		direction: string;
	};
	prefix?: string;
	suffix?: string;
	color?: string;
	reference?: string;
	link?: string;
}

export interface XiriStatusData {
	label: string;
	tone?: string;
	variant?: string;
	icon?: string;
	hint?: string;
	ariaLabel?: string;
}

/** Bekannte data-Keys je Komponententyp; Basis der Dev-Warnung bei unbekannten Feldern. */
export const XIRI_DATA_KEYS: Readonly<Record<string, readonly string[]>> = {
	callout: [ 'tone', 'text', 'title', 'icon', 'actions', 'dismissible', 'compact' ],
	'empty-state': [ 'icon', 'iconColor', 'title', 'description', 'button' ],
	multiprogress: [ 'header', 'show', 'data', 'compact' ],
	progress: [ 'label', 'current', 'total', 'value', 'color', 'indeterminate' ],
	stat: [ 'value', 'label', 'compact', 'icon', 'iconColor', 'trend', 'prefix', 'suffix', 'color', 'reference', 'link' ],
	status: [ 'label', 'tone', 'variant', 'icon', 'hint', 'ariaLabel' ],
};

/** data-Keys einer Komponente mit SetURL (Daten werden nachgeladen). */
export const XIRI_LAZY_KEYS: readonly string[] = [ 'url', 'reload' ];
