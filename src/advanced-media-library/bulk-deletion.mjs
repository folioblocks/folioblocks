// Capture the exact selection and each attachment's native Trash policy before confirmation.
export function getBulkDeletionTargets(items, selection) {
	const ids = [...new Set(selection.map(String))];
	const byId = new Map(items.map((item) => [String(item.id), item]));
	const selected = ids.map((id) => byId.get(id));
	if (!selected.every((item) => item?.fbks_can_delete === true && typeof item.fbks_can_trash === 'boolean')) {
		return [];
	}
	return selected.map((item) => ({ id: item.id, force: !item.fbks_can_trash }));
}

export async function deleteSelectedMedia(targets, request) {
	const deleted = [];
	const failed = [];
	for (const { id, force } of targets) {
		try {
			const response = await request({
				path: '/folioblocks/v1/media-library/items/' + id,
				method: 'DELETE',
				data: { force },
			});
			(response?.id === id && response.permanent === force ? deleted : failed).push(id);
		} catch {
			failed.push(id);
		}
	}
	return { deleted, failed };
}
