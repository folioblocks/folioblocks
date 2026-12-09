import assert from 'node:assert/strict';
import test from 'node:test';
import {
	createDragScroller,
	dragScrollVelocity,
} from '../../src/advanced-media-library/drag-scroll.mjs';

test('edge speed is directional, bounded, and respects the admin toolbar', () => {
	assert.equal(dragScrollVelocity(400, 32, 800), 0);
	assert.equal(dragScrollVelocity(32, 32, 800), -1200);
	assert.equal(dragScrollVelocity(0, 32, 800), -1200);
	assert.equal(dragScrollVelocity(800, 32, 800), 1200);
	assert.ok(dragScrollVelocity(70, 32, 800) > -1200);
	assert.ok(dragScrollVelocity(70, 32, 800) < 0);
	assert.equal(dragScrollVelocity(NaN, 32, 800), 0);
	assert.equal(dragScrollVelocity(20, 40, 40), 0);
});
function fixture(canScroll = true) {
	const frames = new Map(),
		distances = [];
	let id = 0;
	const controller = createDragScroller({
		viewport: () => ({ top: 32, bottom: 800, width: 1200 }),
		scroll: (distance) => {
			distances.push(distance);
			return canScroll;
		},
		requestFrame: (callback) => {
			frames.set(++id, callback);
			return id;
		},
		cancelFrame: (frame) => frames.delete(frame),
	});
	return {
		controller,
		frames,
		distances,
		tick(time) {
			const [key, callback] = frames.entries().next().value;
			frames.delete(key);
			callback(time);
		},
	};
}
test('holding at an edge keeps scrolling without further drag events; elapsed time is bounded', () => {
	const f = fixture();
	f.controller.update({ x: 400, y: 20 });
	f.tick(0);
	f.tick(16);
	f.tick(10000);
	assert.equal(f.distances.length, 3);
	assert.ok(f.distances.every((distance) => distance < 0 && distance >= -38.4));
	assert.equal(f.frames.size, 1);
	f.controller.stop();
	assert.equal(f.frames.size, 0);
});
test('moving to the center or outside the browser cancels scrolling immediately', () => {
	const f = fixture();
	for (const point of [
		{ x: 400, y: 400 },
		{ x: -1, y: 20 },
		{ x: 400, y: -1 },
		{ x: 400, y: 801 },
	]) {
		f.controller.update({ x: 400, y: 790 });
		assert.equal(f.frames.size, 1);
		f.controller.update(point);
		assert.equal(f.frames.size, 0);
	}
	assert.equal(f.distances.length, 0);
});
test('reaching the scroll limit stops the frame loop and a later drag event can restart it', () => {
	const f = fixture(false);
	f.controller.update({ x: 400, y: 790 });
	f.tick(0);
	assert.ok(f.distances[0] > 0);
	assert.equal(f.frames.size, 0);
	f.controller.update({ x: 400, y: 20 });
	assert.equal(f.frames.size, 1);
	f.controller.stop();
	assert.equal(f.frames.size, 0);
});

test('slow edge movement accumulates to whole pixels instead of stopping on browser rounding', () => {
	const f = fixture();
	f.controller.update({ x: 400, y: 715 });
	for (let time = 0; time <= 1000; time += 16) f.tick(time);
	assert.ok(f.distances.length > 0);
	assert.ok(
		f.distances.every((distance) => Number.isInteger(distance) && distance > 0)
	);
	assert.equal(f.frames.size, 1);
	f.controller.stop();
});
