/** MIME formats are exact query values, not substring searches or upload permissions. */
const labels = {
	'image/jpeg': 'JPEG (.jpg, .jpeg)',
	'image/png': 'PNG (.png)',
	'image/gif': 'GIF (.gif)',
	'image/webp': 'WebP (.webp)',
	'image/avif': 'AVIF (.avif)',
	'image/svg+xml': 'SVG (.svg)',
	'image/tiff': 'TIFF (.tif, .tiff)',
	'image/bmp': 'BMP (.bmp)',
	'image/heic': 'HEIC (.heic)',
	'video/mp4': 'MP4 (.mp4)',
	'video/quicktime': 'MOV (.mov)',
	'video/webm': 'WebM (.webm)',
	'video/x-msvideo': 'AVI (.avi)',
	'video/mpeg': 'MPEG (.mpeg, .mpg)',
	'audio/mpeg': 'MP3 (.mp3)',
	'audio/mp4': 'MP4 / M4A (.mp4, .m4a)',
	'audio/wav': 'WAV (.wav)',
	'audio/x-wav': 'WAV (.wav)',
	'audio/ogg': 'OGG (.ogg)',
	'video/ogg': 'OGV (.ogv)',
	'audio/flac': 'FLAC (.flac)',
	'audio/aac': 'AAC (.aac)',
	'application/pdf': 'PDF (.pdf)',
	'text/plain': 'TXT (.txt)',
	'text/csv': 'CSV (.csv)',
	'application/rtf': 'RTF (.rtf)',
	'text/rtf': 'RTF (.rtf)',
	'application/vnd.apple.pages': 'Pages (.pages)',
	'application/vnd.apple.numbers': 'Numbers (.numbers)',
	'application/vnd.apple.keynote': 'Keynote (.key)',
	'application/msword': 'DOC (.doc)',
	'application/vnd.openxmlformats-officedocument.wordprocessingml.document':
		'DOCX (.docx)',
	'application/vnd.ms-excel': 'XLS (.xls)',
	'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet':
		'XLSX (.xlsx)',
	'application/vnd.ms-powerpoint': 'PPT (.ppt)',
	'application/vnd.openxmlformats-officedocument.presentationml.presentation':
		'PPTX (.pptx)',
	'application/vnd.oasis.opendocument.text': 'ODT (.odt)',
	'application/vnd.oasis.opendocument.spreadsheet': 'ODS (.ods)',
	'application/vnd.oasis.opendocument.presentation': 'ODP (.odp)',
	'application/zip': 'ZIP (.zip)',
};
export const mimePattern =
	/^[a-z0-9][a-z0-9!#$&^_.+-]{0,126}\/[a-z0-9][a-z0-9!#$&^_.+-]{0,126}$/;
export function normalizeFormats(values) {
	return Array.isArray(values)
		? [
				...new Set(
					values
						.filter((value) => typeof value === 'string')
						.map((value) => value.toLowerCase())
						.filter((value) => mimePattern.test(value))
				),
			]
				.sort()
				.slice(0, 50)
		: [];
}
export function selectedFormats(view) {
	const filter = view.filters?.find(
		(entry) => entry.field === 'format' && entry.operator === 'isAny'
	);
	return normalizeFormats(filter?.value);
}
export function formatFilters(values) {
	const formats = normalizeFormats(values);
	return formats.length
		? [{ field: 'format', operator: 'isAny', value: formats }]
		: [];
}
export function formatLabel(mime) {
	return labels[mime] || mime;
}
export function formatOptions(records, group, selected = []) {
	const formats = (Array.isArray(records) ? records : []).filter(
		(entry) =>
			mimePattern.test(entry.mime) && (group === 'all' || entry.group === group)
	);
	// Keep an active direct-link filter removable even if its last file was deleted.
	for (const mime of normalizeFormats(selected))
		if (!formats.some((entry) => entry.mime === mime))
			formats.push({ mime, count: 0 });
	return formats
		.map((entry) => ({
			value: entry.mime,
			label: `${formatLabel(entry.mime)} · ${Number(entry.count || 0).toLocaleString()}`,
		}))
		.sort((a, b) => a.label.localeCompare(b.label));
}

export function fileExtension(item) {
	const extension = [item.source_url, item.media_details?.file]
		.map((path) => path?.split(/[?#]/)[0].match(/\.([a-z0-9]{1,10})$/i)?.[1])
		.find(Boolean);
	const fallback = labels[item.mime_type]?.match(/\(\.([a-z0-9]+)/i)?.[1];
	return (extension || fallback || '').toUpperCase();
}
