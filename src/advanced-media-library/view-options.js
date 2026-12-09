import { __ } from '@wordpress/i18n';
import { mediaPageSizes } from './workspace.mjs';
import { formatLabel } from './formats.mjs';

export const mediaViewConfig = {
	perPageSizes: mediaPageSizes,
	mediaFitControl: true,
};

export const uploadedField = {
	id: 'date',
	type: 'datetime',
	label: __('Uploaded', 'folioblocks'),
};

export const formatField = {
	id: 'format',
	label: __('Format', 'folioblocks'),
	type: 'text',
	getValue: ({ item }) => item.mime_type,
	render: ({ item }) => formatLabel(item.mime_type),
	filterBy: false,
	enableGlobalSearch: false,
	enableSorting: false,
};
