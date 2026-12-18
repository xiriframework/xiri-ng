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

export interface XiriCardData {
	header: string;
	headerSub: null | string;
	headerIcon: null | string;
	headerIconColor: null | string;
	type: string;
	buttonsTop: null | {
		[k: string]: unknown;
	};
	buttonsBottom: null | {
		[k: string]: unknown;
	};
	collapsible?: boolean;
	collapsed?: boolean;
	maxHeight?: string;
	padding?: string;
	flat?: boolean;
	url?: string;
	reload?: boolean;
	components?:
		| null
		| {
				[k: string]: unknown;
		  }[];
	/**
	 * Spalten-Definitionen der Tabelle
	 */
	fields?: {
		[k: string]: unknown;
	};
	/**
	 * Tabellenzeilen
	 */
	data?: {
		[k: string]: unknown;
	};
	dense?: boolean;
	forceMinWidth?: boolean;
	showHeader?: boolean;
	/**
	 * Inhalt bei CardType ungleich table
	 */
	content?: {
		[k: string]: unknown;
	};
}

export interface XiriChatData {
	url: string;
	stream?: string;
	poll?: number;
	placeholder?: string;
	maxLength?: number;
	height?: string;
	readonly?: boolean;
	messages?:
		| null
		| {
				id: string;
				text: string;
				time: number;
				format?: string;
				own?: boolean;
				status?: string;
				from?: string;
				avatar?: string;
				clientId?: string;
		  }[];
	cursor?: string;
	hasOlder?: boolean;
	activity?: null | {
		text: string;
		since?: number;
	};
}

export interface XiriDescriptionListData {
	items:
		| null
		| {
				label: string;
				value: string;
				icon?: string;
				color?: string;
				type?: string;
		  }[];
	columns?: number;
	layout?: string;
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

export interface XiriHtmlData {
	html: string;
}

export interface XiriImagetextData {
	url: string;
	info: string;
	header?: string;
	headerSub?: string;
	headerIcon?: string;
	headerIconColor?: string;
	compact?: boolean;
}

export interface XiriInfopointData {
	info: string;
	text: null | string;
	icon: string;
	iconColor: string;
	iconSet: null | string;
	url: null | string;
	urlParams: null | {
		[k: string]: string;
	};
	dense: null | boolean;
	compact?: boolean;
	html?: boolean;
}

export interface XiriInfotextData {
	text: string;
	html?: boolean;
}

export interface XiriLazyData {
	url: string;
	reload?: null | boolean;
}

export interface XiriLinksData {
	data:
		| null
		| {
				[k: string]: unknown;
		  }[];
	header?: string;
	headerSub?: string;
	headerIcon?: string;
	headerIconColor?: string;
	compact?: boolean;
}

export interface XiriListData {
	sections:
		| null
		| {
				name: null | string;
				data:
					| null
					| {
							name: string;
							url: string;
							info: string;
							icon: string;
							iconColor: string;
							iconSet: null | string;
							hasFavorite: boolean;
							isFavorite: boolean;
							favoriteUrl: null | string;
							favoriteHint: null | string;
					  }[];
		  }[];
}

export interface XiriMarkdownData {
	text: string;
}

export interface XiriMultiStatData {
	items:
		| null
		| {
				/**
				 * Kennzahl, string oder number
				 */
				value: {
					[k: string]: unknown;
				};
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
		  }[];
	title?: string;
	icon?: string;
	iconColor?: string;
	verticalItems?: boolean;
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

export interface XiriStatGridData {
	stats:
		| null
		| {
				/**
				 * Kennzahl, string oder number
				 */
				value: {
					[k: string]: unknown;
				};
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
		  }[];
	columns?: number;
	title?: string;
}

export interface XiriStatusData {
	label: string;
	tone?: string;
	variant?: string;
	icon?: string;
	hint?: string;
	ariaLabel?: string;
}

export interface XiriTimelineData {
	items:
		| null
		| {
				title: string;
				description?: string;
				datetime?: string;
				icon?: string;
				iconColor?: string;
		  }[];
	orientation?: string;
}

/** Bekannte data-Keys je Komponententyp; Basis der Dev-Warnung bei unbekannten Feldern. */
export const XIRI_DATA_KEYS: Readonly<Record<string, readonly string[]>> = {
	callout: [ 'tone', 'text', 'title', 'icon', 'actions', 'dismissible', 'compact' ],
	card: [ 'header', 'headerSub', 'headerIcon', 'headerIconColor', 'type', 'buttonsTop', 'buttonsBottom', 'collapsible', 'collapsed', 'maxHeight', 'padding', 'flat', 'url', 'reload', 'components', 'fields', 'data', 'dense', 'forceMinWidth', 'showHeader', 'content' ],
	chat: [ 'url', 'stream', 'poll', 'placeholder', 'maxLength', 'height', 'readonly', 'messages', 'cursor', 'hasOlder', 'activity' ],
	'description-list': [ 'items', 'columns', 'layout' ],
	'empty-state': [ 'icon', 'iconColor', 'title', 'description', 'button' ],
	html: [ 'html' ],
	imagetext: [ 'url', 'info', 'header', 'headerSub', 'headerIcon', 'headerIconColor', 'compact' ],
	infopoint: [ 'info', 'text', 'icon', 'iconColor', 'iconSet', 'url', 'urlParams', 'dense', 'compact', 'html' ],
	infotext: [ 'text', 'html' ],
	links: [ 'data', 'header', 'headerSub', 'headerIcon', 'headerIconColor', 'compact' ],
	list: [ 'sections' ],
	markdown: [ 'text' ],
	'multi-stat': [ 'items', 'title', 'icon', 'iconColor', 'verticalItems' ],
	multiprogress: [ 'header', 'show', 'data', 'compact' ],
	progress: [ 'label', 'current', 'total', 'value', 'color', 'indeterminate' ],
	stat: [ 'value', 'label', 'compact', 'icon', 'iconColor', 'trend', 'prefix', 'suffix', 'color', 'reference', 'link' ],
	'stat-grid': [ 'stats', 'columns', 'title' ],
	status: [ 'label', 'tone', 'variant', 'icon', 'hint', 'ariaLabel' ],
	timeline: [ 'items', 'orientation' ],
};

/** data-Keys einer Komponente mit SetURL (Daten werden nachgeladen). */
export const XIRI_LAZY_KEYS: readonly string[] = [ 'url', 'reload' ];
