import {
	useCallback,
	useEffect,
	useMemo,
	useRef,
	useState,
} from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';
import {
	Button,
	ColorPalette,
	DropdownMenu,
	Modal,
	Notice,
	SelectControl,
	TextControl,
	Popover,
	SlotFillProvider,
} from '@wordpress/components';
import {
	Icon,
	chevronRight,
	folder,
	tag,
	plus,
	moreVertical,
} from '@wordpress/icons';
import apiFetch from '@wordpress/api-fetch';
import { descendantIds, flattenCategories } from './organization.mjs';
import { folderPalette } from './folder-palette.mjs';

const labels = {
	category: {
		heading: __('Categories', 'folioblocks'),
		create: __('Create category', 'folioblocks'),
		edit: __('Edit category', 'folioblocks'),
		remove: __('Delete category', 'folioblocks'),
		all: __('All categories', 'folioblocks'),
	},
	tag: {
		heading: __('Tags', 'folioblocks'),
		create: __('Create tag', 'folioblocks'),
		edit: __('Edit tag', 'folioblocks'),
		remove: __('Delete tag', 'folioblocks'),
		all: __('All tags', 'folioblocks'),
	},
};

const folderColors = [
	{ slug: 'blue', name: __('Blue', 'folioblocks'), color: '#2563eb' },
	{ slug: 'green', name: __('Green', 'folioblocks'), color: '#16a34a' },
	{ slug: 'yellow', name: __('Yellow', 'folioblocks'), color: '#eab308' },
	{ slug: 'orange', name: __('Orange', 'folioblocks'), color: '#f97316' },
	{ slug: 'red', name: __('Red', 'folioblocks'), color: '#dc2626' },
	{ slug: 'purple', name: __('Purple', 'folioblocks'), color: '#9333ea' },
	{ slug: 'pink', name: __('Pink', 'folioblocks'), color: '#db2777' },
	{ slug: 'gray', name: __('Gray', 'folioblocks'), color: '#64748b' },
];

function TermDialog({ editor, categories, palette, onClose, onSaved }) {
	const { kind, term, remove } = editor;
	const [name, setName] = useState(term?.name || '');
	const [parent, setParent] = useState(term?.parent || editor.parent || 0);
	const [color, setColor] = useState(term?.color || '');
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState('');
	const colors = useMemo(() => folderPalette(palette, folderColors), [palette]);
	const excluded = term ? descendantIds(categories, term.id) : new Set();
	const save = async (event) => {
		event.preventDefault();
		setBusy(true);
		setError('');
		try {
			await apiFetch({
				path: `/folioblocks/v1/media-library/terms${term ? `/${term.id}` : ''}`,
				method: remove ? 'DELETE' : term ? 'PATCH' : 'POST',
				data: remove ? { kind } : { kind, name, parent: Number(parent), color },
			});
			onSaved({
				kind,
				id: term?.id,
				deleted: remove,
				queryChanged: remove || (term && Number(parent) !== term.parent),
			});
			onClose();
		} catch (failure) {
			setError(
				failure.message || __('Could not save this change.', 'folioblocks')
			);
		} finally {
			setBusy(false);
		}
	};
	return (
		<SlotFillProvider>
			<Modal
				title={
					remove
						? labels[kind].remove
						: term
							? labels[kind].edit
							: labels[kind].create
				}
				onRequestClose={() => !busy && onClose()}
				isDismissible={!busy}
			>
				<form onSubmit={save} className="fbks-media-dialog">
					{error && (
						<Notice status="error" isDismissible={false}>
							{error}
						</Notice>
					)}
					{remove ? (
						<p>
							{sprintf(
								kind === 'category'
									? __(
											'Delete “%s”? Files remain in the library. Only this category’s assignments are removed; subcategories are reparented to its parent.',
											'folioblocks'
										)
									: __(
											'Delete “%s”? Files remain in the library. Only this tag’s assignments are removed.',
											'folioblocks'
										),
								term.name
							)}
						</p>
					) : (
						<>
							<TextControl
								label={__('Name', 'folioblocks')}
								value={name}
								onChange={setName}
								maxLength={200}
								disabled={busy}
								autoFocus
							/>
							{kind === 'category' && (
								<>
									<SelectControl
										label={__('Parent category', 'folioblocks')}
										value={parent}
										onChange={setParent}
										disabled={busy}
										options={[
											{
												label: __('None (top level)', 'folioblocks'),
												value: 0,
											},
											...flattenCategories(categories)
												.filter((entry) => !excluded.has(entry.id))
												.map((entry) => ({
													label: entry.path,
													value: entry.id,
												})),
										]}
									/>
									<fieldset
										className="fbks-media-folder-colors"
										disabled={busy}
									>
										<legend>{__('Folder color', 'folioblocks')}</legend>
										<ColorPalette
											aria-label={__('Folder color', 'folioblocks')}
											colors={colors}
											value={color || undefined}
											onChange={(next) => {
												if (!busy) setColor(next || '');
											}}
											enableAlpha={false}
											clearable
										/>
									</fieldset>
								</>
							)}
						</>
					)}
					<div className="fbks-media-dialog-actions">
						<Button variant="secondary" onClick={onClose} disabled={busy}>
							{__('Cancel', 'folioblocks')}
						</Button>
						<Button
							variant="primary"
							isDestructive={remove}
							type="submit"
							disabled={busy || (!remove && !name.trim())}
							isBusy={busy}
						>
							{remove ? __('Delete', 'folioblocks') : __('Save', 'folioblocks')}
						</Button>
					</div>
				</form>
				<Popover.Slot />
			</Modal>
		</SlotFillProvider>
	);
}

