import { useState } from '@wordpress/element';
import { Button, Modal, Notice } from '@wordpress/components';
import { __, sprintf } from '@wordpress/i18n';
import { decodeEntities } from '@wordpress/html-entities';
import apiFetch from '@wordpress/api-fetch';

export function DeleteMediaDialog({ item, onClose, onDeleted }) {
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState('');
	const permanent = !item.fbks_can_trash;
	const label = permanent
		? __('Delete permanently', 'folioblocks')
		: __('Move to Trash', 'folioblocks');
	const remove = async () => {
		setBusy(true);
		setError('');
		try {
			const response = await apiFetch({
				path: `/folioblocks/v1/media-library/items/${item.id}`,
				method: 'DELETE',
				data: { force: permanent },
			});
			onDeleted(response);
			onClose();
		} catch (failure) {
			setError(
				failure.message ||
					__('Could not delete this media file.', 'folioblocks')
			);
		} finally {
			setBusy(false);
		}
	};
	return (
		<Modal
			title={label}
			onRequestClose={() => !busy && onClose()}
			isDismissible={!busy}
		>
			<div className="fbks-media-dialog">
				{error && (
					<Notice status="error" isDismissible={false}>
						{error}
					</Notice>
				)}
				<p>
					{sprintf(
						permanent
							? __(
									'Permanently delete “%s”? This removes the media file from your site and cannot be undone.',
									'folioblocks'
								)
							: __(
									'Move “%s” to the Trash? You can restore it from the WordPress Media Library.',
									'folioblocks'
								),
						decodeEntities(item.title.raw || item.title.rendered || '') ||
							__('Untitled', 'folioblocks')
					)}
				</p>
				<div className="fbks-media-dialog-actions">
					<Button variant="secondary" disabled={busy} onClick={onClose}>
						{__('Cancel', 'folioblocks')}
					</Button>
					<Button
						variant="primary"
						isDestructive
						disabled={busy}
						isBusy={busy}
						onClick={remove}
					>
						{label}
					</Button>
				</div>
			</div>
		</Modal>
	);
}
