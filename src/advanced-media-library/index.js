import { requestItems } from './items-request.mjs';
import { FilePreview } from './file-preview';
import { InlineUploader, inlineUploaderId, supportsInlineUploader } from './inline-uploader';
import { getCardMetadataFields, ColorClassFilterSwatches } from './card-metadata';
import { metadataCriteria } from './metadata-filters.mjs';
import {
	createContext,
	createRoot,
	createPortal,
	useLayoutEffect,
	useCallback,
	useContext,
	useEffect,
	useRef,
	useState,
} from '@wordpress/element';
import apiFetch from '@wordpress/api-fetch';
import { addQueryArgs } from '@wordpress/url';
import { decodeEntities } from '@wordpress/html-entities';
import { __, _n, sprintf } from '@wordpress/i18n';
import { Button, Notice, Spinner } from '@wordpress/components';
import { Icon, stack, image, video, audio, file } from '@wordpress/icons';
import { DataViews } from '@wordpress/dataviews';
import { getMediaPreview } from './preview.mjs';
import { OrganizationSidebar, AssignmentDialog } from './organization.js';
import { BulkDeleteMediaDialog, DeleteMediaDialog } from './delete-media';
import { getBulkDeletionTargets } from './bulk-deletion.mjs';
import { useMediaDrag } from './use-media-drag';
import { VideoPreview } from './video-preview';
import { useWorkspace } from './use-workspace';
import { selectedFormats, formatFilters, formatOptions } from './formats.mjs';
import { previewField, mediaViewConfig, uploadedField, formatField } from './view-options';
import './style.scss';

const fileTypes = [
	['all', __('All', 'folioblocks'), stack],
	['image', __('Images', 'folioblocks'), image],
	['video', __('Video', 'folioblocks'), video],
	['audio', __('Audio', 'folioblocks'), audio],
	['document', __('Documents', 'folioblocks'), file],
];
const MediaDragContext = createContext(null);

function MediaPreview({ item, compact = false, onPlaybackChange }) {
	const preview = getMediaPreview(item);
	const imageRef = useRef(null);
	const [sizes, setSizes] = useState('(max-width: 782px) 80vw, 320px');
	useEffect(() => {
		if (!imageRef.current) return;
		const observer = new ResizeObserver(([entry]) => {
			if (entry.contentRect.width > 0)
				setSizes(`${Math.ceil(entry.contentRect.width)}px`);
		});
		observer.observe(imageRef.current);
		return () => observer.disconnect();
	}, [preview?.src]);
	if (item.mime_type?.startsWith('video/'))
		return (
			<VideoPreview
				item={item}
				compact={compact}
				onPlaybackChange={onPlaybackChange}
			/>
		);
	if (item.mime_type?.startsWith('audio/') || !preview)
		return <FilePreview key={item.source_url || item.id} item={item} onPlaybackChange={onPlaybackChange} />;
	return (
		<img
			ref={imageRef}
			className="fbks-media-preview"
			{...preview}
			sizes={preview.srcSet ? sizes : undefined}
			alt=""
			loading="lazy"
			decoding="async"
			draggable={false}
		/>
	);
}
const mediaEditUrl = (item) => `post.php?post=${item.id}&action=edit`;
const editMedia = (item) => window.location.assign(mediaEditUrl(item));

function DraggableMediaPreview({ item }) {
	const lastDragEnd = useRef(-Infinity);
	const drag = useContext(MediaDragContext);
	const compact = drag.viewType === 'table';
	const [playing, setPlaying] = useState(false);
	return (
		<div
			className="fbks-media-draggable"
			onDragEndCapture={(event) => {
				lastDragEnd.current = event.timeStamp;
			}}
			onDoubleClick={(event) => {
				if (
					playing || drag.busy || event.button !== 0 ||
					event.shiftKey || event.ctrlKey || event.metaKey || event.altKey ||
					event.timeStamp - lastDragEnd.current < 400 ||
					event.target.closest('button, a, input, video, [role="button"]')
				) return;
				editMedia(item);
			}}
			{...(playing && !compact
				? { draggable: false }
				: drag.sourceProps(item.id))}
		>
			<MediaPreview
				item={item}
				compact={compact}
				onPlaybackChange={setPlaying}
			/>
		</div>
	);
}
const fields = [
	{
		id: 'title',
		type: 'text',
		label: __('Title', 'folioblocks'),
		getValue: ({ item }) =>
			decodeEntities(item.title.raw || item.title.rendered || ''),
		render: ({ item }) => (
			<a href={mediaEditUrl(item)}>
				{decodeEntities(item.title.raw || item.title.rendered || '') ||
					__('Untitled', 'folioblocks')}
			</a>
		),
	},
	{
		...previewField,
		enableSorting: false,
		enableGlobalSearch: false,
		render: DraggableMediaPreview,
	},
	uploadedField,
];

