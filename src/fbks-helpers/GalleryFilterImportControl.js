import apiFetch from "@wordpress/api-fetch";
import { BaseControl, Button, Flex } from "@wordpress/components";
import { useRegistry } from "@wordpress/data";
import { useEffect, useRef, useState } from "@wordpress/element";
import { __, sprintf } from "@wordpress/i18n";
import { folder, tag } from "@wordpress/icons";
import { mergeGalleryFilters } from "./galleryFilterImport.mjs";

async function fetchGalleryFilters(gallery, kind, signal) {
	const ids = [
		...new Set(
			gallery.innerBlocks
				.filter((block) => block.name === "folioblocks/pb-image-block")
				.map((block) => Number(block.attributes.id))
				.filter((id) => id > 0),
		),
	];
	const labels = {};
	for (let i = 0; i < ids.length; i += 100) {
		Object.assign(
			labels,
			await apiFetch({
				path: "/folioblocks/v1/media-library/gallery-filters",
				method: "POST",
				data: { kind, ids: ids.slice(i, i + 100) },
				signal: signal,
			}),
		);
	}
	return labels;
}

// Consume the default once, even when no terms match or the request fails.
export function useInitialGalleryFilters(
	clientId,
	attributes,
	setAttributes,
	innerBlocks,
) {
	const registry = useRegistry();
	const { defaultFilterSource: kind, enableFilter, filtersInput } = attributes;
	const consumed = useRef(false);
	useEffect(() => {
		if (consumed.current || !["category", "tag"].includes(kind)) return;
		if (
			enableFilter &&
			!filtersInput &&
			window.fbksGalleryFilterImport &&
			!innerBlocks?.some((block) => Number(block.attributes.id) > 0)
		)
			return;

		consumed.current = true;
		setAttributes({ defaultFilterSource: "manual" });
		if (!enableFilter || filtersInput || !window.fbksGalleryFilterImport)
			return;
		const editor = registry.select("core/block-editor");
		const gallery = editor.getBlock(clientId);
		if (!gallery) return;
		fetchGalleryFilters(gallery, kind)
			.then((labels) => {
				const current = editor.getBlock(clientId);
				if (
					!current?.attributes.enableFilter ||
					current.attributes.filtersInput
				)
					return;
				// Ignore images added or replaced while the lookup was running.
				const original = new Map(
					gallery.innerBlocks.map((block) => [
						block.clientId,
						block.attributes.id,
					]),
				);
				const remaining = current.innerBlocks.filter(
					(block) => original.get(block.clientId) === block.attributes.id,
				);
				const { updates } = mergeGalleryFilters(
					{ ...current, innerBlocks: remaining },
					labels,
				);
				const keys = Object.keys(updates);
				if (keys.length)
					registry
						.dispatch("core/block-editor")
						.updateBlockAttributes(keys, updates, true);
			})
			.catch(() => {
				if (editor.getBlock(clientId))
					registry
						.dispatch("core/notices")
						.createWarningNotice(
							__(
								"Could not import gallery filters. Try again in Gallery Filtering Settings.",
								"folioblocks",
							),
							{ type: "snackbar" },
						);
			});
	}, [
		clientId,
		kind,
		enableFilter,
		filtersInput,
		innerBlocks,
		registry,
		setAttributes,
	]);
}

export default function GalleryFilterImport({ clientId, filtersInput }) {
	const registry = useRegistry();
	const request = useRef();
	const [busy, setBusy] = useState("");
	const [message, setMessage] = useState("");
	useEffect(() => {
		setMessage("");
		setBusy("");
		return () => request.current?.abort();
	}, [clientId]);

	async function importFilters(kind) {
		const editor = registry.select("core/block-editor");
		const gallery = editor.getBlock(clientId);
		const controller = new AbortController();
		request.current = controller;
		setBusy(kind);
		setMessage("");
		try {
			const labels = await fetchGalleryFilters(
				gallery,
				kind,
				controller.signal,
			);
			if (controller.signal.aborted) return;
			const current = editor.getBlock(clientId);
			if (!current?.attributes.enableFilter) return;
			const { updates, count, images, skipped } = mergeGalleryFilters(
				current,
				labels,
			);
			const keys = Object.keys(updates);
			if (keys.length) {
				// One editor action keeps the filter bar and all image assignments in the same undo step.
				registry
					.dispatch("core/block-editor")
					.updateBlockAttributes(keys, updates, true);
			}
			let result =
				kind === "category"
					? __("No categories found on these images.", "folioblocks")
					: __("No tags found on these images.", "folioblocks");
			if (count) {
				result = keys.length
					? sprintf(
							/* translators: 1: filter count, 2: matching image count. */
							__(
								"Filters imported: %1$d. Matching images: %2$d.",
								"folioblocks",
							),
							count,
							images,
						)
					: __("These filters are already assigned.", "folioblocks");
			}
			if (skipped) {
				result =
					(count ? result + " " : "") +
					__(
						"Names containing commas or equal to “All” were skipped.",
						"folioblocks",
					);
			}
			setMessage({
				text: result,
				input:
					updates[clientId]?.filtersInput ??
					current.attributes.filtersInput ??
					"",
			});
		} catch {
			if (!controller.signal.aborted)
				setMessage(
					__("Could not import filters. Please try again.", "folioblocks"),
				);
		} finally {
			if (!controller.signal.aborted) setBusy("");
		}
	}

	return (
		<BaseControl
			__nextHasNoMarginBottom
			help={__(
				"Import categories or tags assigned to the images in this gallery. Review the filters before publishing.",
				"folioblocks",
			)}
		>
			<BaseControl.VisualLabel>
				{__("Import from Media Library", "folioblocks")}
			</BaseControl.VisualLabel>
			<Flex wrap="wrap" justify="flex-start">
				{[
					["category", folder, __("Categories", "folioblocks")],
					["tag", tag, __("Tags", "folioblocks")],
				].map(([kind, icon, label]) => (
					<Button
						key={kind}
						variant="secondary"
						icon={icon}
						disabled={!!busy}
						isBusy={busy === kind}
						onClick={() => importFilters(kind)}
					>
						{label}
					</Button>
				))}
			</Flex>
			<div role="status">
				{typeof message === "string"
					? message
					: message.input === filtersInput && message.text}
			</div>
		</BaseControl>
	);
}
