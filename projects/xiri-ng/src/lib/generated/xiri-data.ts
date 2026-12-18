// GENERIERT von npm run schema:types – nicht von Hand ändern. Quelle: xiri-go schema/xiri.schema.json

export interface XiriBarchartData {
	title?: string;
	compact?: boolean;
	color?: string;
	xLabelRotate?: number;
	yMin?: number;
	yMax?: number;
	showValues?: boolean;
	labelPosition?: string;
	horizontal?: boolean;
	/**
	 * ModeSimple und ModeStacked
	 */
	bars?:
		| null
		| {
				label: string;
				name?: string;
				value?: number;
				segments?:
					| null
					| {
							value: number;
							color: string;
							name?: string;
					  }[];
				url?: string;
				text?: string;
		  }[];
	/**
	 * ModeHeatmap
	 */
	points?:
		| null
		| {
				time: number;
				value: number;
				name?: string;
				url?: string;
		  }[];
}

export interface XiriBulletchartData {
	title?: string;
	compact?: boolean;
	color?: string;
	value: number;
	target?: number;
	max?: number;
	label?: string;
}

export interface XiriButtonlineData {
	class: string;
	buttons:
		| null
		| {
				action: string;
				url: string;
				type: string;
				color: string;
				disabled: boolean;
				default: boolean;
				hint: string;
				target: string;
				tabIndex?: null | number;
				icon?: string;
				text?: string;
				filename?: string;
				/**
				 * Nutzdaten aus WithData
				 */
				data?: {
					[k: string]: unknown;
				};
				hide?: boolean;
				autoLoad?: boolean;
				selectMin?: null | number;
				selectMax?: null | number;
		  }[];
}

export interface XiriCalendarData {
	title?: string;
	compact?: boolean;
	/**
	 * Jahr 'YYYY' oder ['YYYY-MM-DD', 'YYYY-MM-DD']
	 */
	range?: string | unknown[];
	cells:
		| null
		| {
				date: string;
				value: number;
		  }[];
	min?: number;
	max?: number;
	/**
	 * [low, high] als CSS-Farben
	 */
	colorRange?: null | string[];
	cellSize?: number;
}

