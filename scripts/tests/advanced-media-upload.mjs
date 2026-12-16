import assert from 'node:assert/strict';
import test from 'node:test';
import {
	assignUploads,
	pickerUploadRecords,
	uploadExtensions,
	uploadQueue,
	uploadTargets,
} from '../../src/advanced-media-library/upload-assignments.mjs';

const organization = {
	can_assign: true,
	categories: [
		{ id: 1, name: 'Portfolio', parent: 0 },
		{ id: 2, name: 'Sports', parent: 1 },
	],
	tags: [{ id: 3, name: 'Football' }],
};
const folder = { kind: 'category', id: 2, name: 'Portfolio / Sports' };
const tag = { kind: 'tag', id: 3, name: 'Football' };

test('only offer current destinations when assignment is allowed', () => {
	assert.deepEqual(uploadTargets(organization, 2, 3), [folder, tag]);
	assert.deepEqual(uploadTargets(organization, 2, 0), [folder]);
	assert.deepEqual(uploadTargets(organization, 0, 3), [tag]);
	assert.deepEqual(uploadTargets(organization, 0, 0), []);
	assert.deepEqual(uploadTargets(organization, 99, 99), []);
	assert.deepEqual(
		uploadTargets({ ...organization, can_assign: false }, 2, 3),
		[]
	);
});

test('only successful files use the choices made when queued, even after navigation', () => {
	const queue = uploadQueue();
	const first = {};
	const second = {};
	const unchecked = {};
	queue.added(first, [folder, tag]);
	queue.added({}, [folder]); // Failed upload has no success event.
	queue.added(second, [tag]);
	queue.added(unchecked, []);
	queue.success(Object.assign(second, { id: 20 }));
	queue.success(Object.assign(first, { id: 10 }));
	queue.success(Object.assign(unchecked, { id: 30 }));
	assert.deepEqual(queue.drain(), [
		{ ...tag, ids: [20, 10] },
		{ ...folder, ids: [10] },
	]);
	assert.deepEqual(queue.drain(), []);
});

test('retry only failed assignments and continue after independent request errors', async () => {
	const ids = Array.from({ length: 101 }, (_, index) => index + 1);
	const failures = await assignUploads(
		[
			{ ...folder, ids },
			{ ...tag, ids },
		],
		async ({ data }) => {
			assert.equal(data.operation, 'add');
			assert.ok(data.ids.length <= 100);
			assert.deepEqual(data.term_ids, [data.kind === 'tag' ? 3 : 2]);
			if (data.kind === 'category' && data.ids.includes(101)) throw new Error();
			return {
				results: data.ids.map((id) => ({
					id,
					status:
						data.kind === 'tag' && id === 1
							? 'failed'
							: id % 2
								? 'unchanged'
								: 'changed',
				})),
			};
		}
	);
	assert.deepEqual(failures, [
		{ ...folder, ids: [101] },
		{ ...tag, ids: [1] },
	]);
});

test('picker intersects site extensions with block MIME restrictions', () => {
	const types = {
		'jpg|jpeg': 'image/jpeg',
		png: 'image/png',
		mp4: 'video/mp4',
		mp3: 'audio/mpeg',
	};
	assert.equal(uploadExtensions(types, 'image'), 'jpg,jpeg,png');
	assert.equal(uploadExtensions(types, 'image', ['image/png']), 'png');
	assert.equal(uploadExtensions(types, 'video'), 'mp4');
	assert.equal(uploadExtensions(types, 'audio'), 'mp3');
	assert.equal(uploadExtensions(types, 'image', ['image/webp']), '');
});

test('picker keeps upload order, REST metadata and native fallback when a batch fails', async () => {
	const uploads = Array.from({ length: 101 }, (_, index) => ({
		id: index + 1,
		mime: 'image/jpeg',
		url: 'photo.jpg',
		title: 'Photo',
		width: 1200,
	}));
	const records = await pickerUploadRecords(uploads, async ({ path }) => {
		const query = new URL(path, 'https://example.test').searchParams;
		assert.equal(query.get('context'), 'edit');
		const ids = query.get('include').split(',').map(Number);
		if (ids.includes(101)) throw new Error();
		return ids
			.reverse()
			.map((id) => ({ id, folioblocks_media_metadata: { rating: 5 } }));
	});
	assert.deepEqual(
		records.map(({ id }) => id),
		uploads.map(({ id }) => id)
	);
	assert.equal(records[0].folioblocks_media_metadata.rating, 5);
	assert.equal(records[100].media_details.width, 1200);
	assert.equal(records[100].source_url, 'photo.jpg');
	assert.equal(records[100].mime_type, 'image/jpeg');
});
