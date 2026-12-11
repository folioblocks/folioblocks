import { MediaPlaceholder, MediaUpload } from '@wordpress/block-editor';
import { Button } from '@wordpress/components';
import { __ } from '@wordpress/i18n';

export function hasAdvancedMediaPicker() {
	return typeof window.fbksRequestAdvancedMedia === 'function';
}

function openMedia(options, fallback) {
	if (hasAdvancedMediaPicker()) {
		window.fbksRequestAdvancedMedia(options, fallback);
	} else {
		fallback();
	}
}

export function FolioMediaPlaceholder(props) {
	const { allowedTypes, multiple, onSelect, mediaLibraryButton } = props;
	const renderButton = ({ open }) => (
		<Button
			__next40pxDefaultSize
			variant="secondary"
			onClick={() => {
				openMedia({ allowedTypes, multiple, onSelect }, open);
			}}
		>
			{__('Media Library')}
		</Button>
	);
	return <MediaPlaceholder {...props} mediaLibraryButton={mediaLibraryButton || (hasAdvancedMediaPicker() ? renderButton : undefined)} />;
}

export function FolioMediaUpload(props) {
	const { allowedTypes, multiple, onSelect, render, gallery, addToGallery } = props;
	if (!hasAdvancedMediaPicker() || (gallery && !addToGallery)) return <MediaUpload {...props} />;
	return (
		<MediaUpload {...props} render={(controls) => render({
			...controls,
			open: () => {
				openMedia({ allowedTypes, multiple, onSelect }, () => controls.open());
			},
		})} />
	);
}

export function openGalleryImages(onSelect, existingIds, title, buttonText) {
	openMedia({ allowedTypes: ['image'], multiple: true, onSelect, existingIds }, () => {
		const frame = wp.media({ title, multiple: true, library: { type: 'image' }, button: { text: buttonText } });
		frame.on('select', () => onSelect(frame.state().get('selection').toJSON()));
		frame.open();
	});
}

export function openBlockMedia(type, title, buttonText, onSelect) {
	openMedia({ allowedTypes: [type], onSelect }, () => {
		const frame = wp.media({ title, multiple: false, library: { type }, button: { text: buttonText } });
		frame.on('select', () => {
			const item = frame.state().get('selection').first();
			if (item) onSelect(item.toJSON());
		});
		frame.open();
	});
}
