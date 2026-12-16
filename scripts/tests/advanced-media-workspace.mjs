import assert from 'node:assert/strict';
import test from 'node:test';
import {
	initialWorkspace,
	normalizePreferences,
	readQuery,
	workspaceUrl,
} from '../../src/advanced-media-library/workspace.mjs';
const base =
	'https://example.test/wp-admin/upload.php?page=fbks-advanced-media&unrelated=kept#anchor';
test('preferences reject stale versions, unknown fields, hidden required fields and malformed values', () => {
	assert.equal(
		normalizePreferences({ version: 2, type: 'table' }).type,
		'grid'
	);
	const prefs = normalizePreferences({
		version: 1,
		type: 'table',
		perPage: 999,
		fields: ['title', 'preview', 'date', 'date', 'malicious'],
		layouts: {
			grid: {
				previewSize: 430,
				mediaFit: 'cover',
				density: 'compact',
				evil: 'x',
			},
		},
		collapsed: [1, 1, '2', -4, 3],
		selection: [9],
	});
	assert.equal(prefs.perPage, 50);
	assert.deepEqual(prefs.fields, ['date']);
	assert.deepEqual(prefs.collapsed, [1, 3]);
	assert.equal(prefs.layouts.grid.previewSize, 430);
	assert.equal(prefs.layouts.grid.evil, undefined);
	assert.equal(prefs.selection, undefined);
});
test('query URL round-trips search and filters while preserving WordPress routing and unrelated parameters', () => {
	const prefs = normalizePreferences(null);
	const query = {
		fileType: 'image',
		formats: [],
		category: 10,
		activeTag: 20,
		page: 3,
		search: 'Sports & portraits / + é',
		perPage: 20,
		sort: { field: 'title', direction: 'asc' },
	};
	const href = workspaceUrl(base, query);
	assert.deepEqual(readQuery(href, prefs), query);
	assert.equal(new URL(href).searchParams.get('page'), 'fbks-advanced-media');
	assert.equal(new URL(href).searchParams.get('unrelated'), 'kept');
	assert.equal(new URL(href).hash, '#anchor');
	assert.equal(workspaceUrl(href, query), href);
	const cleared = new URL(
		workspaceUrl(href, {
			...query,
			fileType: 'all',
			category: 0,
			activeTag: 0,
			search: '',
		})
	);
	assert.equal(cleared.searchParams.has('fbks_category'), false);
	assert.equal(cleared.searchParams.has('fbks_search'), false);
});
test('URL query overrides saved sorting and page size; presentation remains personal and selection is absent', () => {
	const saved = normalizePreferences({
		version: 1,
		type: 'table',
		perPage: 100,
		sort: { field: 'title', direction: 'asc' },
		layouts: {
			grid: { mediaFit: 'cover', previewSize: 350 },
			table: { density: 'compact' },
		},
		collapsed: [10],
	});
	const initial = initialWorkspace(base + '&fbks_page=4', saved); // fragment remains a fragment, not a query
	assert.equal(initial.view.type, 'table');
	assert.equal(initial.view.page, 1);
	const linked = initialWorkspace(
		base.replace(
			'#anchor',
			'&fbks_page=4&fbks_per_page=20&fbks_orderby=date&fbks_order=desc'
		),
		saved
	);
	assert.equal(linked.view.page, 4);
	assert.equal(linked.view.perPage, 20);
	assert.equal(linked.view.sort.field, 'date');
	assert.equal(linked.view.layout.density, 'compact');
	assert.deepEqual(linked.preferences.collapsed, [10]);
	assert.equal(linked.selection, undefined);
});
test('invalid query input falls back safely instead of forwarding arbitrary REST parameters', () => {
	const query = readQuery(
		'https://example.test/?fbks_page=-1&fbks_category=1.5&fbks_tag=Infinity&fbks_per_page=500&fbks_type=anything&fbks_orderby=author',
		normalizePreferences(null)
	);
	assert.equal(query.page, 1);
	assert.equal(query.category, 0);
	assert.equal(query.activeTag, 0);
	assert.equal(query.perPage, 50);
	assert.equal(query.fileType, 'all');
	assert.equal(query.sort.field, 'date');
});

test('legacy 40-item preferences and links migrate to 50', () => {
	const saved = normalizePreferences({ version: 1, perPage: 40 });
	assert.equal(saved.perPage, 50);
	assert.equal(
		readQuery('https://example.test/?fbks_per_page=40', {
			...saved,
			perPage: 20,
		}).perPage,
		50
	);
	for (const size of [10, 20, 50, 100]) {
		assert.equal(
			readQuery(`https://example.test/?fbks_per_page=${size}`, saved).perPage,
			size
		);
	}
});

test('dashboard titles default to visible and can be hidden without losing previews', () => {
	assert.equal(initialWorkspace(base, { version: 1 }).view.showTitle, true);
	const saved = normalizePreferences({ version: 1, showTitle: false, fields: [] });
	const { view } = initialWorkspace(base, saved);
	assert.equal(view.showTitle, false);
	assert.equal(view.mediaField, 'preview');
});
