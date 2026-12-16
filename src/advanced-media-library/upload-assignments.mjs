import { flattenCategories } from './organization.mjs';

export function uploadTargets(organization, category, activeTag) {
	if (!organization?.can_assign) return [];
	const targets = [];
	const folder =
		category &&
		flattenCategories(organization.categories).find(
			(term) => term.id === category
		);
	const tag =
		activeTag && organization.tags.find((term) => term.id === activeTag);
	if (folder)
		targets.push({ kind: 'category', id: folder.id, name: folder.path });
	if (tag) targets.push({ kind: 'tag', id: tag.id, name: tag.name });
	return targets;
}

// Core passes the same attachment model to added() and success(), even on retry.
export function uploadQueue() {
	const destinations = new WeakMap();
	const pending = new Map();
	return {
		added(attachment, targets) {
			destinations.set(attachment, targets);
		},
		success(attachment) {
			for (const target of destinations.get(attachment) || []) {
				const key = target.kind + ':' + target.id;
				if (!pending.has(key)) pending.set(key, { ...target, ids: [] });
				pending.get(key).ids.push(attachment.id);
			}
			destinations.delete(attachment);
		},
		drain() {
			const groups = [...pending.values()];
			pending.clear();
			return groups;
		},
	};
}

export async function assignUploads(groups, apiFetch) {
	const failures = [];
	for (const group of groups) {
		const failed = [];
		for (let start = 0; start < group.ids.length; start += 100) {
			const ids = group.ids.slice(start, start + 100);
			try {
				const { results } = await apiFetch({
					path: '/folioblocks/v1/media-library/assignments',
					method: 'POST',
					data: {
						kind: group.kind,
						operation: 'add',
						ids,
						term_ids: [group.id],
					},
				});
				const saved = new Set(
					results
						.filter(
							({ status }) => status === 'changed' || status === 'unchanged'
						)
						.map(({ id }) => id)
				);
				failed.push(...ids.filter((id) => !saved.has(id)));
			} catch {
				failed.push(...ids);
			}
		}
		if (failed.length) failures.push({ ...group, ids: failed });
	}
	return failures;
}

export function uploadExtensions(mimeTypes, fileType, formats) {
	return Object.entries(mimeTypes)
		.filter(([, mime]) =>
			formats ? formats.includes(mime) : mime.startsWith(fileType + '/')
		)
		.flatMap(([extensions]) => extensions.split('|'))
		.filter((extension) => /^[a-z0-9]+$/i.test(extension))
		.join(',');
}

// Native uploads return wp.media attachment attributes, while the grid uses REST records.
export function uploadedItem(media) {
	return {
		...media,
		mime_type: media.mime,
		source_url: media.url,
		title: { raw: media.title },
		caption: { raw: media.caption },
		alt_text: media.alt,
		media_details: {
			width: media.width,
			height: media.height,
			sizes: media.sizes,
		},
	};
}

// Request the same edit-context metadata as library selections, in upload order.
// A failed metadata lookup must not discard an already uploaded file.
export async function pickerUploadRecords(uploads, apiFetch) {
	const records = new Map(uploads.map((file) => [file.id, uploadedItem(file)]));
	for (let start = 0; start < uploads.length; start += 100) {
		const ids = uploads.slice(start, start + 100).map((file) => file.id);
		try {
			const items = await apiFetch({
				path: '/wp/v2/media?context=edit&per_page=100&include=' + ids.join(','),
			});
			for (const item of items) {
				if (records.has(item.id)) records.set(item.id, item);
			}
		} catch {
			// Keep the native attachment data for this batch.
		}
	}
	return [...records.values()];
}
