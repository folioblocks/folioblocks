import test from 'node:test';
import assert from 'node:assert/strict';
import { mergeGalleryFilters } from '../../src/fbks-helpers/galleryFilterImport.mjs';

const image = (clientId, id, extra = {}) => ({
	clientId,
	name: 'folioblocks/pb-image-block',
	attributes: { id, ...extra },
});
const gallery = {
	clientId: 'parent',
	attributes: { filtersInput: 'Manual, Sports' },
	innerBlocks: [
		image('a', 1, { filterCategory: 'Manual' }),
		image('b', 2),
		image('c', 1),
		image('d', 3),
		{ ...image('e', 1), name: 'folioblocks/pb-video-block' },
	],
};

test('merges direct labels without losing manual assignments or duplicating gallery filters', () => {
	const labels = { 1: ['sports', 'News', 'News'], 2: ['NEWS'], 4: ['Unused'] };
	const { updates, count, images } = mergeGalleryFilters(gallery, labels);
	assert.equal(count, 2);
	assert.equal(images, 3);
	assert.equal(updates.parent.filtersInput, 'Manual, Sports, News');
	assert.deepEqual(updates.a.filterCategories, ['Manual', 'Sports', 'News']);
	assert.equal(updates.a.filterCategory, 'Manual');
	assert.deepEqual(updates.b.filterCategories, ['News']);
	assert.deepEqual(updates.c.filterCategories, ['Sports', 'News']);
	assert.equal(updates.d, undefined);
	assert.equal(updates.e, undefined);
	const saved = {
		...gallery,
		attributes: updates.parent,
		innerBlocks: gallery.innerBlocks.map((block) => ({
			...block,
			attributes: { ...block.attributes, ...updates[block.clientId] },
		})),
	};
	assert.deepEqual(mergeGalleryFilters(saved, labels).updates, {});
	assert.equal(
		mergeGalleryFilters(saved, { 2: ['Landscape'] }).updates.parent
			.filtersInput,
		'Manual, Sports, News, Landscape'
	);
});

test('missing terms or incompatible labels leave manual filters and image blocks unchanged', () => {
	assert.deepEqual(mergeGalleryFilters(gallery, {}).updates, {});
	const { updates, skipped } = mergeGalleryFilters(gallery, {
		1: ['All', 'A, B'],
	});
	assert.equal(skipped, 2);
	assert.deepEqual(updates, {});
});