export function OrganizationSidebar({
	organization,
	loading,
	error,
	onRetry,
	category,
	activeTag,
	onSelect,
	onSaved,
	collapsed,
	setCollapsed,
	drag,
}) {
	const [editor, setEditor] = useState(null);
	const expansion = useRef(null);
	const stopExpansion = useCallback(() => {
		if (expansion.current) clearTimeout(expansion.current.timer);
		expansion.current = null;
	}, []);
	useEffect(() => {
		if (!drag?.count) stopExpansion();
		return stopExpansion;
	}, [drag?.count, stopExpansion]);
	const expandOnHover = (term) => {
		if (
			!term.hasChildren ||
			!collapsed.has(term.id) ||
			expansion.current?.id === term.id
		)
			return;
		stopExpansion();
		expansion.current = {
			id: term.id,
			timer: setTimeout(
				() =>
					setCollapsed((previous) => {
						const next = new Set(previous);
						next.delete(term.id);
						return next;
					}),
				650
			),
		};
	};
	const categories = organization?.categories || [];
	const canManage = organization?.can_manage;
	return (
		<>
			{error && (
				<Notice
					status="error"
					isDismissible={false}
					actions={[{ label: __('Retry', 'folioblocks'), onClick: onRetry }]}
				>
					{error}
				</Notice>
			)}
			{['category', 'tag'].map((kind) => {
				const terms =
					kind === 'category'
						? flattenCategories(categories)
						: organization?.tags || [];
				const hidden = new Set();
				return (
					<section
						key={kind}
						className="fbks-media-organization-section"
						aria-busy={loading}
					>
						<div className="fbks-media-section-heading">
							<h2>{labels[kind].heading}</h2>
							{canManage && (
								<Button
									icon={plus}
									label={labels[kind].create}
									size="small"
									onClick={() => setEditor({ kind })}
								/>
							)}
						</div>
						<Button
							className="fbks-media-all-terms"
							aria-current={
								(kind === 'category' ? category : activeTag) === 0
									? 'page'
									: undefined
							}
							onClick={() => onSelect(kind, 0)}
						>
							{labels[kind].all}
						</Button>
						{loading && !organization && (
							<p role="status">{__('Loading organization…', 'folioblocks')}</p>
						)}
						{!loading && !error && !terms.length && (
							<p>
								{kind === 'category'
									? __('No categories yet.', 'folioblocks')
									: __('No tags yet.', 'folioblocks')}
							</p>
						)}
						{terms.map((term) => {
							const targetProps = drag?.targetProps(kind, term.id) || {};
							if (
								kind === 'category' &&
								(hidden.has(term.parent) || collapsed.has(term.parent))
							) {
								hidden.add(term.id);
								return null;
							}
							return (
								<div
									className="fbks-media-term-row"
									key={term.id}
									style={{
										paddingInlineStart:
											kind === 'category' ? Math.min(term.depth, 12) * 12 : 0,
									}}
								>
									{kind === 'category' && (
										<span className="fbks-media-term-expander">
											{term.hasChildren && (
												<Button
													icon={chevronRight}
													className={
														collapsed.has(term.id) ? '' : 'is-expanded'
													}
													label={sprintf(
														collapsed.has(term.id)
															? __('Expand %s', 'folioblocks')
															: __('Collapse %s', 'folioblocks'),
														term.name
													)}
													size="small"
													aria-expanded={!collapsed.has(term.id)}
													onClick={() =>
														setCollapsed((previous) => {
															const next = new Set(previous);
															if (next.has(term.id)) next.delete(term.id);
															else next.add(term.id);
															return next;
														})
													}
												/>
											)}
										</span>
									)}
									<Button
										className="fbks-media-term-select"
										{...targetProps}
										onDragOver={(event) => {
											targetProps.onDragOver?.(event);
											if (event.defaultPrevented && kind === 'category')
												expandOnHover(term);
										}}
										onDragLeave={(event) => {
											targetProps.onDragLeave?.(event);
											if (
												!(event.relatedTarget instanceof Node) ||
												!event.currentTarget.contains(event.relatedTarget)
											)
												stopExpansion();
										}}
										title={
											drag?.count
												? sprintf(
														__('Add to %s', 'folioblocks'),
														term.path || term.name
													)
												: term.path || term.name
										}
										aria-current={
											(kind === 'category' ? category : activeTag) === term.id
												? 'page'
												: undefined
										}
										onClick={() => onSelect(kind, term.id)}
									>
										<span
											className={
												kind === 'category' && term.color
													? 'fbks-media-folder-filled'
													: undefined
											}
											style={{ color: term.color || undefined }}
										>
											<Icon icon={kind === 'category' ? folder : tag} />
										</span>
										<span className="fbks-media-term-name">{term.name}</span>
										<span className="fbks-media-term-count">
											{loading || error ? '—' : term.count}
										</span>
									</Button>
									{canManage && (
										<DropdownMenu
											icon={moreVertical}
											label={sprintf(__('Manage %s', 'folioblocks'), term.name)}
											controls={[
												{
													title: labels[kind].edit,
													onClick: () => setEditor({ kind, term }),
												},
												...(kind === 'category'
													? [
															{
																title: __('Add subcategory', 'folioblocks'),
																onClick: () =>
																	setEditor({ kind, parent: term.id }),
															},
														]
													: []),
												{
													title: labels[kind].remove,
													onClick: () =>
														setEditor({ kind, term, remove: true }),
												},
											]}
										/>
									)}
								</div>
							);
						})}
					</section>
				);
			})}
			{editor && (
				<TermDialog
					editor={editor}
					categories={categories}
					palette={organization?.folder_palette}
					onClose={() => setEditor(null)}
					onSaved={onSaved}
				/>
			)}
		</>
	);
}

