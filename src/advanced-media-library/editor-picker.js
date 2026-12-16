import { requestItems } from './items-request.mjs';
import { FilePreview } from './file-preview';
import { InlineUploader, inlineUploaderId, supportsInlineUploader } from './inline-uploader';
import { pickerUploadRecords, uploadExtensions } from './upload-assignments.mjs';
import { getCardMetadataFields, ColorClassFilterSwatches } from './card-metadata';
import { metadataCriteria } from './metadata-filters.mjs';
import { createRoot, useCallback, useEffect, useRef, useState } from '@wordpress/element';
import apiFetch from '@wordpress/api-fetch';
import { addQueryArgs } from '@wordpress/url';
import { __, _n, sprintf } from '@wordpress/i18n';
import { decodeEntities } from '@wordpress/html-entities';
import {
	Button,
	Icon,
	CheckboxControl,
	Modal,
	Notice,
} from '@wordpress/components';
import { upload, video } from '@wordpress/icons';
import { DataViewsPicker } from '@wordpress/dataviews';
import { flattenCategories } from './organization.mjs';
import { getMediaPreview } from './preview.mjs';
import { previewField, mediaViewConfig, uploadedField, formatField } from './view-options';
import { defaultMediaPageSize } from './workspace.mjs';
import './style.scss';
import './editor-picker.scss';

const fields = [
	{
		id: 'title',
		label: __('Title', 'folioblocks'),
		getValue: ({ item }) =>
			decodeEntities(item.title?.raw || item.title?.rendered || ''),
		filterBy: false,
	},
	{
		...previewField,
		render: ({ item }) => {
			if (item.mime_type?.startsWith('audio/'))
				return <FilePreview key={item.source_url || item.id} item={item} />;
			const preview = item.fbks_video_poster
				? { src: item.fbks_video_poster }
				: getMediaPreview(item);
			return preview ? (
				<img {...preview} sizes="160px" alt="" loading="lazy" />
			) : item.mime_type?.startsWith('video/') ? (
				<Icon icon={video} size={32} />
			) : <FilePreview item={item} />;
		},
		filterBy: false,
		enableSorting: false,
	},
];
const layouts = {
	pickerGrid: { layout: { mediaFit: 'contain', previewSize: 120 } },
};
const getItemId = (item) => String(item.id);

function toSelectedMedia(item) {
	const { width, height, sizes = {} } = item.media_details || {};
	return {
		id: item.id,
		url: item.source_url,
		alt: item.alt_text || '',
		mime: item.mime_type,
		mime_type: item.mime_type,
		type: item.mime_type?.split('/')[0],
		subtype: item.mime_type?.split('/')[1],
		filename: item.source_url?.split('/').pop(),
		title: decodeEntities(item.title?.raw || item.title?.rendered || ''),
		caption: item.caption?.raw || '',
		width,
		height,
		sizes: Object.fromEntries(
			Object.entries(sizes).map(([name, size]) => [
				name,
				{ ...size, url: size.source_url || size.url },
			])
		),
		folioblocks_media_metadata: item.folioblocks_media_metadata,
		folioblocks_image_meta: item.folioblocks_image_meta,
		media_details: item.media_details,
	};
}

