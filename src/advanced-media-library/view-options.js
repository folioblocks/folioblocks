import { __ } from '@wordpress/i18n';
import { mediaPageSizes } from './workspace.mjs';
import { formatLabel } from './formats.mjs';

export const mediaViewConfig = {
	perPageSizes: mediaPageSizes,
	mediaFitControl: true,
};

// DataViews lists locked media fields in Properties. Mark only our preview row.
export const previewField = {
	id: 'preview',
	label: <span className="fbks-fixed-preview">{__('Preview', 'folioblocks')}</span>,
	enableHiding: false,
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
