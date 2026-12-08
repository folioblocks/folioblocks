import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
	folderPalette,
	solidFolderColor,
} from '../../src/advanced-media-library/folder-palette.mjs';
const fallback = [{ name: 'Fallback', color: '#112233' }];
test('theme names are retained and equivalent solid colors are deduplicated', () => {
	assert.deepEqual(
		folderPalette(
			[
				{ name: 'Theme', slug: 'brand', color: '#ABC' },
				{ name: 'Duplicate', color: '#aabbcc' },
				{ name: 'Custom', color: '#123456' },
			],
			fallback
		),
		[
			{ name: 'Theme', slug: 'brand', color: '#aabbcc' },
			{ name: 'Custom', slug: 'folder-1', color: '#123456' },
		]
	);
});
test('no palette or no usable colors falls back without changing a saved value', () => {
	assert.equal(folderPalette(undefined, fallback), fallback);
	assert.equal(
		folderPalette(
			[{ color: 'var(--missing)' }, { color: 'currentColor' }],
			fallback
		),
		fallback
	);
});
test('solid hex normalization does not require the editor or mutate palette records', () => {
	assert.equal(solidFolderColor('#ABCDEF'), '#abcdef');
	assert.equal(solidFolderColor('#abc'), '#aabbcc');
	assert.equal(solidFolderColor(undefined), null);
});
