const path = require('path');
const defaults = require('@wordpress/scripts/config/webpack.config');
const mediaLibraryPath = 'advanced-media-library/';

// Preserve block/module discovery while adding the independent premium admin app.
module.exports = (Array.isArray(defaults) ? defaults : [defaults]).map(
	(config) =>
		config.name !== 'scripts'
			? config
			: {
					...config,
					optimization: {
						...config.optimization,
						splitChunks: {
							...config.optimization.splitChunks,
							cacheGroups: {
								...config.optimization.splitChunks.cacheGroups,
								style: {
									...config.optimization.splitChunks.cacheGroups.style,
									name(module, chunks, cacheGroupKey) {
										// Both entries import the same stylesheet. Keep its filename
										// stable regardless of which entry Webpack sees first.
										if (chunks.some(({ name }) => name?.startsWith(mediaLibraryPath))) {
											return mediaLibraryPath + 'style-index';
										}
										return config.optimization.splitChunks.cacheGroups.style.name(
											module, chunks, cacheGroupKey
										);
									},
								},
							},
						},
					},
					entry: async () => ({
						...(await config.entry()),
						'advanced-media-library/editor-picker': path.resolve(__dirname, 'src/advanced-media-library/editor-picker.js'),
						'advanced-media-library/index': path.resolve(
							__dirname,
							'src/advanced-media-library/index.js'
						),
					}),
				}
);
