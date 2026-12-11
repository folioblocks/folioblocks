import { __, sprintf } from '@wordpress/i18n';
import { Icon, starEmpty, starFilled } from '@wordpress/icons';

export function getCardMetadataFields(settings) {
	const fields = [];
	if (settings?.rating) {
		fields.push({
			id: 'rating',
			type: 'text',
			getValue: ({ item }) => 'rating-' + item.folioblocks_media_metadata?.library?.rating,
			label: __('Rating', 'folioblocks'),
			filterBy: { operators: ['isAny'] },
			elements: [1, 2, 3, 4, 5].map((rating) => ({
				value: 'rating-' + rating,
				label: sprintf(__('%d out of 5 stars', 'folioblocks'), rating),
			})),
			enableSorting: false,
			enableGlobalSearch: false,
			render: ({ item }) => {
				if (!item.mime_type?.startsWith('image/') || !item.fbks_can_view_card_metadata) return null;
				const rating = item.folioblocks_media_metadata?.library?.rating || 0;
				const label = rating
					? sprintf(__('%d out of 5 stars', 'folioblocks'), rating)
					: settings.unratedLabel || __('Unrated', 'folioblocks');
				return (
					<span className="fbks-media-card-rating" role="img" aria-label={label} title={label}>
						{[1, 2, 3, 4, 5].map((star) => (
							<Icon key={star} icon={star <= rating ? starFilled : starEmpty} size={16} aria-hidden="true" />
						))}
					</span>
				);
			},
		});
	}
	if (settings?.palette && Object.keys(settings.palette).length > 0) {
		fields.push({
			id: 'color_class',
			type: 'text',
			getValue: ({ item }) => 'fbks-class-' + item.folioblocks_media_metadata?.library?.colorClass,
			label: __('Color Class', 'folioblocks'),
			filterBy: { operators: ['isAny'] },
			elements: Object.entries(settings.palette).map(([id, entry]) => ({
				value: 'fbks-class-' + id,
				label: entry.label,
			})),
			enableSorting: false,
			enableGlobalSearch: false,
			render: ({ item }) => {
				if (!item.mime_type?.startsWith('image/')) return null;
				const entry = settings.palette[item.folioblocks_media_metadata?.library?.colorClass];
				return entry ? (
					<span
						className="fbks-media-card-color"
						role="img"
						style={{ backgroundColor: entry.color }}
						aria-label={entry.label}
						title={entry.label}
					/>
				) : null;
			},
		});
	}
	return fields;
}
// DataViews options require string labels. Style only our namespaced options.
export function ColorClassFilterSwatches({ palette }) {
	const rules = Object.entries(palette || {}).flatMap(([id, entry]) => (
		/^[1-8]$/.test(id) && /^#(?:[\da-f]{3}|[\da-f]{6})$/i.test(entry.color)
			? [`[role="option"][id$="-fbks-class-${id}"] .dataviews-filters__search-widget-listitem-value::before { content: ""; background: ${entry.color}; }`]
			: []
	));
	return rules.length ? <style>{rules.join('\n')}</style> : null;
}
