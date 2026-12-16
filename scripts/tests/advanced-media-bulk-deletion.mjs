import assert from 'node:assert/strict';
import test from 'node:test';
import { deleteSelectedMedia, getBulkDeletionTargets } from '../../src/advanced-media-library/bulk-deletion.mjs';

const items = [
	{ id: 11, fbks_can_delete: true, fbks_can_trash: false },
	{ id: 22, fbks_can_delete: true, fbks_can_trash: true },
	{ id: 33, fbks_can_delete: false, fbks_can_trash: false },
	{ id: 44, fbks_can_delete: true, fbks_can_trash: false },
];

test('confirm only distinct explicit selections and capture the trash modes', () => {
	assert.deepEqual(getBulkDeletionTargets(items, ['22', '11', 22]), [
		{ id: 22, force: false },
		{ id: 11, force: true },
	]);
	assert.deepEqual(getBulkDeletionTargets(items, []), []);
	assert.deepEqual(getBulkDeletionTargets(items, ['11', '33']), []);
	assert.deepEqual(getBulkDeletionTargets(items, ['11', '99']), []);
});

test('send only confirmed requests; continue after failure without retrying', async () => {
	const targets = getBulkDeletionTargets(items, ['11', '22']);
	const requests = [];
	const result = await deleteSelectedMedia(targets, async (request) => {
		requests.push(request);
		if (request.path.endsWith('/11')) throw new Error('Deletion denied by server');
		return { id: 22, permanent: false };
	});
	assert.deepEqual(requests, [
		{ path: '/folioblocks/v1/media-library/items/11', method: 'DELETE', data: { force: true } },
		{ path: '/folioblocks/v1/media-library/items/22', method: 'DELETE', data: { force: false } },
	]);
	assert.deepEqual(result, { deleted: [22], failed: [11] });
});

test('do not claim a deletion when the reply does not confirm the intended result', async () => {
	const targets = getBulkDeletionTargets(items, ['22']);
	assert.deepEqual(await deleteSelectedMedia(targets, async () => ({ id: 22, permanent: true })), {
		deleted: [],
		failed: [22],
	});
});
