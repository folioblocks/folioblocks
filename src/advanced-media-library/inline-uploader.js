import apiFetch from '@wordpress/api-fetch';
import { Notice } from '@wordpress/components';
import {
	assignUploads,
	uploadQueue,
	uploadTargets,
} from './upload-assignments.mjs';
import {
	useCallback,
	useEffect,
	useMemo,
	useRef,
	useState,
} from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';

export const inlineUploaderId = 'fbks-media-inline-uploader';

export function supportsInlineUploader() {
	return Boolean(
		window.wp?.media?.view?.UploaderInline &&
		window.wp?.Uploader?.browser?.supported
	);
}

export function InlineUploader({
	open,
	onClose,
	onUploaded,
	organization,
	category,
	activeTag,
	onBusy,
	onComplete,
	multiple = true,
	extensions,
}) {
	const containerRef = useRef(null);
	const uploaderRef = useRef(null);
	const choices = useRef(null);
	const [failures, setFailures] = useState([]);
	const [retrying, setRetrying] = useState(false);
	const targets = useMemo(
		() => uploadTargets(organization, category, activeTag),
		[organization, category, activeTag]
	);
	const finish = useCallback(
		async (groups, uploaded = [], uploadFailed = false) => {
			const failed = await assignUploads(groups, apiFetch);
			if (failed.length) setFailures((previous) => [...previous, ...failed]);
			return onUploaded(uploadFailed || failed.length > 0, uploaded);
		},
		[onUploaded]
	);

	async function retry() {
		setRetrying(true);
		setFailures([]);
		await finish(failures);
		setRetrying(false);
	}

	useEffect(() => {
		const container = containerRef.current;
		const { wp } = window;
		const view = new wp.media.view.UploaderInline({
			controller: { state: () => ({ get: () => undefined }) },
		});
		container.appendChild(view.render().el);
		view.views.ready();

		const browser = view.el.querySelector('.browser');
		const queue = uploadQueue();
		const pending = new Set();
		let completed = [];
		let uploadFailed = false;
		let saving = false;
		let canCollapse = true;
		let disposed = false;
		let refreshTimer;
		// Native image processing may finish after Plupload considers a file complete.
		const flush = async () => {
			if (disposed || saving || pending.size) return;
			const batch = completed;
			completed = [];
			const failed = uploadFailed;
			uploadFailed = false;
			if (batch.length) {
				saving = true;
				const ok = await finish(queue.drain(), batch, failed);
				canCollapse = canCollapse && ok;
				saving = false;
			}
			if (disposed || pending.size) return;
			if (completed.length) return flush();
			onBusy?.(false);
			if (batch.length && canCollapse && !uploadFailed) onComplete?.();
			canCollapse = true;
		};
		const schedule = () => {
			clearTimeout(refreshTimer);
			refreshTimer = setTimeout(flush, 350);
		};
		// Core omits the browse button when the site is over quota.
		if (browser) {
			uploaderRef.current = new wp.Uploader({
				container,
				browser,
				dropzone: container,
				...(extensions && {
					plupload: {
						multi_selection: multiple,
						filters: { mime_types: [{ extensions }] },
						// multi_selection only limits the native chooser, not dropped files.
						preinit: {
							FilesAdded(up, files) {
								if (!multiple) {
									for (const file of files.splice(1)) up.removeFile(file);
								}
							},
						},
					},
				}),
				error: (message, data, file) => {
					uploadFailed = true;
					pending.delete(file?.attachment);
					schedule();
				},
				added: (attachment) => {
					pending.add(attachment);
					onBusy?.(true);
					const selected =
						choices.current?.querySelectorAll('input:checked') || [];
					queue.added(
						attachment,
						Array.from(selected, (input) => ({
							kind: input.name,
							id: Number(input.value),
							name: input.dataset.label,
						}))
					);
				},
				success: (attachment) => {
					queue.success(attachment);
					pending.delete(attachment);
					completed.push(attachment.toJSON());
					schedule();
				},
			});
		}

		return () => {
			disposed = true;
			clearTimeout(refreshTimer);
			const uploader = uploaderRef.current;
			uploader?.dropzone?.off('.wp-uploader');
			uploader?.uploader?.destroy();
			uploaderRef.current = null;
			const status = view.views.get('.upload-inline-status')[0];
			if (status) wp.Uploader.errors.off(null, null, status);
			view.remove();
		};
	}, [finish, extensions, multiple, onBusy, onComplete]);

	useEffect(() => {
		if (open) uploaderRef.current?.uploader?.refresh();
	}, [open]);

	return (
		<>
			<div id={inlineUploaderId} hidden={!open}>
				<div className="fbks-media-inline-uploader" ref={containerRef}>
					<button
						type="button"
						className="fbks-media-inline-uploader-close dashicons dashicons-no"
						onClick={onClose}
					>
						<span className="screen-reader-text">{__('Close uploader')}</span>
					</button>
				</div>
				{open && targets.length > 0 && (
					<div className="fbks-media-upload-targets" ref={choices}>
						{targets.map(({ kind, id, name }) => (
							<label key={kind + ':' + id}>
								<input
									type="checkbox"
									name={kind}
									value={id}
									data-label={name}
								/>
								{kind === 'category'
									? sprintf(__('Add uploaded files to %s', 'folioblocks'), name)
									: sprintf(
											__('Tag uploaded files with %s', 'folioblocks'),
											name
										)}
							</label>
						))}
					</div>
				)}
			</div>
			{failures.length > 0 && (
				<Notice
					status="warning"
					onRemove={() => setFailures([])}
					actions={[
						{
							label: __('Retry assignment', 'folioblocks'),
							disabled: retrying,
							onClick: retry,
						},
					]}
				>
					{__('Files uploaded, but some assignments failed.', 'folioblocks')}
					{failures.map((group, index) => (
						<div key={index}>
							{sprintf(
								group.kind === 'category'
									? __('Category: %1$s (%2$d failed)', 'folioblocks')
									: __('Tag: %1$s (%2$d failed)', 'folioblocks'),
								group.name,
								group.ids.length
							)}
						</div>
					))}
				</Notice>
			)}
		</>
	);
}
