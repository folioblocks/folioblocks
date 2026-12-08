/** Flatten safely for navigation and unambiguous parent/assignment labels. */
export function flattenCategories(terms) {
	const children = new Map();
	const ids = new Set(terms.map((term) => term.id));
	for (const term of terms) {
		const parent = ids.has(term.parent) ? term.parent : 0;
		if (!children.has(parent)) children.set(parent, []);
		children.get(parent).push(term);
	}
	const stack = [...(children.get(0) || [])]
		.reverse()
		.map((term) => ({ term, depth: 0, path: [] }));
	const seen = new Set();
	const result = [];
	while (stack.length) {
		const { term, depth, path } = stack.pop();
		if (seen.has(term.id)) continue;
		seen.add(term.id);
		const fullPath = [...path, term.name];
		result.push({
			...term,
			depth,
			path: fullPath.join(' / '),
			ancestors: path,
			hasChildren: children.has(term.id),
		});
		for (const child of [...(children.get(term.id) || [])].reverse())
			stack.push({ term: child, depth: depth + 1, path: fullPath });
	}
	return result;
}

export function descendantIds(terms, id) {
	const result = new Set([id]);
	let changed;
	do {
		changed = false;
		for (const term of terms)
			if (result.has(term.parent) && !result.has(term.id)) {
				result.add(term.id);
				changed = true;
			}
	} while (changed);
	return result;
}
