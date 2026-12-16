// Keep the last query per mounted view. Back/Forward restores search immediately.
export function requestItems(previous, search, navigation, load) {
	const controller = new AbortController();
	const typing =
		search &&
		previous.current?.navigation === navigation &&
		previous.current?.search !== search;
	previous.current = { search, navigation };

	let timer;
	if (typing) {
		timer = setTimeout(() => load(controller.signal), 250);
	} else {
		load(controller.signal);
	}

	return () => {
		clearTimeout(timer);
		controller.abort();
	};
}
