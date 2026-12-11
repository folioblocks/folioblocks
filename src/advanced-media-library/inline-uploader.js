import { useEffect, useRef } from '@wordpress/element';
import { __ } from '@wordpress/i18n';

export const inlineUploaderId = 'fbks-media-inline-uploader';

export function supportsInlineUploader() {
	return Boolean(window.wp?.media?.view?.UploaderInline && window.wp?.Uploader?.browser?.supported);
}

export function InlineUploader({ open, onClose, onUploaded }) {
	const containerRef = useRef(null);
	const uploaderRef = useRef(null);

	useEffect(() => {
		const container = containerRef.current;
		const { wp } = window;
		const view = new wp.media.view.UploaderInline({
			controller: { state: () => ({ get: () => undefined }) },
		});
		container.appendChild(view.render().el);
		view.views.ready();

		const browser = view.el.querySelector('.browser');
		let refreshTimer;
		// Core omits the browse button when the site is over quota.
		if (browser) {
			uploaderRef.current = new wp.Uploader({
				container,
				browser,
				dropzone: container,
				success: () => {
					clearTimeout(refreshTimer);
					refreshTimer = setTimeout(onUploaded, 350);
				},
			});
		}

		return () => {
			clearTimeout(refreshTimer);
			const uploader = uploaderRef.current;
			uploader?.dropzone?.off('.wp-uploader');
			uploader?.uploader?.destroy();
			uploaderRef.current = null;
			const status = view.views.get('.upload-inline-status')[0];
			if (status) wp.Uploader.errors.off(null, null, status);
			view.remove();
		};
	}, [onUploaded]);

	useEffect(() => {
		if (open) uploaderRef.current?.uploader?.refresh();
	}, [open]);

	return (
		<div
			id={inlineUploaderId}
			className="fbks-media-inline-uploader"
			ref={containerRef}
			hidden={!open}
		>
			<button
				type="button"
				className="fbks-media-inline-uploader-close dashicons dashicons-no"
				onClick={onClose}
			>
				<span className="screen-reader-text">{__('Close uploader')}</span>
			</button>
		</div>
	);
}
