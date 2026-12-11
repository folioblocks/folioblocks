const definitions = [
	['rating', 'ratings', 'rating-', 5],
	['color_class', 'color_classes', 'fbks-class-', 8],
];

export function metadataCriteria(filters = []) {
	return Object.fromEntries(definitions.flatMap(([field, param, prefix, max]) => {
		const value = filters.find((filter) => filter.field === field)?.value;
		const choices = Array.isArray(value) ? value : [value];
		const values = normalizeMetadataChoices(
			choices.filter((choice) => typeof choice === 'string' && choice.startsWith(prefix))
				.map((choice) => choice.slice(prefix.length)),
			max
		);
		return values.length ? [[param, values]] : [];
	}));
}

export function normalizeMetadataChoices(values = [], max) {
	return [...new Set(values.map(Number).filter((value) => Number.isInteger(value) && value >= 1 && value <= max))]
		.sort((a, b) => a - b);
}

export function metadataFilters(query) {
	return definitions.flatMap(([field, param, prefix, max]) => {
		const values = normalizeMetadataChoices(query[param], max);
		return values.length ? [{ field, operator: 'isAny', value: values.map((value) => prefix + value) }] : [];
	});
}
