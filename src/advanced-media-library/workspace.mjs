import { metadataFilters, normalizeMetadataChoices } from './metadata-filters.mjs';
import { normalizeFormats, formatFilters } from './formats.mjs';
/** Versioned, allowlisted workspace state. URLs contain queries, never selections. */
export const mediaPageSizes = [10, 20, 50, 100];
export const defaultMediaPageSize = 50;
const normalizePageSize = (value, fallback = defaultMediaPageSize) =>
	value === 40
		? defaultMediaPageSize
		: mediaPageSizes.includes(value)
			? value
			: fallback;
const fields = ['format', 'date', 'fbks_categories', 'fbks_tags', 'rating', 'color_class'];
const integer = (value, fallback, min, max) => {
	const number = Number(value);
	return Number.isSafeInteger(number) && number >= min && number <= max
		? number
		: fallback;
};
export function normalizeLayout(value = {}) {
	const layout = {};
	if (['contain', 'cover'].includes(value?.mediaFit))
		layout.mediaFit = value.mediaFit;
	if ([120, 170, 230, 290, 350, 430].includes(value?.previewSize))
		layout.previewSize = value.previewSize;
	if (['compact', 'balanced', 'comfortable'].includes(value?.density))
		layout.density = value.density;
	if (
		['1/1', '4/3', '3/4', '3/2', '2/3', '16/9', '9/16'].includes(
			value?.aspectRatio
		)
	)
		layout.aspectRatio = value.aspectRatio;
	return layout;
}
export function normalizePreferences(value) {
	const source = value?.version === 1 ? value : {};
	return {
		version: 1,
		type: source.type === 'table' ? 'table' : 'grid',
		perPage: normalizePageSize(source.perPage),
		sort: {
			field: source.sort?.field === 'title' ? 'title' : 'date',
			direction: source.sort?.direction === 'asc' ? 'asc' : 'desc',
		},
		layouts: {
			grid: { mediaFit: 'contain', ...normalizeLayout(source.layouts?.grid) },
			table: normalizeLayout(source.layouts?.table),
		},
		showTitle: source.showTitle !== false,
		fields: Array.isArray(source.fields)
			? [
					...new Set(
						source.fields
							.map((field) => (field === 'mime_type' ? 'format' : field))
							.filter((field) => fields.includes(field))
					),
				]
			: ['format', 'date'],
		collapsed: Array.isArray(source.collapsed)
			? [
					...new Set(
						source.collapsed.filter(
							(id) => integer(id, 0, 1, Number.MAX_SAFE_INTEGER) === id
						)
					),
				].slice(0, 2000)
			: [],
	};
}
export function readQuery(href, preferences) {
	const params = new URL(href).searchParams;
	return {
		fileType: ['all', 'image', 'video', 'audio', 'document'].includes(
			params.get('fbks_type')
		)
			? params.get('fbks_type')
			: 'all',
		category: integer(
			params.get('fbks_category'),
			0,
			0,
			Number.MAX_SAFE_INTEGER
		),
		activeTag: integer(params.get('fbks_tag'), 0, 0, Number.MAX_SAFE_INTEGER),
		page: integer(params.get('fbks_page'), 1, 1, 1000000),
		search: (params.get('fbks_search') || '').slice(0, 1000),
		formats: normalizeFormats((params.get('fbks_formats') || '').split(',')),
		...Object.fromEntries(
			[['ratings', 5], ['color_classes', 8]].flatMap(([key, max]) => {
				const choices = normalizeMetadataChoices((params.get('fbks_' + key) || '').split(','), max);
				return choices.length ? [[key, choices]] : [];
			})
		),
		perPage: normalizePageSize(
			Number(params.get('fbks_per_page')),
			preferences.perPage
		),
		sort: {
			field: ['date', 'title'].includes(params.get('fbks_orderby'))
				? params.get('fbks_orderby')
				: preferences.sort.field,
			direction: ['asc', 'desc'].includes(params.get('fbks_order'))
				? params.get('fbks_order')
				: preferences.sort.direction,
		},
	};
}
export function workspaceUrl(href, query) {
	const url = new URL(href);
	const values = {
		type: query.fileType === 'all' ? '' : query.fileType,
		category: query.category || '',
		tag: query.activeTag || '',
		page: query.page,
		search: query.search,
		formats: normalizeFormats(query.formats).join(','),
		ratings: normalizeMetadataChoices(query.ratings, 5).join(','),
		color_classes: normalizeMetadataChoices(query.color_classes, 8).join(','),
		per_page: query.perPage,
		orderby: query.sort.field,
		order: query.sort.direction,
	};
	for (const [key, value] of Object.entries(values)) {
		if (value === '') url.searchParams.delete(`fbks_${key}`);
		else url.searchParams.set(`fbks_${key}`, String(value));
	}
	return url.href;
}
export function initialWorkspace(href, saved) {
	const preferences = normalizePreferences(saved);
	const query = readQuery(href, preferences);
	return {
		preferences,
		query,
		view: {
			type: preferences.type,
			search: query.search,
			page: query.page,
			perPage: query.perPage,
			sort: query.sort,
			titleField: 'title',
			showTitle: preferences.showTitle,
			mediaField: 'preview',
			layout: preferences.layouts[preferences.type],
			fields: preferences.fields,
			filters: [...formatFilters(query.formats), ...metadataFilters(query)],
		},
	};
}
