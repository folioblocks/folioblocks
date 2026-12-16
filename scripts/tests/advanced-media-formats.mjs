import assert from 'node:assert/strict';
import test from 'node:test';
import {
	fileExtension,
	formatOptions,
	formatFilters,
	selectedFormats,
	normalizeFormats,
} from '../../src/advanced-media-library/formats.mjs';
import {
	initialWorkspace,
	normalizePreferences,
	readQuery,
	workspaceUrl,
} from '../../src/advanced-media-library/workspace.mjs';
test('format values are exact MIME types, canonical, deduplicated and bounded', () => {
	assert.deepEqual(
		normalizeFormats([
			'IMAGE/PNG',
			'image/png',
			'image/%',
			'image/*',
			null,
			'not-a-mime',
			'audio/mp4',
		]),
		['audio/mp4', 'image/png']
	);
	assert.equal(
		normalizeFormats(Array.from({ length: 60 }, (_, i) => 'image/type' + i))
			.length,
		50
	);
});
test('format choices are scoped by group; stale active links remain removable without mutating totals', () => {
	const records = [
		{ mime: 'image/png', count: 3, group: 'image' },
		{ mime: 'audio/mpeg', count: 2, group: 'audio' },
		{ mime: 'application/pdf', count: 1, group: 'document' },
	];
	const options = formatOptions(records, 'image', ['image/webp']);
	assert.deepEqual(
		options.map((option) => option.value),
		['image/png', 'image/webp']
	);
	assert.ok(options[0].label.includes('PNG (.png)'));
	assert.ok(options[0].label.endsWith('3'));
	assert.ok(options[1].label.endsWith('0'));
	assert.equal(records.length, 3);
	assert.equal(formatOptions(records, 'all').length, 3);
});
test('format filter survives URLs and initial views, never becomes a personal preference', () => {
	const initial = initialWorkspace(
		'https://example.test/wp-admin/upload.php?page=fbks-advanced-media&fbks_formats=image%2Fpng,image%2Fwebp',
		null
	);
	assert.deepEqual(selectedFormats(initial.view), ['image/png', 'image/webp']);
	assert.deepEqual(
		readQuery(
			workspaceUrl(
				'https://example.test/?page=fbks-advanced-media',
				initial.query
			),
			initial.preferences
		),
		initial.query
	);
	assert.equal(
		normalizePreferences({ ...initial.preferences, formats: ['image/png'] })
			.formats,
		undefined
	);
	assert.deepEqual(formatFilters([]), []);
	assert.deepEqual(
		selectedFormats({
			filters: [{ field: 'mime_type', operator: 'contains', value: '.png' }],
		}),
		[]
	);
});

test('rating and color class filters survive URL navigation with format filters', () => {
	const href = 'https://example.test/wp-admin/upload.php?page=fbks-advanced-media&fbks_ratings=5,4,5,0&fbks_color_classes=2,9&fbks_formats=image%2Fjpeg';
	const { query, view } = initialWorkspace(href, normalizePreferences({}));
	assert.deepEqual(query.ratings, [4, 5]);
	assert.deepEqual(query.color_classes, [2]);
	assert.deepEqual(view.filters, [
		{ field: 'format', operator: 'isAny', value: ['image/jpeg'] },
		{ field: 'rating', operator: 'isAny', value: ['rating-4', 'rating-5'] },
		{ field: 'color_class', operator: 'isAny', value: ['fbks-class-2'] },
	]);
	assert.deepEqual(readQuery(workspaceUrl(href, query), normalizePreferences({})), query);
});

test('file cards use the actual extension and fall back to known MIME formats', () => {
	assert.equal(fileExtension({source_url: '/files/report.docx?download=1#top'}), 'DOCX');
	assert.equal(fileExtension({mime_type: 'application/pdf'}), 'PDF');
	assert.equal(fileExtension({mime_type: 'audio/mpeg'}), 'MP3');
	assert.equal(fileExtension({source_url: '/sound.m4a', mime_type: 'audio/mp4'}), 'M4A');
	assert.equal(fileExtension({source_url: '/file?next=.pdf'}), '');
});

test('file labels cover iWork, Excel and audio/video beyond MP3 and MP4', () => {
	for (const [mime_type, label] of [
		['application/vnd.apple.pages', 'PAGES'],
		['application/vnd.apple.numbers', 'NUMBERS'],
		['application/vnd.apple.keynote', 'KEY'],
		['application/vnd.ms-excel', 'XLS'],
		['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'XLSX'],
		['audio/flac', 'FLAC'],
		['video/webm', 'WEBM'],
	]) assert.equal(fileExtension({ mime_type }), label);
	assert.equal(fileExtension({
		source_url: '/download?id=2',
		media_details: { file: '2026/12/interview.m4a' },
		mime_type: 'audio/mpeg',
	}), 'M4A');
});
