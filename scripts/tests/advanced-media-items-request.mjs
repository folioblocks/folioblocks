import assert from 'node:assert/strict';
import test from 'node:test';
import { requestItems } from '../../src/advanced-media-library/items-request.mjs';

test('initial, unchanged, restored and cleared searches load synchronously', () => {
	const previous = { current: null };
	const calls = [];
	for (const [search, navigation] of [['sea', 0], ['sea', 0], ['sky', 1], ['', 1]]) {
		const cancel = requestItems(previous, search, navigation, (signal) => calls.push(signal));
		assert.equal(calls.at(-1).aborted, false);
		cancel();
		assert.equal(calls.at(-1).aborted, true);
	}
	assert.equal(calls.length, 4);
});

test('typing waits for the last keystroke and navigation cancels pending searches', (t) => {
	t.mock.timers.enable({ apis: ['setTimeout'] });
	const previous = { current: null };
	const calls = [];
	const load = (search) => requestItems(previous, search, 0, () => calls.push(search));
	load('')();
	const cancel = load('s');
	t.mock.timers.tick(150);
	cancel();
	const stop = load('sea');
	t.mock.timers.tick(249);
	assert.deepEqual(calls, ['']);
	t.mock.timers.tick(1);
	assert.deepEqual(calls, ['', 'sea']);
	stop();
	load('seas')();
	// A filter change with the same search should take effect immediately.
	load('seas')();
	assert.deepEqual(calls, ['', 'sea', 'seas']);
	t.mock.timers.tick(500);
	assert.equal(calls.length, 3);
});
