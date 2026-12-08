import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
	descendantIds,
	flattenCategories,
} from '../../src/advanced-media-library/organization.mjs';

const terms = [
	{ id: 1, name: 'Clients', parent: 0 },
	{ id: 2, name: 'Sports', parent: 1 },
	{ id: 3, name: 'Finals', parent: 2 },
	{ id: 4, name: 'Portfolio', parent: 0 },
	{ id: 5, name: 'Sports', parent: 4 },
];
test('duplicate folder names retain distinct full paths and nested depth', () => {
	const flattened = flattenCategories(terms);
	assert.equal(
		flattened.find((term) => term.id === 3).path,
		'Clients / Sports / Finals'
	);
	assert.equal(flattened.find((term) => term.id === 3).depth, 2);
	assert.equal(
		flattened.find((term) => term.id === 5).path,
		'Portfolio / Sports'
	);
});
test('parent editing excludes the category and its entire descendant subtree', () => {
	assert.deepEqual([...descendantIds(terms, 1)].sort(), [1, 2, 3]);
	assert.equal(descendantIds(terms, 1).has(5), false);
});
test('orphaned terms remain reachable and malformed cycles cannot loop forever', () => {
	assert.equal(
		flattenCategories([{ id: 6, parent: 99, name: 'Orphan' }])[0].depth,
		0
	);
	assert.deepEqual(
		flattenCategories([
			{ id: 7, parent: 8, name: 'A' },
			{ id: 8, parent: 7, name: 'B' },
		]),
		[]
	);
});