function EditorPicker({
	onClose,
	onSelect,
	existingIds = [],
	multiple = true,
	fileType = 'image',
	formats,
}) {
	const extensions = uploadExtensions(window.fbksMediaPickerAssets?.mimeTypes || {}, fileType, formats);
	const [organization, setOrganization] = useState(null);
	const [view, setView] = useState({
		type: 'pickerGrid',
		search: '',
		page: 1,
		perPage: defaultMediaPageSize,
		sort: { field: 'date', direction: 'desc' },
		titleField: 'title',
		mediaField: 'preview',
		fields: [],
		showTitle: false,
		layout: layouts.pickerGrid.layout,
	});
	const category =
		Number(
			view.filters?.find((filter) => filter.field === 'category')?.value
		) || 0;
	const tag =
		Number(view.filters?.find((filter) => filter.field === 'tag')?.value) || 0;
	const categoryNames = new Map(
		(organization?.categories || []).map((term) => [term.id, term.name])
	);
	const tagNames = new Map(
		(organization?.tags || []).map((term) => [term.id, term.name])
	);
	const renderTerms = (ids, names) =>
		(ids || [])
			.map((id) => names.get(id))
			.filter(Boolean)
			.join(', ');
	const metadataKey = JSON.stringify(metadataCriteria(view.filters));
	const pickerFields = [
		...(fileType === 'image' ? getCardMetadataFields(organization?.card_metadata) : []),
		...fields,
		formatField,
		{ ...uploadedField, filterBy: false },
		{
			id: 'category',
			label: __('Categories', 'folioblocks'),
			getValue: ({ item }) => item.fbks_categories,
			render: ({ item }) => renderTerms(item.fbks_categories, categoryNames),
			elements: flattenCategories(organization?.categories || []).map(
				(term) => ({ label: term.path, value: String(term.id) })
			),
			filterBy: { operators: ['is'] },
			enableSorting: false,
		},
		{
			id: 'tag',
			label: __('Tags', 'folioblocks'),
			getValue: ({ item }) => item.fbks_tags,
			render: ({ item }) => renderTerms(item.fbks_tags, tagNames),
			elements: (organization?.tags || []).map((term) => ({
				label: term.name,
				value: String(term.id),
			})),
			filterBy: { operators: ['is'] },
			enableSorting: false,
		},
	];
	const [result, setResult] = useState({ items: [], total: 0, total_pages: 0 });
	const [selection, setSelection] = useState(() => new Map());
	const [loading, setLoading] = useState(true);
	const [itemsError, setItemsError] = useState('');
	const [organizationError, setOrganizationError] = useState('');
	const [uploading, setUploading] = useState(false);
	const [retry, setRetry] = useState(0);
	const [uploadOpen, setUploadOpen] = useState(null);
	const uploadButton = useRef(null);
	const closeUploader = useCallback(() => {
		setUploadOpen(false);
		uploadButton.current?.focus();
	}, []);
	const handleUploaded = useCallback(async (failed, uploaded = []) => {
		const accepted = uploaded.filter(({ mime }) =>
			formats ? formats.includes(mime) : mime?.startsWith(fileType + '/')
		);
		if (accepted.length) {
			const records = await pickerUploadRecords(accepted, apiFetch);
			setSelection((previous) => {
				const next = multiple ? new Map(previous) : new Map();
				for (const item of records) next.set(getItemId(item), item);
				return next;
			});
		}
		setRetry((value) => value + 1);
		return !failed && accepted.length === uploaded.length;
	}, [fileType, formats, multiple]);
	useEffect(() => {
		if (organization) return;
		const controller = new AbortController();
		setOrganizationError('');
		apiFetch({
			path: '/folioblocks/v1/media-library/organization',
			signal: controller.signal,
		})
			.then((response) => {
				if (!controller.signal.aborted) setOrganization(response);
			})
			.catch((error) => {
				if (!controller.signal.aborted)
					setOrganizationError(
						error.message || __('Could not load organization.', 'folioblocks')
					);
			});
		return () => controller.abort();
	}, [retry, organization]);
	const previousQuery = useRef(null);
	useEffect(() => {
		setLoading(true);
		setItemsError('');
		return requestItems(previousQuery, view.search, 0, async (signal) => {
			try {
				const response = await apiFetch({
					path: addQueryArgs('/folioblocks/v1/media-library/items', {
						representation: 'picker',
						file_type: fileType,
						...(formats ? { formats } : {}),
						...JSON.parse(metadataKey),
						category,
						tag,
						page: view.page,
						per_page: view.perPage,
						search: view.search,
						orderby: view.sort.field,
						order: view.sort.direction,
					}),
					signal,
				});
				if (!signal.aborted) setResult(response);
			} catch (error) {
				if (!signal.aborted)
					setItemsError(
						error.message || __('Could not load media.', 'folioblocks')
					);
			} finally {
				if (!signal.aborted) setLoading(false);
			}
		});
	}, [
		fileType,
		formats,
		metadataKey,
		category,
		tag,
		view.page,
		view.perPage,
		view.search,
		view.sort.field,
		view.sort.direction,
		retry,
	]);

	const existing = new Set(existingIds.map(String));
	const items = result.items.filter((item) => !existing.has(getItemId(item)));
	const changeSelection = (ids) => {
		if (loading || itemsError) return;
		setSelection((previous) => {
			const next = multiple ? new Map(previous) : new Map();
			const selected = new Set(ids);
			for (const item of items) {
				const id = getItemId(item);
				if (!selected.has(id)) next.delete(id);
			}
			for (const id of ids) {
				const item = items.find((record) => getItemId(record) === id);
				if (item) next.set(id, item);
			}
			return next;
		});
	};
	const pageIds = items.map(getItemId);
	const selectedOnPage = pageIds.filter((id) => selection.has(id));
	const allOnPage =
		pageIds.length > 0 && selectedOnPage.length === pageIds.length;
	const confirm = () => {
		if (uploading) return;
		const selected = [...selection.values()].map(toSelectedMedia);
		if (selected.length) onSelect(multiple ? selected : selected[0]);
	};
	const actions = [
		{
			id: 'select-media',
			label: __('Select', 'folioblocks'),
			supportsBulk: multiple,
			callback: confirm,
		},
	];
	const error = organizationError || itemsError;
	return (
		<Modal
			title={__('Advanced Media Library', 'folioblocks')}
			onRequestClose={onClose}
			className="fbks-editor-media-picker"
			headerActions={
				extensions && supportsInlineUploader() ? (
					<Button
						ref={uploadButton}
						icon={upload}
						aria-expanded={!!uploadOpen}
						aria-controls={uploadOpen === null ? undefined : inlineUploaderId}
						onClick={() => uploadOpen ? closeUploader() : setUploadOpen(true)}
						isBusy={uploading}
					>
						{__('Upload Media')}
					</Button>
				) : null
			}
		>
			{uploadOpen !== null && (
				<div className="fbks-editor-media-picker__uploads">
					<InlineUploader
						open={uploadOpen}
						onClose={closeUploader}
						onUploaded={handleUploaded}
						onBusy={setUploading}
						onComplete={closeUploader}
						multiple={multiple}
						extensions={extensions}
						organization={organization}
						category={category}
						activeTag={tag}
					/>
				</div>
			)}
			<ColorClassFilterSwatches palette={organization?.card_metadata?.palette} />
			{error && (
				<Notice
					status="error"
					isDismissible={false}
					actions={[
						{
							label: __('Retry', 'folioblocks'),
							onClick: () => setRetry((value) => value + 1),
						},
					]}
				>
					{error}
				</Notice>
			)}
			<div className="fbks-editor-media-picker__workspace">
				<DataViewsPicker
					data={items}
					actions={actions}
					fields={pickerFields}
					view={view}
					defaultLayouts={layouts}
					config={mediaViewConfig}
					onChangeView={(next) =>
						setView({
							...next,
							page:
								next.search !== view.search ||
								next.perPage !== view.perPage ||
								next.sort.field !== view.sort.field ||
								next.sort.direction !== view.sort.direction ||
								JSON.stringify(next.filters || []) !== JSON.stringify(view.filters || [])
									? 1
									: next.page,
						})
					}
					getItemId={getItemId}
					isLoading={loading}
					selection={selectedOnPage}
					onChangeSelection={changeSelection}
					paginationInfo={{
						totalItems: result.total,
						totalPages: result.total_pages,
					}}
				>
					<div className="dataviews__view-actions fbks-editor-media-picker__toolbar">
						<div className="dataviews__search fbks-editor-media-picker__toolbar">
							<DataViewsPicker.Search />
							<DataViewsPicker.FiltersToggle />
						</div>
						<DataViewsPicker.ViewConfig />
					</div>
					<DataViewsPicker.FiltersToggled className="dataviews-filters__container" />
					<DataViewsPicker.Layout />
					<DataViewsPicker.Pagination />
				</DataViewsPicker>
			</div>
			<div className="fbks-editor-media-picker__actions">
				<div className="fbks-editor-media-picker__count">
					{multiple && <CheckboxControl
						aria-label={__('Select all on this page')}
						checked={allOnPage}
						indeterminate={selectedOnPage.length > 0 && !allOnPage}
						disabled={!pageIds.length || loading || !!error}
						onChange={(checked) => changeSelection(checked ? pageIds : [])}
					/>}
					<span>
						{sprintf(
							_n('%s item', '%s items', items.length),
							items.length.toLocaleString()
						)}
					</span>
					{selection.size > selectedOnPage.length && (
						<span role="status">{sprintf(__('%d selected in total', 'folioblocks'), selection.size)}</span>
					)}
				</div>
				<Button
					variant="primary"
					disabled={!selection.size || !!error || uploading}
					onClick={confirm}
				>
					{__('Select', 'folioblocks')}
				</Button>
			</div>
		</Modal>
	);
}
let closeActivePicker;
window.fbksOpenAdvancedMedia = ({ allowedTypes = [], multiple, onSelect, existingIds }) => {
	const types = [...new Set(allowedTypes)];
	const [fileType] = (types[0] || '').split('/');
	if (!['image', 'video', 'audio'].includes(fileType)) return false;
	const formats = types.includes(fileType) ? undefined : types;
	if (!types.every((type) => type === fileType || type.startsWith(fileType + '/'))) return false;

	closeActivePicker?.();
	const container = document.createElement('div');
	document.body.appendChild(container);
	const root = createRoot(container);
	const close = () => {
		closeActivePicker = undefined;
		root.unmount();
		container.remove();
	};
	closeActivePicker = close;
	root.render(
		<EditorPicker
			fileType={fileType}
			formats={formats}
			multiple={Boolean(multiple)}
			existingIds={existingIds}
			onClose={close}
			onSelect={(media) => {
				close();
				onSelect(media);
			}}
		/>
	);
	return true;
};