export function AssignmentDialog({
	assignment,
	organization,
	onClose,
	onSaved,
	onStart,
}) {
	const { kind, operation, ids } = assignment;
	const [termId, setTermId] = useState('');
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState('');
	const completed = useRef(new Map());
	const terms =
		kind === 'category'
			? flattenCategories(organization.categories)
			: organization.tags;
	const title =
		operation === 'remove'
			? __('Remove assignment', 'folioblocks')
			: kind === 'category'
				? __('Add category', 'folioblocks')
				: __('Add tag', 'folioblocks');
	const save = async (event) => {
		event.preventDefault();
		setBusy(true);
		setError('');
		onStart();
		const target = Number(termId);
		const previous = completed.current;
		const pending = ids.map(Number).filter((id) => !previous.has(id) || previous.get(id).status === 'failed');
		const context = { kind, operation, termId: target };
		try {
			for (let start = 0; start < pending.length; start += 100) {
				const response = await apiFetch({
					path: '/folioblocks/v1/media-library/assignments',
					method: 'POST',
					data: {
						kind,
						operation,
						ids: pending.slice(start, start + 100),
						term_ids: [target],
					},
				});
				for (const entry of response.results) {
					const earlier = previous.get(entry.id);
					previous.set(entry.id, {
						...entry,
						changed: entry.changed?.length ? entry.changed : earlier?.changed || [],
					});
				}
			}
			onSaved([...previous.values()], context);
			onClose();
		} catch (failure) {
			if (previous.size) onSaved([...previous.values()], context);
			setError(
				failure.message ||
					__(
						'Could not finish the assignment. Completed batches have been refreshed; retrying is safe.',
						'folioblocks'
					)
			);
		} finally {
			setBusy(false);
		}
	};
	return (
		<Modal
			title={title}
			onRequestClose={() => !busy && onClose()}
			isDismissible={!busy}
		>
			<form onSubmit={save} className="fbks-media-dialog">
				{error && (
					<Notice status="error" isDismissible={false}>
						{error}
					</Notice>
				)}
				<p>{sprintf(__('%d selected files', 'folioblocks'), ids.length)}</p>
				<SelectControl
					label={
						kind === 'category'
							? __('Category', 'folioblocks')
							: __('Tag', 'folioblocks')
					}
					value={termId}
					onChange={setTermId}
					disabled={busy || completed.current.size > 0}
					options={[
						{ label: __('Choose…', 'folioblocks'), value: '' },
						...terms.map((term) => ({
							label: term.path || term.name,
							value: term.id,
						})),
					]}
				/>
				<p>
					{operation === 'remove'
						? kind === 'category'
							? __(
									'Only the selected direct assignment is removed. Membership through subcategories is preserved.',
									'folioblocks'
								)
							: __(
									'Only this tag is removed. Other category and tag assignments are preserved.',
									'folioblocks'
								)
						: __(
								'Existing category and tag assignments are preserved.',
								'folioblocks'
							)}
				</p>
				<div className="fbks-media-dialog-actions">
					<Button variant="secondary" disabled={busy} onClick={onClose}>
						{__('Cancel', 'folioblocks')}
					</Button>
					<Button
						variant="primary"
						type="submit"
						disabled={busy || !termId}
						isBusy={busy}
					>
						{operation === 'remove'
							? __('Remove assignment', 'folioblocks')
							: __('Add assignment', 'folioblocks')}
					</Button>
				</div>
			</form>
		</Modal>
	);
}
