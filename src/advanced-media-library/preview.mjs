/** Select proportional derivatives; a cropped thumbnail cannot restore the frame. */
export function getMediaPreview(item) {
	const metadata = item.media_details || {};
	const width = Number(metadata.width);
	const height = Number(metadata.height);
	const isImage = item.mime_type?.startsWith('image/');
	if (!isImage) {
		const thumbnail = metadata.sizes?.thumbnail;
		return thumbnail?.source_url ? { src: thumbnail.source_url } : null;
	}
	const candidates = Object.entries(metadata.sizes || {})
		.filter(
			([name, size]) =>
				name !== 'full' &&
				name !== 'original' &&
				size.source_url &&
				Number(size.width) > 0 &&
				Number(size.height) > 0 &&
				width > 0 &&
				height > 0 &&
				Math.abs(Number(size.height) - (Number(size.width) * height) / width) <=
					2
		)
		.map(([, size]) => size)
		.sort((a, b) => Number(a.width) - Number(b.width));
	// Avoid downloading originals when suitable generated sizes already exist.
	const source =
		candidates.find((size) => Number(size.width) >= 768) || candidates.at(-1);
	if (!source) {
		return item.source_url
			? {
					src: item.source_url,
					width: width > 0 ? width : undefined,
					height: height > 0 ? height : undefined,
				}
			: null;
	}
	const unique = [
		...new Map(candidates.map((size) => [Number(size.width), size])).values(),
	];
	return {
		src: source.source_url,
		srcSet: unique
			.map((size) => `${size.source_url} ${size.width}w`)
			.join(', '),
		width: Number(source.width),
		height: Number(source.height),
	};
}
