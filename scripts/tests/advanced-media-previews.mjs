import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getMediaPreview } from '../../src/advanced-media-library/preview.mjs';

const size = (width, height, name) => ({
	width,
	height,
	source_url: `https://example.test/${name}.jpg`,
});
const landscape = {
	mime_type: 'image/jpeg',
	source_url: 'https://example.test/original.jpg',
	media_details: {
		width: 2400,
		height: 1600,
		sizes: {
			thumbnail: size(150, 150, 'cropped'),
			medium: size(300, 200, 'medium'),
			medium_large: size(768, 512, 'medium-large'),
			large: size(1024, 683, 'large'),
			full: size(2400, 1600, 'original'),
		},
	},
};
test('uses uncropped derivatives and Retina candidates without fetching the original', () => {
	const preview = getMediaPreview(landscape);
	assert.equal(preview.src, 'https://example.test/medium-large.jpg');
	assert.match(preview.srcSet, /large.jpg 1024w/);
	assert.doesNotMatch(preview.srcSet, /cropped|original/);
});
test('preserves portrait and panoramic proportions', () => {
	for (const [width, height] of [
		[1200, 2400],
		[3000, 500],
	]) {
		const preview = getMediaPreview({
			...landscape,
			media_details: {
				width,
				height,
				sizes: {
					thumbnail: size(150, 150, 'cropped'),
					medium: size(300, (300 * height) / width, 'proportional'),
				},
			},
		});
		assert.equal(preview.src, 'https://example.test/proportional.jpg');
		assert.doesNotMatch(preview.srcSet, /cropped/);
	}
});
test('does not upscale to an original when only a smaller proportional derivative exists', () => {
	const preview = getMediaPreview({
		...landscape,
		media_details: {
			width: 2400,
			height: 1600,
			sizes: { medium: size(300, 200, 'medium') },
		},
	});
	assert.equal(preview.src, 'https://example.test/medium.jpg');
});
test('falls back to the full image when the only derivative is cropped', () => {
	assert.equal(
		getMediaPreview({
			...landscape,
			media_details: {
				width: 2400,
				height: 1600,
				sizes: { thumbnail: size(150, 150, 'cropped') },
			},
		}).src,
		landscape.source_url
	);
});
test('never uses a non-image original as an img source', () => {
	assert.equal(
		getMediaPreview({
			mime_type: 'application/pdf',
			source_url: 'https://example.test/file.pdf',
		}),
		null
	);
	assert.equal(
		getMediaPreview({
			mime_type: 'application/pdf',
			media_details: { sizes: { thumbnail: size(150, 200, 'pdf-preview') } },
		}).src,
		'https://example.test/pdf-preview.jpg'
	);
});
test('deduplicates srcset widths and handles missing metadata', () => {
	const preview = getMediaPreview({
		...landscape,
		media_details: {
			...landscape.media_details,
			sizes: { a: size(300, 200, 'a'), b: size(300, 200, 'b') },
		},
	});
	assert.equal(preview.srcSet.split(',').length, 1);
	assert.equal(getMediaPreview({}), null);
});
