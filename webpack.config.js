const path = require('path');
const defaults = require('@wordpress/scripts/config/webpack.config');

// Preserve block/module discovery while adding the independent premium admin app.
module.exports = (Array.isArray(defaults) ? defaults : [defaults]).map(
	(config) =>
		config.name !== 'scripts'
			? config
			: {
					...config,
					entry: async () => ({
						...(await config.entry()),
						'advanced-media-library/index': path.resolve(
							__dirname,
							'src/advanced-media-library/index.js'
						),
					}),
				}
);