function App() {
	const {
		view,
		setView,
		rememberView,
		fileType,
		setFileType,
		category,
		setCategory,
		activeTag,
		setActiveTag,
		collapsed,
		setCollapsed,
		navigation,
		saveError,
		retrySave,
		replaceNextUrl,
		defaultLayouts,
	} = useWorkspace();
	const formats = selectedFormats(view);
	const formatsKey = formats.join(',');
	const metadataKey = JSON.stringify(metadataCriteria(view.filters));
	const [organization, setOrganization] = useState(null);
	const [organizationLoading, setOrganizationLoading] = useState(true);
	const [organizationError, setOrganizationError] = useState('');
	const [organizationRefresh, setOrganizationRefresh] = useState(0);
	const [selection, setSelection] = useState([]);
	const [assignment, setAssignment] = useState(null);
	const [deletion, setDeletion] = useState(null);
	const [bulkDeletion, setBulkDeletion] = useState(null);
	const [uploadOpen, setUploadOpen] = useState(null);
	const uploadToggleRef = useRef(null);
	const [notice, setNotice] = useState(null);
	const [assignmentNotice, setAssignmentNotice] = useState(null);
	const [undoBusy, setUndoBusy] = useState(false);
	const undoInFlight = useRef(false);
	const [result, setResult] = useState({ items: [], total: 0, total_pages: 0 });
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState('');
	const [refresh, setRefresh] = useState(0);
	const refreshAfterUpload = useCallback((failed) => {
		setRefresh((value) => value + 1);
		setOrganizationRefresh((value) => value + 1);
		setNotice(failed ? null : { status: 'success', text: __('Media uploaded.', 'folioblocks') });
	}, []);
	useEffect(() => {
		const controller = new AbortController();
		setOrganizationLoading(true);
		setOrganizationError('');
		apiFetch({
			path: '/folioblocks/v1/media-library/organization',
			signal: controller.signal,
		})
			.then((response) => {
				if (!controller.signal.aborted) setOrganization(response);
			})
			.catch((failure) => {
				if (!controller.signal.aborted)
					setOrganizationError(
						failure.message || __('Could not load organization.', 'folioblocks')
					);
			})
			.finally(() => {
				if (!controller.signal.aborted) setOrganizationLoading(false);
			});
		return () => controller.abort();
	}, [organizationRefresh]);
	useEffect(() => {
		if (!organization) return;
		const available = getCardMetadataFields(organization.card_metadata).map(({ id }) => id);
		const imageView = fileType === 'all' || fileType === 'image';
		const filters = (view.filters || []).filter(({ field }) =>
			!['rating', 'color_class'].includes(field) || (imageView && available.includes(field))
		);
		if (filters.length !== (view.filters || []).length) {
			setSelection([]);
			setView((previous) => ({ ...previous, filters, page: 1 }));
		}
	}, [organization, fileType, view.filters, setView]);
	const previousQuery = useRef(null);
	useEffect(() => {
		setLoading(true);
		setError('');
		return requestItems(previousQuery, view.search, navigation, async (signal) => {
			try {
				const response = await apiFetch({
					path: addQueryArgs('/folioblocks/v1/media-library/items', {
						representation: 'dashboard',
						page: view.page,
						per_page: view.perPage,
						search: view.search,
						file_type: fileType,
						formats,
						...JSON.parse(metadataKey),
						orderby: view.sort.field,
						order: view.sort.direction,
						category,
						tag: activeTag,
					}),
					signal,
				});
				if (!signal.aborted) {
					if (view.page > Math.max(1, response.total_pages)) {
						replaceNextUrl();
						setView((previous) => ({
							...previous,
							page: Math.max(1, response.total_pages),
						}));
						setSelection([]);
						return;
					}
					setResult(response);
					const visible = new Set(
						response.items.map((item) => String(item.id))
					);
					setSelection((previous) => previous.filter((id) => visible.has(id)));
				}
			} catch (failure) {
				if (
					!signal.aborted &&
					failure.code === 'rest_post_invalid_page_number' &&
					view.page > 1
				) {
					replaceNextUrl();
					setView((previous) => ({ ...previous, page: 1 }));
					setSelection([]);
					return;
				}
				if (!signal.aborted)
					setError(
						failure.message || __('Could not load media.', 'folioblocks')
					);
			} finally {
				if (!signal.aborted) setLoading(false);
			}
		});
	}, [
		fileType,
		formatsKey,
		metadataKey,
		category,
		activeTag,
		view.page,
		view.perPage,
		view.search,
		view.sort.field,
		view.sort.direction,
		refresh,
	]);
	useEffect(() => {
		setSelection([]);
	}, [navigation]);
	useEffect(() => {
		if (!organization || organizationLoading || organizationError) return;
		if (
			category &&
			!organization.categories.some((term) => term.id === category)
		) {
			replaceNextUrl();
			setCategory(0);
			setView((previous) => ({ ...previous, page: 1 }));
			setSelection([]);
		}
		if (activeTag && !organization.tags.some((term) => term.id === activeTag)) {
			replaceNextUrl();
			setActiveTag(0);
			setView((previous) => ({ ...previous, page: 1 }));
			setSelection([]);
		}
	}, [
		organization,
		organizationLoading,
		organizationError,
		category,
		activeTag,
	]);
	const changeView = (next) => {
		if (
			selectedFormats(next).join(',') !== formatsKey ||
			JSON.stringify(metadataCriteria(next.filters)) !== metadataKey ||
			next.page !== view.page ||
			next.perPage !== view.perPage ||
			next.search !== view.search ||
			next.sort.field !== view.sort.field ||
			next.sort.direction !== view.sort.direction
		)
			setSelection([]);
		rememberView({
			...next,
			fields: [
				...(next.fields || []),
				...(view.fields || []).filter(
					(id) => ['rating', 'color_class'].includes(id) && !metadataFields.some((field) => field.id === id)
				),
			],
			page:
				selectedFormats(next).join(',') !== formatsKey ||
				JSON.stringify(metadataCriteria(next.filters)) !== metadataKey ||
				next.search !== view.search ||
				next.perPage !== view.perPage ||
				next.sort.field !== view.sort.field ||
				next.sort.direction !== view.sort.direction
					? 1
					: next.page,
		});
	};
	const selectTerm = (kind, id) => {
		if (kind === 'category') setCategory(id);
		else setActiveTag(id);
		setSelection([]);
		setView((previous) => ({ ...previous, page: 1 }));
	};
	const termSaved = ({ kind, id, deleted, queryChanged }) => {
		if (deleted && kind === 'category' && category === id) setCategory(0);
		if (deleted && kind === 'tag' && activeTag === id) setActiveTag(0);
		setOrganizationRefresh((value) => value + 1);
		if (queryChanged) {
			setRefresh((value) => value + 1);
			setView((previous) => ({ ...previous, page: 1 }));
			setSelection([]);
		}
		setNotice({
			status: 'success',
			text: deleted
				? __('Deleted. Files remain in the library.', 'folioblocks')
				: __('Saved.', 'folioblocks'),
		});
	};
	const assignmentSaved = (outcomes, { kind, termId, operation }, retry = null) => {
		const undoIds = [...new Set([
			...(retry?.undoIds || []),
			...outcomes.filter((entry) => entry.changed?.includes(termId)).map((entry) => entry.id),
		])];
		const changed = outcomes.filter(
			(entry) => entry.status === 'changed'
		).length;
		const unchanged = outcomes.filter(
			(entry) => entry.status === 'unchanged'
		).length;
		const failed = outcomes.filter((entry) => entry.status === 'failed');
		setAssignmentNotice({
			status: failed.length ? 'warning' : 'success',
			undo: undoIds.length
				? { kind, termId, operation: operation === 'add' ? 'remove' : 'add', ids: undoIds }
				: null,
			text: sprintf(
				__('%1$d updated, %2$d already matched, %3$d failed.', 'folioblocks'),
				changed,
				unchanged,
				failed.length
			),
			retry:
				retry && failed.length
					? { ...retry, undoIds, ids: failed.map((entry) => entry.id) }
					: null,
		});
		setSelection(failed.map((entry) => String(entry.id)));
		setRefresh((value) => value + 1);
		setOrganizationRefresh((value) => value + 1);
	};
	const performDrop = async ({ kind, termId, ids, undoIds = [] }) => {
		const retry = { kind, termId, ids, undoIds };
		setAssignmentNotice({
			status: 'info',
			text: __('Adding assignment…', 'folioblocks'),
		});
		try {
			const response = await apiFetch({
				path: '/folioblocks/v1/media-library/assignments',
				method: 'POST',
				data: { kind, operation: 'add', ids, term_ids: [termId] },
			});
			assignmentSaved(response.results, { kind, termId, operation: 'add' }, retry);
		} catch (failure) {
			setSelection(ids.map(String));
			setAssignmentNotice({
				status: 'error',
				text:
					failure.message || __('Could not save this change.', 'folioblocks'),
				retry,
				undo: undoIds.length ? { kind, termId, operation: 'remove', ids: undoIds } : null,
			});
			// The server may have applied the write before a connection failed.
			setRefresh((value) => value + 1);
			setOrganizationRefresh((value) => value + 1);
		}
	};
	const undoAssignment = async ({ kind, termId, operation, ids }) => {
		if (undoInFlight.current) return;
		undoInFlight.current = true;
		setUndoBusy(true);
		const remaining = new Set(ids);
		let failureMessage = '';
		try {
			for (let start = 0; start < ids.length; start += 100) {
				const response = await apiFetch({
					path: '/folioblocks/v1/media-library/assignments',
					method: 'POST',
					data: { kind, operation, ids: ids.slice(start, start + 100), term_ids: [termId] },
				});
				for (const entry of response.results) {
					if (entry.status !== 'failed') remaining.delete(entry.id);
				}
			}
		} catch (failure) {
			failureMessage = failure.message;
		} finally {
			undoInFlight.current = false;
			setUndoBusy(false);
			setRefresh((value) => value + 1);
			setOrganizationRefresh((value) => value + 1);
		}
		setAssignmentNotice(remaining.size
			? {
					status: 'error',
					text: failureMessage || __('Could not undo all assignment changes.', 'folioblocks'),
					undo: { kind, termId, operation, ids: [...remaining] },
				}
			: { status: 'success', text: __('Assignment undone.', 'folioblocks') }
		);
	};
	const drag = useMediaDrag({
		selection,
		enabled:
			!!organization?.can_assign &&
			!loading &&
			!error &&
			!organizationLoading &&
			!organizationError &&
			!assignment &&
			!undoBusy &&
			!deletion &&
			!bulkDeletion,
		onDrop: performDrop,
	});
	const organizationActions = organization?.can_assign
		? ['category', 'tag'].flatMap((kind) =>
				['add', 'remove'].map((operation) => ({
					id: `${operation}-${kind}`,
					label:
						operation === 'remove'
							? kind === 'category'
								? __('Remove category', 'folioblocks')
								: __('Remove tag', 'folioblocks')
							: kind === 'category'
								? __('Add category', 'folioblocks')
								: __('Add tag', 'folioblocks'),
					supportsBulk: true,
					disabled: undoBusy || drag.busy || loading || !!error,
					callback: (items) =>
						setAssignment({
							kind,
							operation,
							ids: items.map((item) => String(item.id)),
						}),
				}))
			)
		: [];
	const bulkDeletionTargets = getBulkDeletionTargets(result.items, selection);
	const bulkDeleteButton = bulkDeletionTargets.length ? (
		<Button
			variant="secondary"
			size="compact"
			isDestructive
			aria-haspopup="dialog"
			disabled={loading || !!error || undoBusy || drag.busy || !!assignment || !!deletion || !!bulkDeletion}
			onClick={() => setBulkDeletion(bulkDeletionTargets)}
		>
			{bulkDeletionTargets.every(({ force }) => !force)
				? __('Move selected to Trash', 'folioblocks')
				: __('Delete selected', 'folioblocks')}
		</Button>
	) : null;
	const bulkDeletionFinished = ({ deleted, failed }) => {
		const removed = new Set(deleted.map(String));
		setSelection((previous) => previous.filter((id) => !removed.has(id)));
		setRefresh((value) => value + 1);
		setOrganizationRefresh((value) => value + 1);
		const count = deleted.length;
		const success = sprintf(
			/* translators: %d is the number of media files removed from the library. */
			_n('%d media file removed.', '%d media files removed.', count, 'folioblocks'),
			count
		);
		const failure = sprintf(
			/* translators: %d is the number of media files whose deletion could not be confirmed. */
			_n('Could not confirm removal of %d file.', 'Could not confirm removal of %d files.', failed.length, 'folioblocks'),
			failed.length
		);
		setNotice({
			status: failed.length ? (count ? 'warning' : 'error') : 'success',
			text: failed.length ? [count ? success : '', failure].filter(Boolean).join(' ') : success,
		});
	};
	const metadataFields = ['all', 'image'].includes(fileType) ? getCardMetadataFields(organization?.card_metadata) : [];
	const collectionFields = [
		...fields,
		...metadataFields,
		{
			...formatField,
			elements: formatOptions(organization?.totals?.formats, fileType, formats),
			filterBy: { operators: ['isAny'] },
		},
		...[
			['fbks_categories', 'categories', __('Categories', 'folioblocks')],
			['fbks_tags', 'tags', __('Tags', 'folioblocks')],
		].map(([id, key, label]) => ({
			id,
			label,
			enableSorting: false,
			enableGlobalSearch: false,
			getValue: ({ item }) =>
				(organization?.[key] || [])
					.filter((term) => item[id]?.includes(term.id))
					.map((term) => term.name)
					.join(', '),
		})),
	];
	const collectionRef = useRef(null);
	const [selectionToolbar, setSelectionToolbar] = useState(null);
	const [bulkActions, setBulkActions] = useState(null);
	useLayoutEffect(() => {
		setSelectionToolbar(
			view.type === 'grid'
				? (collectionRef.current?.querySelector(
						'.dataviews-view-grid__bulk-actions-header'
					) ?? null)
				: null
		);
		setBulkActions(collectionRef.current?.querySelector('.dataviews-bulk-actions') ?? null);
	}, [view.type, loading, result, organization?.can_assign, selection]);
	const loadingWithoutResults = loading && result.items.length === 0;
	const collectionStatus = (
		<div className="fbks-media-collection-status">
			{!bulkActions && bulkDeleteButton}
			{category || activeTag ? (
				<div className="fbks-media-filter-summary">
					{category ? (
						<Button
							variant="tertiary"
							onClick={() => selectTerm('category', 0)}
						>
							{sprintf(
								__('Category: %s ×', 'folioblocks'),
								organization?.categories.find((term) => term.id === category)
									?.name || '…'
							)}
						</Button>
					) : null}
					{activeTag ? (
						<Button variant="tertiary" onClick={() => selectTerm('tag', 0)}>
							{sprintf(
								__('Tag: %s ×', 'folioblocks'),
								organization?.tags.find((term) => term.id === activeTag)
									?.name || '…'
							)}
						</Button>
					) : null}
				</div>
			) : null}
			<div role="status" className="fbks-media-status">
				{loading && !loadingWithoutResults ? (
					<>
						<Spinner />
						{__('Loading media…', 'folioblocks')}
					</>
				) : null}
			</div>
		</div>
	);
	const canUploadInline = supportsInlineUploader();
	return (
		<>
			<header className="fbks-media-header">
				<h1>{__('Advanced Media Library', 'folioblocks')}</h1>
				{canUploadInline ? (
					<Button
						ref={uploadToggleRef}
						variant="secondary"
						aria-expanded={!!uploadOpen}
						aria-controls={uploadOpen === null ? undefined : inlineUploaderId}
						onClick={() => setUploadOpen((previous) => !previous)}
					>
						{__('Add Media File')}
					</Button>
				) : (
					<Button variant="secondary" href="media-new.php">
						{__('Add Media File')}
					</Button>
				)}
			</header>
			{uploadOpen !== null && (
				<InlineUploader
					open={uploadOpen}
					onUploaded={refreshAfterUpload}
					organization={organization}
					category={category}
					activeTag={activeTag}
					onClose={() => {
						setUploadOpen(false);
						uploadToggleRef.current?.focus();
					}}
				/>
			)}
			{saveError && (
				<Notice
					status="warning"
					isDismissible={false}
					actions={[{ label: __('Retry', 'folioblocks'), onClick: retrySave }]}
				>
					{__('Could not save workspace preferences.', 'folioblocks')}
				</Notice>
			)}
			<ColorClassFilterSwatches palette={organization?.card_metadata?.palette} />
			{notice && (
				<Notice status={notice.status} onRemove={() => setNotice(null)}>
					{notice.text}
				</Notice>
			)}
			{assignmentNotice && (
				<Notice
					status={assignmentNotice.status}
					isDismissible={!undoBusy}
					onRemove={() => setAssignmentNotice(null)}
					actions={[
						...(assignmentNotice.undo && organization?.can_assign
							? [{
									label: __('Undo', 'folioblocks'),
									disabled: undoBusy || drag.busy || !!assignment || !!deletion,
									onClick: () => undoAssignment(assignmentNotice.undo),
								}]
							: []),
						...(assignmentNotice.retry
							? [{
									label: __('Retry', 'folioblocks'),
									disabled: undoBusy || drag.busy || loading || organizationLoading,
									onClick: () => drag.assign(assignmentNotice.retry),
								}]
							: []),
					]}
				>
					{assignmentNotice.text}
				</Notice>
			)}
			{drag.count > 0 && (
				<p role="status" className="fbks-media-drag-help">
					{sprintf(__('%d selected files', 'folioblocks'), drag.count)}.{' '}
					{__(
						'Drop onto a category or tag to add an assignment.',
						'folioblocks'
					)}
				</p>
			)}
			<div className="fbks-media-workspace">
				<aside aria-label={__('Media navigation', 'folioblocks')}>
					<h2>{__('File Types', 'folioblocks')}</h2>
					{fileTypes.map(([value, label, icon]) => (
						<Button
							key={value}
							icon={icon}
							aria-current={fileType === value ? 'page' : undefined}
							onClick={() => {
								setFileType(value);
								setSelection([]);
								setView((previous) => ({
									...previous,
									page: 1,
									filters: [
										...(value === 'all' || value === 'image'
											? (previous.filters || []).filter(({ field }) => field !== 'format')
											: []),
										...formatFilters(
											formats.filter(
												(mime) =>
													value === 'all' ||
													organization?.totals?.formats?.some(
														(entry) => entry.mime === mime && entry.group === value
													)
											)
										),
									],
								}));
							}}
						>
							{label}
						</Button>
					))}
					<OrganizationSidebar
						organization={organization}
						loading={organizationLoading}
						error={organizationError}
						onRetry={() => setOrganizationRefresh((value) => value + 1)}
						category={category}
						activeTag={activeTag}
						onSelect={selectTerm}
						onSaved={termSaved}
						collapsed={collapsed}
						setCollapsed={setCollapsed}
						drag={drag}
					/>
					<section
						className="fbks-media-totals"
						aria-busy={organizationLoading}
					>
						<h2>{__('Library totals', 'folioblocks')}</h2>
						<dl>
							<div className="fbks-media-totals-total">
								<dt>{__('Total files', 'folioblocks')}</dt>
								<dd>
									{organizationLoading || organizationError
										? '—'
										: (organization?.totals?.total?.toLocaleString() ?? '—')}
								</dd>
							</div>
							{[
								...fileTypes.slice(1),
								['other', __('Other files', 'folioblocks')],
							].map(([type, label]) => {
								const count = organization?.totals?.types?.[type] || 0;
								return !organizationLoading &&
									!organizationError &&
									count > 0 ? (
									<div key={type}>
										<dt>{label}</dt>
										<dd>{count.toLocaleString()}</dd>
									</div>
								) : null;
							})}
						</dl>
					</section>
				</aside>
				<main
					ref={collectionRef}
					aria-label={__('Media collection', 'folioblocks')}
					aria-busy={loading}
				>
					<MediaDragContext.Provider value={{ ...drag, viewType: view.type }}>
						<DataViews
							data={result.items}
							fields={collectionFields}
							selection={selection}
							onChangeSelection={(ids) => {
								if (!loading && !error && !drag.busy && !bulkDeletion) {
									setSelection(ids);
								}
							}}
							actions={[
								{
									id: 'edit-media',
									label: __('Edit Media', 'folioblocks'),
									supportsBulk: false,
									disabled: drag.busy || loading || !!error,
									callback: ([item]) => editMedia(item),
								},
								...organizationActions,
								{
									id: 'delete-media',
									disabled: drag.busy || loading || !!error,
									supportsBulk: false,
									label: (items) =>
										items[0]?.fbks_can_trash
											? __('Move to Trash', 'folioblocks')
											: __('Delete permanently', 'folioblocks'),
									isEligible: (item) => item.fbks_can_delete === true,
									callback: (items) => setDeletion(items[0]),
								},
							]}
							view={{ ...view, fields: view.fields?.filter((id) => collectionFields.some((field) => field.id === id)) }}
							onChangeView={changeView}
							defaultLayouts={defaultLayouts}
							config={mediaViewConfig}
							paginationInfo={{
								totalItems: result.total,
								totalPages: result.total_pages,
							}}
							isLoading={loading}
							getItemId={(item) => String(item.id)}
						>
							<div className="dataviews__view-actions fbks-media-view-actions">
								<div className="dataviews__search fbks-media-search">
									<DataViews.Search />
									<DataViews.FiltersToggle />
								</div>
								<DataViews.ViewConfig />
							</div>
							<DataViews.FiltersToggled className="dataviews-filters__container" />
							{error && (
								<Notice
									status="error"
									isDismissible={false}
									actions={[
										{
											label: __('Retry', 'folioblocks'),
											onClick: () => setRefresh((value) => value + 1),
										},
									]}
								>
									{error}
								</Notice>
							)}
							{selectionToolbar
								? createPortal(collectionStatus, selectionToolbar)
								: collectionStatus}
							{bulkActions && bulkDeleteButton ? createPortal(bulkDeleteButton, bulkActions) : null}
							{loadingWithoutResults ? (
								<div role="status" className="fbks-media-initial-loading">
									<span className="fbks-media-initial-loading-message">
										<Spinner />
										{__('Loading media…', 'folioblocks')}
									</span>
								</div>
							) : (
								<DataViews.Layout />
							)}
							<DataViews.Footer />
						</DataViews>
					</MediaDragContext.Provider>
				</main>
			</div>
			{assignment && organization && (
				<AssignmentDialog
					assignment={assignment}
					organization={organization}
					onClose={() => setAssignment(null)}
					onStart={() => setAssignmentNotice(null)}
					onSaved={assignmentSaved}
				/>
			)}
			{bulkDeletion && (
				<BulkDeleteMediaDialog
					targets={bulkDeletion}
					onClose={() => setBulkDeletion(null)}
					onFinished={bulkDeletionFinished}
				/>
			)}
			{deletion && (
				<DeleteMediaDialog
					item={deletion}
					onClose={() => setDeletion(null)}
					onDeleted={({ permanent }) => {
						setSelection([]);
						setRefresh((value) => value + 1);
						setOrganizationRefresh((value) => value + 1);
						setView((previous) => ({ ...previous, page: 1 }));
						setNotice({
							status: 'success',
							text: permanent
								? __('Media permanently deleted.', 'folioblocks')
								: __('Media moved to the Trash.', 'folioblocks'),
						});
					}}
				/>
			)}
		</>
	);
}

const root = document.getElementById('fbks-advanced-media');
if (root) createRoot(root).render(<App />);
