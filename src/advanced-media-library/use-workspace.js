import { metadataCriteria, metadataFilters } from './metadata-filters.mjs';
import { formatFilters, selectedFormats } from './formats.mjs';
import { useCallback, useEffect, useRef, useState } from '@wordpress/element';
import apiFetch from '@wordpress/api-fetch';
import {
	initialWorkspace,
	normalizePreferences,
	readQuery,
	workspaceUrl,
} from './workspace.mjs';

export function useWorkspace() {
	const [initial] = useState(() =>
		initialWorkspace(
			window.location.href,
			window.fbksMediaWorkspace?.preferences
		)
	);
	const [view, setView] = useState(initial.view);
	const [fileType, setFileType] = useState(initial.query.fileType);
	const [category, setCategory] = useState(initial.query.category);
	const [activeTag, setActiveTag] = useState(initial.query.activeTag);
	const [collapsed, setCollapsed] = useState(
		() => new Set(initial.preferences.collapsed)
	);
	const [layouts, setLayouts] = useState(initial.preferences.layouts);
	const [navigation, setNavigation] = useState(0);
	const [saveError, setSaveError] = useState(false);
	const preferences = normalizePreferences({
		version: 1,
		type: view.type,
		perPage: view.perPage,
		sort: view.sort,
		showTitle: view.showTitle,
		fields: view.fields,
		layouts: { ...layouts, [view.type]: view.layout },
		collapsed: [...collapsed],
	});
	const latestPreferences = useRef(preferences);
	latestPreferences.current = preferences;
	const signature = JSON.stringify(preferences);
	const lastSaved = useRef(JSON.stringify(initial.preferences));
	const queue = useRef(Promise.resolve());
	const mounted = useRef(true);
	useEffect(() => {
		mounted.current = true;
		return () => {
			mounted.current = false;
		};
	}, []);
	const save = useCallback(() => {
		queue.current = queue.current.then(async () => {
			if (!mounted.current) return;
			const next = latestPreferences.current;
			const nextSignature = JSON.stringify(next);
			if (nextSignature === lastSaved.current) {
				setSaveError(false);
				return;
			}
			try {
				await apiFetch({
					path: '/folioblocks/v1/media-library/workspace',
					method: 'POST',
					data: { preferences: next },
				});
				lastSaved.current = nextSignature;
				if (mounted.current) setSaveError(false);
			} catch {
				if (mounted.current) setSaveError(true);
			}
		});
	}, []);
	useEffect(() => {
		if (signature === lastSaved.current) {
			setSaveError(false);
			return;
		}
		const timer = setTimeout(save, 600);
		return () => clearTimeout(timer);
	}, [signature, save]);

	const query = {
		fileType,
		category,
		activeTag,
		page: view.page,
		search: view.search,
		formats: selectedFormats(view),
		...metadataCriteria(view.filters),
		perPage: view.perPage,
		sort: view.sort,
	};
	const querySignature = JSON.stringify(query);
	const lastQuery = useRef(initial.query);
	const ready = useRef(false);
	const replaceNext = useRef(false);
	const lastSearchChange = useRef(0);
	useEffect(() => {
		const nextUrl = workspaceUrl(window.location.href, query);
		if (!ready.current) {
			ready.current = true;
			window.history.replaceState(window.history.state, '', nextUrl);
			lastQuery.current = query;
			return;
		}
		const previous = lastQuery.current;
		const searchOnly =
			previous.search !== query.search &&
			JSON.stringify({ ...previous, search: '', page: 1 }) ===
				JSON.stringify({ ...query, search: '', page: 1 });
		// Update immediately so refresh preserves even a freshly typed search.
		// Consecutive keystrokes replace one search entry rather than flooding Back.
		const now = Date.now();
		const replace =
			replaceNext.current ||
			(searchOnly && now - lastSearchChange.current < 1000);
		if (nextUrl !== window.location.href)
			window.history[replace ? 'replaceState' : 'pushState'](null, '', nextUrl);
		replaceNext.current = false;
		lastSearchChange.current = searchOnly ? now : 0;
		lastQuery.current = query;
	}, [querySignature, navigation]);
	useEffect(() => {
		const restore = () => {
			const next = readQuery(window.location.href, latestPreferences.current);
			lastQuery.current = next;
			lastSearchChange.current = 0;
			window.history.replaceState(
				window.history.state,
				'',
				workspaceUrl(window.location.href, next)
			);
			setFileType(next.fileType);
			setCategory(next.category);
			setActiveTag(next.activeTag);
			setView((previous) => ({
				...previous,
				page: next.page,
				search: next.search,
				filters: [...formatFilters(next.formats), ...metadataFilters(next)],
				perPage: next.perPage,
				sort: next.sort,
			}));
			setNavigation((value) => value + 1);
		};
		window.addEventListener('popstate', restore);
		return () => window.removeEventListener('popstate', restore);
	}, []);
	const rememberView = (next) => {
		setLayouts((previous) => ({
			...previous,
			[view.type]: view.layout,
			[next.type]: next.layout,
		}));
		setView(next);
	};
	return {
		view,
		setView,
		rememberView,
		fileType,
		setFileType,
		category,
		setCategory,
		activeTag,
		setActiveTag,
		collapsed,
		setCollapsed,
		navigation,
		saveError,
		retrySave: save,
		replaceNextUrl: () => {
			replaceNext.current = true;
		},
		defaultLayouts: {
			grid: { layout: preferences.layouts.grid },
			table: { layout: preferences.layouts.table },
		},
	};
}
