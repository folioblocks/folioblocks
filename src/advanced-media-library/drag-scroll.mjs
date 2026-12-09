/** Viewport-edge scrolling for a live internal media drag. Speeds are pixels/second. */
export function dragScrollVelocity(y, top, bottom) {
	if (![y, top, bottom].every(Number.isFinite) || bottom <= top) return 0;
	const band = Math.min(88, (bottom - top) / 3);
	if (y < top + band) return -1200 * Math.min(1, (top + band - y) / band) ** 2;
	if (y > bottom - band)
		return 1200 * Math.min(1, (y - bottom + band) / band) ** 2;
	return 0;
}

/** Keep scrolling while held at the edge, even between native dragover events. */
export function createDragScroller({
	viewport,
	scroll,
	requestFrame,
	cancelFrame,
}) {
	let point = null;
	let frame = null;
	let lastTime = null;
	let remainder = 0;
	const stop = () => {
		if (frame !== null) cancelFrame(frame);
		frame = null;
		point = null;
		lastTime = null;
		remainder = 0;
	};
	const velocity = () => {
		const { top, bottom, width } = viewport();
		if (
			!point ||
			point.x < 0 ||
			point.x > width ||
			point.y < 0 ||
			point.y > bottom
		)
			return 0;
		return dragScrollVelocity(point.y, top, bottom);
	};
	const tick = (time) => {
		frame = null;
		const speed = velocity();
		if (!speed) {
			stop();
			return;
		}
		// Bound jumps after a suspended frame; scrolling is independent of refresh rate.
		const seconds =
			lastTime === null
				? 1 / 60
				: Math.min(32, Math.max(0, time - lastTime)) / 1000;
		lastTime = time;
		// Preserve subpixel movement near the band's edge instead of mistaking
		// browser rounding for reaching the end of the document.
		remainder += speed * seconds;
		const distance = Math.trunc(remainder);
		remainder -= distance;
		if (distance && !scroll(distance)) {
			stop();
			return;
		}
		frame = requestFrame(tick);
	};
	return {
		update(next) {
			point = next;
			if (!velocity()) {
				stop();
				return;
			}
			if (frame === null) frame = requestFrame(tick);
		},
		stop,
	};
}
