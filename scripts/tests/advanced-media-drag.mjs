import assert from 'node:assert/strict';
import { test } from 'node:test';
import { draggedMediaIds } from '../../src/advanced-media-library/drag.mjs';

test('dragging a selected file carries the explicit selection once', () => {
	assert.deepEqual(draggedMediaIds(2, ['1', '2', '2']), [1, 2]);
});
test('dragging an unselected file does not include unrelated selections', () => {
	assert.deepEqual(draggedMediaIds(3, ['1', '2']), [3]);
	assert.deepEqual(draggedMediaIds(3, []), [3]);
});
test('invalid or oversized selections cannot become assignment requests', () => {
	assert.deepEqual(draggedMediaIds(0, []), []);
	assert.deepEqual(draggedMediaIds(1, ['1', 'invalid']), []);
	assert.deepEqual(
		draggedMediaIds(
			1,
			Array.from({ length: 101 }, (_, index) => String(index + 1))
		),
		[]
	);
});
