import { hasAdvancedMediaPicker, openBlockMedia } from '../fbks-helpers/mediaPicker';
/**
 * PB Image Stack Block
 * Edit JS
 */
import { __ } from "@wordpress/i18n";
import { useEffect, useRef } from "@wordpress/element";
import { useSelect, useDispatch } from "@wordpress/data";
import {
	BlockControls,
	useBlockProps,
	useInnerBlocksProps,
} from "@wordpress/block-editor";
import { createBlock } from "@wordpress/blocks";
import { Button, ToolbarGroup, ToolbarButton } from "@wordpress/components";
import { row as rowIcon } from "@wordpress/icons";
import { decodeEntities } from "@wordpress/html-entities";
import { IconImageBlock } from "../fbks-helpers/icons";
import { getExifAttributesFromMedia } from "../fbks-helpers/exifMetadata";

const ALLOWED_BLOCKS = [
	"folioblocks/pb-image-block",
	"folioblocks/pb-image-row",
];

const isEmptyImageBlock = (block) =>
	block?.name === "folioblocks/pb-image-block" &&
	!block?.attributes?.id &&
	!block?.attributes?.src;

export default function Edit({ clientId }) {
	const MAX_IMAGES = 4;
	const { replaceInnerBlocks } = useDispatch("core/block-editor");
	const hasOpenedMediaFrame = useRef(false);

	const innerBlocks = useSelect(
		(select) => select("core/block-editor").getBlocks(clientId),
		[clientId],
	);

	const innerBlocksProps = useInnerBlocksProps(
		{ className: "pb-image-stack" },
		{
			allowedBlocks: ALLOWED_BLOCKS,
			orientation: "vertical",
		},
	);

	const addImageBlock = async () => {
		if (innerBlocks.length >= MAX_IMAGES) {
			return;
		}

		openBlockMedia("image", __("Select Image", "folioblocks"), __("Add Image", "folioblocks"), async (image) => {

			// Fetch the full media object to get the title
			try {
				const response = await wp.apiFetch({
					path: `/wp/v2/media/${image.id}`,
				});

				const title = decodeEntities(response.title?.rendered || "");

				const newBlock = createBlock("folioblocks/pb-image-block", {
					id: image.id,
					src: image.url,
					alt: image.alt || "",
					title,
					caption: image.caption || "",
					sizes: image.sizes || {},
					width: image.width || 0,
					height: image.height || 0,
					...(getExifAttributesFromMedia(response) ||
						getExifAttributesFromMedia(image) ||
						{}),
				});

				replaceInnerBlocks(clientId, [...innerBlocks, newBlock], false);
			} catch (error) {
				console.error("Failed to fetch image title:", error);
			}
		});
	};

	useEffect(() => {
		const timer = setTimeout(() => {
			if (innerBlocks.length === 0 && !hasOpenedMediaFrame.current && !hasAdvancedMediaPicker()) {
				openBlockMedia("image", __("Select Image", "folioblocks"), __("Add Image", "folioblocks"), (image) => {
					const newBlock = createBlock("folioblocks/pb-image-block", {
						id: image.id,
						src: image.url,
						alt: image.alt,
						title: image.title,
						caption: image.caption,
						sizes: image.sizes,
						width: image.width,
						height: image.height,
					});

					replaceInnerBlocks(clientId, [newBlock], false);
					hasOpenedMediaFrame.current = true;
				});
			}
		}, 50); // Allow React updates to settle

		return () => clearTimeout(timer);
	}, [innerBlocks, clientId, replaceInnerBlocks]);

	useEffect(() => {
		if (innerBlocks.length > MAX_IMAGES) {
			const trimmedBlocks = innerBlocks.slice(0, MAX_IMAGES);
			replaceInnerBlocks(clientId, trimmedBlocks, false);
		}
	}, [innerBlocks, clientId, replaceInnerBlocks]);

	useEffect(() => {
		const hasEmptyPlaceholder = innerBlocks.some(isEmptyImageBlock);
		const hasPopulatedImage = innerBlocks.some(
			(block) =>
				block?.name === "folioblocks/pb-image-block" &&
				!isEmptyImageBlock(block),
		);

		if (hasEmptyPlaceholder && hasPopulatedImage) {
			replaceInnerBlocks(
				clientId,
				innerBlocks.filter((block) => !isEmptyImageBlock(block)),
				false,
			);
		}
	}, [innerBlocks, clientId, replaceInnerBlocks]);

	const blockProps = useBlockProps();

	return (
		<>
			<BlockControls>
				<ToolbarGroup>
					<ToolbarButton
						icon={IconImageBlock}
						label={__("Add Image", "folioblocks")}
						onClick={addImageBlock}
						disabled={innerBlocks.length >= MAX_IMAGES}
					>
						{__("Add Image", "folioblocks")}
					</ToolbarButton>
					<ToolbarButton
						icon={rowIcon}
						label={__("Add Image Row", "folioblocks")}
						onClick={() => {
							const newRowBlock = createBlock("folioblocks/pb-image-row");
							replaceInnerBlocks(
								clientId,
								[...innerBlocks, newRowBlock],
								false,
							);
						}}
						disabled={innerBlocks.length >= MAX_IMAGES}
					>
						{__("Add Image Row", "folioblocks")}
					</ToolbarButton>
				</ToolbarGroup>
			</BlockControls>
			<div {...blockProps}>
				<div {...innerBlocksProps} />
				{innerBlocks.length === 0 && hasAdvancedMediaPicker() && (
					<Button variant="secondary" onClick={addImageBlock}>
						{__("Media Library")}
					</Button>
				)}
			</div>
		</>
	);
}
