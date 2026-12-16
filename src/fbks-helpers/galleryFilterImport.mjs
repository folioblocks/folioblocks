export const getBlockFilterCategories = (blockAttributes = {}) => {
	const assignedCategories = Array.isArray(blockAttributes.filterCategories)
		? blockAttributes.filterCategories
				.map((category) =>
					typeof category === 'string' ? category.trim() : ''
				)
				.filter(Boolean)
		: [];

	if (assignedCategories.length > 0) {
		return [...new Set(assignedCategories)];
	}

	const legacyCategory =
		typeof blockAttributes.filterCategory === 'string'
			? blockAttributes.filterCategory.trim()
			: '';
	return legacyCategory ? [legacyCategory] : [];
};

export const parseFilterInput = (filtersInput = '') =>
	filtersInput
		.split(',')
		.map((item) => item.trim())
		.filter(Boolean);

export function mergeGalleryFilters(gallery, labels) {
	const existing = parseFilterInput(gallery.attributes.filtersInput);
	const names = new Map(existing.map((name) => [name.toLowerCase(), name]));
	const initialSize = names.size;
	const updates = {};
	const imported = new Set();
	const skipped = new Set();
	let images = 0;
	for (const { name, clientId, attributes } of gallery.innerBlocks) {
		if (name !== 'folioblocks/pb-image-block') continue;
		const assigned = getBlockFilterCategories(attributes);
		const next = [...assigned];
		let matched = false;
		for (const raw of labels[attributes.id] || []) {
			const label = raw.trim();
			const key = label.toLowerCase();
			// Gallery filters use commas as separators and reserve "all".
			if (!label || label.includes(',') || key === 'all') {
				skipped.add(label);
				continue;
			}
			if (!names.has(key)) names.set(key, label);
			const canonical = names.get(key);
			if (!next.some((value) => value.toLowerCase() === key))
				next.push(canonical);
			imported.add(key);
			matched = true;
		}
		if (matched) images++;
		if (next.length !== assigned.length) {
			updates[clientId] = { filterCategories: next, filterCategory: next[0] };
		}
	}
	const added = [...names.values()].slice(initialSize);
	if (added.length) {
		const filterCategories = [...existing, ...added];
		updates[gallery.clientId] = {
			filtersInput: filterCategories.join(', '),
			filterCategories,
		};
	}
	return { updates, count: imported.size, images, skipped: skipped.size };
}