export interface XiriCalloutData {
	tone: string;
	text: string;
	title?: string;
	icon?: string;
	actions?:
		| null
		| {
				action: string;
				url: string;
				type: string;
				color: string;
				disabled: boolean;
				default: boolean;
				hint: string;
				target: string;
				tabIndex?: null | number;
				icon?: string;
				text?: string;
				filename?: string;
				/**
				 * Nutzdaten aus WithData
				 */
				data?: {
					[k: string]: unknown;
				};
				hide?: boolean;
				autoLoad?: boolean;
				selectMin?: null | number;
				selectMax?: null | number;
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
		class: string;
		buttons:
			| null
			| {
					action: string;
					url: string;
					type: string;
					color: string;
					disabled: boolean;
					default: boolean;
					hint: string;
					target: string;
					tabIndex?: null | number;
					icon?: string;
					text?: string;
					filename?: string;
					/**
					 * Nutzdaten aus WithData
					 */
					data?: {
						[k: string]: unknown;
					};
					hide?: boolean;
					autoLoad?: boolean;
					selectMin?: null | number;
					selectMax?: null | number;
			  }[];
	};
	buttonsBottom: null | {
		class: string;
		buttons:
			| null
			| {
					action: string;
					url: string;
					type: string;
					color: string;
					disabled: boolean;
					default: boolean;
					hint: string;
					target: string;
					tabIndex?: null | number;
					icon?: string;
					text?: string;
					filename?: string;
					/**
					 * Nutzdaten aus WithData
					 */
					data?: {
						[k: string]: unknown;
					};
					hide?: boolean;
					autoLoad?: boolean;
					selectMin?: null | number;
					selectMax?: null | number;
			  }[];
	};
	collapsible?: boolean;
	collapsed?: boolean;
	maxHeight?: string;
	padding?: string;
	flat?: boolean;
	url?: string;
	reload?: boolean;
	components?: null | Record<string, unknown>[];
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

export interface XiriContainerData {
	components: null | Record<string, unknown>[];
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

export interface XiriDividerData {
	text?: string;
	icon?: string;
	spacing?: string;
}

export interface XiriEmptyStateData {
	icon: string;
	iconColor: string;
	title: string;
	description?: string;
	button?: null | {
		action: string;
		url: string;
		type: string;
		color: string;
		disabled: boolean;
		default: boolean;
		hint: string;
		target: string;
		tabIndex?: null | number;
		icon?: string;
		text?: string;
		filename?: string;
		/**
		 * Nutzdaten aus WithData
		 */
		data?: {
			[k: string]: unknown;
		};
		hide?: boolean;
		autoLoad?: boolean;
		selectMin?: null | number;
		selectMax?: null | number;
	};
}

export interface XiriExpansionData {
	panels:
		| null
		| {
				title: string;
				description?: string;
				icon?: string;
				disabled?: boolean;
				expanded?: boolean;
				lazy?: boolean;
				unload?: boolean;
				buttons?: {
					class: string;
					buttons:
						| null
						| {
								action: string;
								url: string;
								type: string;
								color: string;
								disabled: boolean;
								default: boolean;
								hint: string;
								target: string;
								tabIndex?: null | number;
								icon?: string;
								text?: string;
								filename?: string;
								/**
								 * Nutzdaten aus WithData
								 */
								data?: {
									[k: string]: unknown;
								};
								hide?: boolean;
								autoLoad?: boolean;
								selectMin?: null | number;
								selectMax?: null | number;
						  }[];
				};
				url?: string;
				data: null | Record<string, unknown>[];
		  }[];
	multi?: boolean;
	displayMode?: string;
	togglePosition?: string;
	hideToggle?: boolean;
	lazy?: boolean;
	unload?: boolean;
}

export interface XiriFormData {
	header: null | string;
	url: string;
	fields:
		| null
		| {
				[k: string]: unknown;
		  }[];
	buttons:
		| null
		| {
				action: string;
				url: string;
				type: string;
				color: string;
				disabled: boolean;
				default: boolean;
				hint: string;
				target: string;
				tabIndex?: null | number;
				icon?: string;
				text?: string;
				filename?: string;
				/**
				 * Nutzdaten aus WithData
				 */
				data?: {
					[k: string]: unknown;
				};
				hide?: boolean;
				autoLoad?: boolean;
				selectMin?: null | number;
				selectMax?: null | number;
		  }[];
}

export interface XiriGanttData {
	title?: string;
	compact?: boolean;
	rows: null | string[];
	tasks:
		| null
		| {
				row: number;
				name: string;
				start: number;
				end: number;
				color?: string;
		  }[];
	rangeStart?: number;
	rangeEnd?: number;
}

export interface XiriGaugechartData {
	title?: string;
	compact?: boolean;
	color?: string;
	value: number;
	min?: number;
	max?: number;
	label?: string;
}

export interface XiriHeaderData {
	text: string;
	color: string;
	size: null | string;
}

export interface XiriHeatmapData {
	title?: string;
	compact?: boolean;
	xLabelRotate?: number;
	xLabels: null | string[];
	yLabels: null | string[];
	cells:
		| null
		| {
				x: number;
				y: number;
				value: number;
		  }[];
	min?: number;
	max?: number;
	/**
	 * [low, high] als CSS-Farben
	 */
	colorRange?: null | string[];
	showValues?: boolean;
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

export interface XiriLinechartData {
	title?: string;
	compact?: boolean;
	color?: string;
	xLabelRotate?: number;
	yMin?: number;
	yMax?: number;
	smooth?: boolean;
	xLabels?: null | string[];
	lines:
		| null
		| {
				name: string;
				values: null | number[];
				color?: string;
				dashed?: boolean;
				area?: boolean;
		  }[];
}

export interface XiriLinksData {
	data:
		| null
		| {
				action: string;
				url: string;
				type: string;
				color: string;
				disabled: boolean;
				default: boolean;
				hint: string;
				target: string;
				tabIndex?: null | number;
				icon?: string;
				text?: string;
				filename?: string;
				/**
				 * Nutzdaten aus WithData
				 */
				data?: {
					[k: string]: unknown;
				};
				hide?: boolean;
				autoLoad?: boolean;
				selectMin?: null | number;
				selectMax?: null | number;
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

export interface XiriPageHeaderData {
	title: string;
	subtitle?: string;
	icon?: string;
	iconColor?: string;
	buttons?: {
		class: string;
		buttons:
			| null
			| {
					action: string;
					url: string;
					type: string;
					color: string;
					disabled: boolean;
					default: boolean;
					hint: string;
					target: string;
					tabIndex?: null | number;
					icon?: string;
					text?: string;
					filename?: string;
					/**
					 * Nutzdaten aus WithData
					 */
					data?: {
						[k: string]: unknown;
					};
					hide?: boolean;
					autoLoad?: boolean;
					selectMin?: null | number;
					selectMax?: null | number;
			  }[];
	};
}

export interface XiriPiechartData {
	title?: string;
	compact?: boolean;
	donut?: boolean;
	nightingale?: boolean;
	nightingaleType?: string;
	slices:
		| null
		| {
				name: string;
				value: number;
				color?: string;
		  }[];
}

export interface XiriProgressData {
	label: string;
	current: number;
	total: number;
	value: number;
	color?: string;
	indeterminate?: boolean;
}

export interface XiriQueryData {
	fields:
		| null
		| {
				[k: string]: unknown;
		  }[];
	dyn: null | Record<string, unknown>[];
	url: null | string;
	buttonline: null | Record<string, unknown>;
	saveState: boolean;
	saveStateId: null | string;
	extra: null | {
		[k: string]: unknown;
	};
	collapsed?: boolean;
	showActiveFilters?: boolean;
	showResultCount?: boolean;
}

export interface XiriRadarchartData {
	title?: string;
	compact?: boolean;
	area?: boolean;
	indicators:
		| null
		| {
				name: string;
				max?: number;
		  }[];
	series:
		| null
		| {
				name: string;
				values: null | number[];
				color?: string;
		  }[];
}

export interface XiriSankeyData {
	title?: string;
	compact?: boolean;
	nodes:
		| null
		| {
				name: string;
				color?: string;
		  }[];
	links:
		| null
		| {
				source: string;
				target: string;
				value: number;
		  }[];
	orient?: string;
}

export interface XiriScatterchartData {
	title?: string;
	compact?: boolean;
	xLabel?: string;
	yLabel?: string;
	series:
		| null
		| {
				name: string;
				points:
					| null
					| {
							x: number;
							y: number;
							name?: string;
					  }[];
				color?: string;
		  }[];
}

export interface XiriSectionData {
	title?: string;
	subtitle?: string;
	icon?: string;
	iconColor?: string;
	collapsible?: boolean;
	collapsed?: boolean;
	buttons?: {
		class: string;
		buttons:
			| null
			| {
					action: string;
					url: string;
					type: string;
					color: string;
					disabled: boolean;
					default: boolean;
					hint: string;
					target: string;
					tabIndex?: null | number;
					icon?: string;
					text?: string;
					filename?: string;
					/**
					 * Nutzdaten aus WithData
					 */
					data?: {
						[k: string]: unknown;
					};
					hide?: boolean;
					autoLoad?: boolean;
					selectMin?: null | number;
					selectMax?: null | number;
			  }[];
	};
	components?: null | Record<string, unknown>[];
}

export type XiriSpacerData = null | {};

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

export interface XiriStepperData {
	url: string;
	steps:
		| null
		| {
				title: string;
				extra: {
					step: number;
				};
				fields:
					| null
					| {
							[k: string]: unknown;
					  }[];
				buttons:
					| null
					| {
							[k: string]: unknown;
					  }[];
		  }[];
}

export interface XiriTableData {
	hasFilter: boolean;
	fields:
		| null
		| {
				id: string;
				name: string;
				format: string;
				width?: string;
				minWidth?: string;
				hint?: string;
				display?: string;
				align?: string;
				header?: string;
				headerSpan?: number;
				search?: boolean;
				sort?: boolean;
				sticky?: boolean;
				footer?: string;
				editable?: boolean;
				editableOptions?:
					| null
					| {
							value: string;
							label: string;
							color?: string;
					  }[];
				editableOptionsUrl?: string;
				editableOptionsSearch?: boolean;
				editableSearchUrl?: string;
				cellObject?: string;
				/**
				 * bei format input auch null
				 */
				inputType?: null | string;
				inputRequired?: null | boolean;
				inputLang?: null | string;
				inputPaste?: null | boolean;
				textPrefix?: string;
				textSuffix?: string;
				/**
				 * Index = Button-Key, Lücken sind null
				 */
				buttons?:
					| null
					| (null | {
							icon: string;
							color: string;
							hint: string;
							action: string;
							target?: string;
							menuItems?:
								| null
								| {
										action: string;
										icon: string;
										color: string;
										text: string;
								  }[];
					  })[];
				/**
				 * Wert → {icon, color, hint, …Optionen}
				 */
				icons?: {
					[k: string]: {
						[k: string]: unknown;
					};
				};
		  }[];
	options: {
		class?: string;
		title?: string;
		textNoData?: string;
		emptyState?: null | {
			icon: string;
			iconColor: string;
			title: string;
			description?: string;
			button?: null | {
				action: string;
				url: string;
				type: string;
				color: string;
				disabled: boolean;
				default: boolean;
				hint: string;
				target: string;
				tabIndex?: null | number;
				icon?: string;
				text?: string;
				filename?: string;
				/**
				 * Nutzdaten aus WithData
				 */
				data?: {
					[k: string]: unknown;
				};
				hide?: boolean;
				autoLoad?: boolean;
				selectMin?: null | number;
				selectMax?: null | number;
			};
		};
		itemsPerPage?: number;
		pageSizes?: null | number[];
		/**
		 * ButtonsTop samt CSV-/Excel-Button
		 */
		buttons?: null | {
			buttons:
				| null
				| {
						action: string;
						url: string;
						type: string;
						color: string;
						disabled: boolean;
						default: boolean;
						hint: string;
						target: string;
						tabIndex?: null | number;
						icon?: string;
						text?: string;
						filename?: string;
						/**
						 * Nutzdaten aus WithData
						 */
						data?: {
							[k: string]: unknown;
						};
						hide?: boolean;
						autoLoad?: boolean;
						selectMin?: null | number;
						selectMax?: null | number;
				  }[];
		};
		reload?: boolean;
		dense?: boolean;
		density?: string;
		pagination?: boolean;
		search?: boolean;
		minWidth?: string;
		query?: boolean;
		csv?: boolean;
		saveState?: boolean;
		saveStateId?: string;
		saveInput?: string;
		saveInputUrl?: string;
		borders?: boolean;
		bordersHeader?: boolean;
		flat?: boolean;
		select?: boolean;
		selectButtons?:
			| null
			| {
					action: string;
					url: string;
					type: string;
					color: string;
					disabled: boolean;
					default: boolean;
					hint: string;
					target: string;
					tabIndex?: null | number;
					icon?: string;
					text?: string;
					filename?: string;
					/**
					 * Nutzdaten aus WithData
					 */
					data?: {
						[k: string]: unknown;
					};
					hide?: boolean;
					autoLoad?: boolean;
					selectMin?: null | number;
					selectMax?: null | number;
			  }[];
		bulkActions?:
			| null
			| {
					action: string;
					url: string;
					type: string;
					color: string;
					disabled: boolean;
					default: boolean;
					hint: string;
					target: string;
					tabIndex?: null | number;
					icon?: string;
					text?: string;
					filename?: string;
					/**
					 * Nutzdaten aus WithData
					 */
					data?: {
						[k: string]: unknown;
					};
					hide?: boolean;
					autoLoad?: boolean;
					selectMin?: null | number;
					selectMax?: null | number;
			  }[];
		selectAllResults?: boolean;
		stickyBulkBar?: boolean;
		footer?: boolean;
		serverSide?: boolean;
		scrollHeight?: string;
		editUrl?: string;
		reorderUrl?: string;
		tree?: null | {
			idField: string;
			parentIdField: string;
			collapseAllByDefault: boolean;
			showCounts: boolean;
			treeColumn?: string;
			persistStateKey?: string;
			addSubUrl?: string;
			addSubField?: string;
		};
	};
	url: null | string;
	/**
	 * Zeilen; null mit SetURL
	 */
	data:
		| null
		| {
				[k: string]: unknown;
		  }[];
	/**
	 * immer null
	 */
	components:
		| null
		| {
				[k: string]: unknown;
		  }[];
}

export interface XiriTabsData {
	tabs:
		| null
		| {
				label: string;
				icon?: string;
				disabled?: boolean;
				lazy?: boolean;
				unload?: boolean;
				noPadding?: boolean;
				data: null | Record<string, unknown>[];
		  }[];
	selectedIndex?: number;
	dynamicHeight?: boolean;
	animationDuration?: string;
	lazy?: boolean;
	unload?: boolean;
	headerPosition?: string;
	alignTabs?: string;
	stretchTabs?: boolean;
}

export interface XiriTachotimeData {
	header: string;
	data:
		| null
		| {
				date: string;
				minDate: number;
				maxDate: number;
				/**
				 * [start, end, activity, duration]
				 */
				data: null | (null | unknown[])[];
				/**
				 * [start, end, length, {driving, duration, start, end}]
				 */
				driveblocks: null | (null | unknown[])[];
				/**
				 * [start, end, unknown, {duration, start, end}]
				 */
				drivedays: null | (null | unknown[])[];
				durationDriving: number;
				durationWorking: number;
				durationBreak: number;
				durationAvailable: number;
				durationTotal: number;
		  }[];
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

export interface XiriToolbarData {
	title?: string;
	icon?: string;
	/**
	 * true oder {placeholder}
	 */
	search?: boolean | {};
	buttons?: {
		class: string;
		buttons:
			| null
			| {
					action: string;
					url: string;
					type: string;
					color: string;
					disabled: boolean;
					default: boolean;
					hint: string;
					target: string;
					tabIndex?: null | number;
					icon?: string;
					text?: string;
					filename?: string;
					/**
					 * Nutzdaten aus WithData
					 */
					data?: {
						[k: string]: unknown;
					};
					hide?: boolean;
					autoLoad?: boolean;
					selectMin?: null | number;
					selectMax?: null | number;
			  }[];
	};
}

export interface XiriTreeData {
	title?: string;
	compact?: boolean;
	root?: {
		name: string;
		value?: number;
		collapsed?: boolean;
		/**
		 * NodeData
		 */
		children?:
			| null
			| {
					[k: string]: unknown;
			  }[];
	};
	orient?: string;
	layout?: string;
}

/** Bekannte data-Keys je Komponententyp; Basis der Dev-Warnung bei unbekannten Feldern. */
export const XIRI_DATA_KEYS: Readonly<Record<string, readonly string[]>> = {
	barchart: [ 'title', 'compact', 'color', 'xLabelRotate', 'yMin', 'yMax', 'showValues', 'labelPosition', 'horizontal', 'bars', 'points' ],
	bulletchart: [ 'title', 'compact', 'color', 'value', 'target', 'max', 'label' ],
	buttonline: [ 'class', 'buttons' ],
	calendar: [ 'title', 'compact', 'range', 'cells', 'min', 'max', 'colorRange', 'cellSize' ],
	callout: [ 'tone', 'text', 'title', 'icon', 'actions', 'dismissible', 'compact' ],
	card: [ 'header', 'headerSub', 'headerIcon', 'headerIconColor', 'type', 'buttonsTop', 'buttonsBottom', 'collapsible', 'collapsed', 'maxHeight', 'padding', 'flat', 'url', 'reload', 'components', 'fields', 'data', 'dense', 'forceMinWidth', 'showHeader', 'content' ],
	chat: [ 'url', 'stream', 'poll', 'placeholder', 'maxLength', 'height', 'readonly', 'messages', 'cursor', 'hasOlder', 'activity' ],
	container: [ 'components' ],
	'description-list': [ 'items', 'columns', 'layout' ],
	divider: [ 'text', 'icon', 'spacing' ],
	'empty-state': [ 'icon', 'iconColor', 'title', 'description', 'button' ],
	expansion: [ 'panels', 'multi', 'displayMode', 'togglePosition', 'hideToggle', 'lazy', 'unload' ],
	form: [ 'header', 'url', 'fields', 'buttons' ],
	gantt: [ 'title', 'compact', 'rows', 'tasks', 'rangeStart', 'rangeEnd' ],
	gaugechart: [ 'title', 'compact', 'color', 'value', 'min', 'max', 'label' ],
	header: [ 'text', 'color', 'size' ],
	heatmap: [ 'title', 'compact', 'xLabelRotate', 'xLabels', 'yLabels', 'cells', 'min', 'max', 'colorRange', 'showValues' ],
	html: [ 'html' ],
	imagetext: [ 'url', 'info', 'header', 'headerSub', 'headerIcon', 'headerIconColor', 'compact' ],
	infopoint: [ 'info', 'text', 'icon', 'iconColor', 'iconSet', 'url', 'urlParams', 'dense', 'compact', 'html' ],
	infotext: [ 'text', 'html' ],
	linechart: [ 'title', 'compact', 'color', 'xLabelRotate', 'yMin', 'yMax', 'smooth', 'xLabels', 'lines' ],
	links: [ 'data', 'header', 'headerSub', 'headerIcon', 'headerIconColor', 'compact' ],
	list: [ 'sections' ],
	markdown: [ 'text' ],
	'multi-stat': [ 'items', 'title', 'icon', 'iconColor', 'verticalItems' ],
	multiprogress: [ 'header', 'show', 'data', 'compact' ],
	'page-header': [ 'title', 'subtitle', 'icon', 'iconColor', 'buttons' ],
	piechart: [ 'title', 'compact', 'donut', 'nightingale', 'nightingaleType', 'slices' ],
	progress: [ 'label', 'current', 'total', 'value', 'color', 'indeterminate' ],
	query: [ 'fields', 'dyn', 'url', 'buttonline', 'saveState', 'saveStateId', 'extra', 'collapsed', 'showActiveFilters', 'showResultCount' ],
	radarchart: [ 'title', 'compact', 'area', 'indicators', 'series' ],
	sankey: [ 'title', 'compact', 'nodes', 'links', 'orient' ],
	scatterchart: [ 'title', 'compact', 'xLabel', 'yLabel', 'series' ],
	section: [ 'title', 'subtitle', 'icon', 'iconColor', 'collapsible', 'collapsed', 'buttons', 'components' ],
	spacer: [  ],
	stat: [ 'value', 'label', 'compact', 'icon', 'iconColor', 'trend', 'prefix', 'suffix', 'color', 'reference', 'link' ],
	'stat-grid': [ 'stats', 'columns', 'title' ],
	status: [ 'label', 'tone', 'variant', 'icon', 'hint', 'ariaLabel' ],
	stepper: [ 'url', 'steps' ],
	table: [ 'hasFilter', 'fields', 'options', 'url', 'data', 'components' ],
	tabs: [ 'tabs', 'selectedIndex', 'dynamicHeight', 'animationDuration', 'lazy', 'unload', 'headerPosition', 'alignTabs', 'stretchTabs' ],
	tachotime: [ 'header', 'data' ],
	timeline: [ 'items', 'orientation' ],
	toolbar: [ 'title', 'icon', 'search', 'buttons' ],
	tree: [ 'title', 'compact', 'root', 'orient', 'layout' ],
};

/** data-Keys einer Komponente mit SetURL (Daten werden nachgeladen). */
export const XIRI_LAZY_KEYS: readonly string[] = [ 'url', 'reload' ];
