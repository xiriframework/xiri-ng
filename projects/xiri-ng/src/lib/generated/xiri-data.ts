// GENERIERT von npm run schema:types – nicht von Hand ändern. Quelle: xiri-go schema/xiri.schema.json

export interface XiriLazyData {
	url: string;
	reload?: null | boolean;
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

/** Bekannte data-Keys je Komponententyp; Basis der Dev-Warnung bei unbekannten Feldern. */
export const XIRI_DATA_KEYS: Readonly<Record<string, readonly string[]>> = {
	stat: [ 'value', 'label', 'compact', 'icon', 'iconColor', 'trend', 'prefix', 'suffix', 'color', 'reference', 'link' ],
};

/** data-Keys einer Komponente mit SetURL (Daten werden nachgeladen). */
export const XIRI_LAZY_KEYS: readonly string[] = [ 'url', 'reload' ];
