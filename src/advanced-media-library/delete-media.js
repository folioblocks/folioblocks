import { useRef, useState } from '@wordpress/element';
import { Button, Modal, Notice } from '@wordpress/components';
import { __, _n, sprintf } from '@wordpress/i18n';
import { decodeEntities } from '@wordpress/html-entities';
import apiFetch from '@wordpress/api-fetch';
import { deleteSelectedMedia } from './bulk-deletion.mjs';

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

export function BulkDeleteMediaDialog({ targets, onClose, onFinished }) {
	const [busy, setBusy] = useState(false);
	const inFlight = useRef(false);
	const permanentCount = targets.filter(({ force }) => force).length;
	const trashCount = targets.length - permanentCount;
	const title = permanentCount
		? __('Delete selected', 'folioblocks')
		: __('Move selected to Trash', 'folioblocks');
	const remove = async () => {
		if (inFlight.current) return;
		inFlight.current = true;
		setBusy(true);
		const result = await deleteSelectedMedia(targets, apiFetch);
		onFinished(result);
		onClose();
	};
	return (
		<Modal
			title={title}
			onRequestClose={() => !inFlight.current && onClose()}
			isDismissible={!busy}
		>
			<div className="fbks-media-dialog">
				{permanentCount > 0 && (
					<p>
						{sprintf(
							/* translators: %d is the number of media files to permanently delete. */
							_n('Permanently delete %d file?', 'Permanently delete %d files?', permanentCount, 'folioblocks'),
							permanentCount
						)}{' '}
						{__('This cannot be undone.', 'folioblocks')}
					</p>
				)}
				{trashCount > 0 && (
					<p>
						{sprintf(
							/* translators: %d is the number of media files to move to the Trash. */
							_n('Move %d file to the Trash?', 'Move %d files to the Trash?', trashCount, 'folioblocks'),
							trashCount
						)}{' '}
						{__('You can restore trashed files from the WordPress Media Library.', 'folioblocks')}
					</p>
				)}
				<p>{__('Posts or galleries using these files may show broken media.', 'folioblocks')}</p>
				<div className="fbks-media-dialog-actions">
					<Button variant="secondary" disabled={busy} onClick={onClose}>
						{__('Cancel', 'folioblocks')}
					</Button>
					<Button variant="primary" isDestructive disabled={busy} isBusy={busy} onClick={remove}>
						{title}
					</Button>
				</div>
			</div>
		</Modal>
	);
}
