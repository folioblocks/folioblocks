export const MEDIA_DRAG_TYPE = 'application/x-folioblocks-media';

export function draggedMediaIds(id, selection) {
	const key = String(id);
	const source = selection.map(String).includes(key) ? selection : [key];
	const ids = [...new Set(source.map(Number))];
	return ids.length <= 100 &&
		ids.every((value) => Number.isSafeInteger(value) && value > 0)
		? ids
		: [];
}
