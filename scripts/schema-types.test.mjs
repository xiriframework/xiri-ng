// Prüft, dass generated/xiri-data.ts zum Schema aus xiri-go passt (npm run schema:types erzeugt sie).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { generate, schemaPath, targetPath } from './schema-types.mjs';

test( 'generated/xiri-data.ts ist aktuell', async () => {
	const fresh = await generate( JSON.parse( readFileSync( schemaPath, 'utf8' ) ) );
	assert.equal( readFileSync( targetPath, 'utf8' ), fresh, 'veraltet: npm run golden:sync && npm run schema:types' );
} );

test( 'Interface und Keys je Typ aus $defs', async () => {
	const out = await generate( {
		$defs: {
			lazy: { type: 'object', properties: { url: { type: 'string' } }, required: [ 'url' ], additionalProperties: false },
			'stat-grid': { type: 'object', properties: { title: { type: 'string' }, columns: { type: 'integer' } }, additionalProperties: false },
		},
	} );
	assert.match( out, /export interface XiriStatGridData \{/ );
	assert.match( out, /export interface XiriLazyData \{/ );
	assert.match( out, /'stat-grid': \[ 'title', 'columns' \]/ );
	assert.doesNotMatch( out, /lazy: \[/, 'lazy ist kein Komponententyp' );
	assert.match( out, /export const XIRI_LAZY_KEYS: readonly string\[\] = \[ 'url' \];/ );
} );
