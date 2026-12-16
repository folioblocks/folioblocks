import { openGalleryImages, FolioMediaPlaceholder } from '../fbks-helpers/mediaPicker';
import useGlobalBlockDefaults from '../fbks-helpers/useGlobalBlockDefaults';
import blockMetadata from './block.json';
/**
 * Grid Gallery Block
 * Edit JS
 */
import { __ } from '@wordpress/i18n';
import {
	useBlockProps,
	useInnerBlocksProps,
	InspectorControls,
	BlockControls,
	store as blockEditorStore,
} from '@wordpress/block-editor';
import {
	PanelBody,
	SelectControl,
	ToolbarGroup,
	ToolbarButton,
	ToggleControl,
} from '@wordpress/components';
import { useEffect, useRef, useCallback, useState } from '@wordpress/element';
import { useDispatch, useSelect } from '@wordpress/data';
import { applyFilters } from '@wordpress/hooks';
import { plus } from '@wordpress/icons';
import { decodeEntities } from '@wordpress/html-entities';
import ResponsiveRangeControl from '../fbks-helpers/ResponsiveRangeControl';
import ResponsiveRangeInspector, { ResponsiveLayoutInspector } from '../fbks-helpers/ResponsiveRangeInspector';
import { IconGridGallery, IconPBSpinner } from '../fbks-helpers/icons';
import { fbksNormalizeActiveFilterValue } from '../fbks-helpers/filterConstants';
import { getExifAttributesFromMedia } from '../fbks-helpers/exifMetadata';
import { getImageSizeOptions } from '../fbks-helpers/imageSizeOptions';
import { imageProFeatureNotice } from '../fbks-helpers/imageProFeatureNotices';
import { useProofingGalleryContext } from '../fbks-helpers/useProofingGalleryContext';
import './editor.scss';

const ALLOWED_BLOCKS = [ 'folioblocks/pb-image-block' ];

const getSyncedGalleryImages = ( blocks ) =>
	blocks.map( ( block ) => ( {
		id: block.attributes.id,
		src: block.attributes.src,
		alt: block.attributes.alt,
		title: block.attributes.title,
		caption: block.attributes.caption,
		width: block.attributes.width,
		height: block.attributes.height,
	} ) );

const getComparableGalleryImage = ( image = {} ) => ( {
	id: image.id || 0,
	src: image.src || '',
	alt: image.alt || '',
	title: image.title || '',
	caption: image.caption || '',
	width: image.width || 0,
	height: image.height || 0,
} );

const areGalleryImagesEqual = ( currentImages = [], nextImages = [] ) =>
	JSON.stringify( currentImages.map( getComparableGalleryImage ) ) ===
	JSON.stringify( nextImages.map( getComparableGalleryImage ) );

const getImageClickAction = ( {
	lightbox,
	enableDownload,
	enableWooCommerce,
	imageClickAction,
} ) => {
	if ( imageClickAction ) {
		return imageClickAction;
	}
	if ( enableWooCommerce ) {
		return 'woocommerce';
	}
	if ( enableDownload ) {
		return 'download';
	}
	if ( lightbox ) {
		return 'lightbox';
	}
	return 'none';
};

const getImageClickAttributes = ( value ) => {
	switch ( value ) {
		case 'video_lightbox':
            return { imageClickAction: 'video_lightbox', imageClickTarget: 'icon', linkIconDisplay: 'hover', lightbox: true, enableLightbox: true, lightboxZoom: false, enableDownload: false, enableWooCommerce: false };
        case 'lightbox':
			return {
				imageClickAction: 'lightbox',
				lightbox: true,
				enableDownload: false,
				enableWooCommerce: false,
			};
		case 'download':
			return {
				imageClickAction: 'download',
				imageClickTarget: 'icon',
				lightbox: false,
				enableDownload: true,
				enableWooCommerce: false,
			};
		case 'woocommerce':
			return {
				imageClickAction: 'woocommerce',
				imageClickTarget: 'icon',
				enableDownload: false,
				enableWooCommerce: true,
			};
		case 'media_file':
			return {
				imageClickAction: 'media_file',
				lightbox: false,
				enableDownload: false,
				enableWooCommerce: false,
			};
		case 'custom_url':
			return {
				imageClickAction: 'custom_url',
				imageClickTarget: 'icon',
				lightbox: false,
				enableDownload: false,
				enableWooCommerce: false,
			};
		case 'page_post':
			return {
				imageClickAction: 'page_post',
				imageClickTarget: 'icon',
				lightbox: false,
				enableDownload: false,
				enableWooCommerce: false,
			};
		case 'none':
		default:
			return {
				imageClickAction: 'none',
				lightbox: false,
				enableDownload: false,
				enableWooCommerce: false,
			};
	}
};

// Improved layout calculation for grid gallery: uses gallery width and column settings
const applyGridLayout = ( galleryRef, wrapperRef, { columns } = {} ) => {
	const gallery = galleryRef?.current;
	if ( ! gallery ) {
		return;
	}

	// IMPORTANT: measure the width of the outer block wrapper (blockProps div).
	// The inner `.pb-grid-gallery` can report an editor canvas width that does not
	// match the actual constrained content width.
	const widthEl = wrapperRef?.current || gallery;
	const widthRect = widthEl.getBoundingClientRect();
	const galleryWidth = widthRect.width || 0;
	if ( ! galleryWidth ) {
		return;
	}

	// Helper: count grid tracks in a computed `grid-template-columns` string.
	// Computed values often look like: `minmax(0px, 1fr) minmax(0px, 1fr) ...`
	// Note: there can be spaces inside parentheses, so we can't just `.split(' ')`.
	const countGridTracks = ( template ) => {
		if ( ! template ) {
			return 0;
		}
		let count = 0;
		let depth = 0;
		let token = '';
		for ( let i = 0; i < template.length; i++ ) {
			const ch = template[ i ];
			if ( ch === '(' ) {
				depth++;
			}
			if ( ch === ')' ) {
				depth = Math.max( 0, depth - 1 );
			}

			if ( ch === ' ' && depth === 0 ) {
				if ( token.trim() ) {
					count++;
					token = '';
				}
			} else {
				token += ch;
			}
		}
		if ( token.trim() ) {
			count++;
		}
		return count;
	};

	// Determine the *actual rendered* column count from CSS.
	// In the editor, switching device preview (Desktop/Tablet/Mobile) changes the
	// applied CSS (media queries), which changes the grid columns. If we keep using
	// only the desktop `columns` attribute here, images will be sized too small in
	// tablet/mobile preview.
	const galleryCS = window.getComputedStyle( gallery );
	const renderedTemplate = galleryCS.gridTemplateColumns;
	const renderedColumnCount = countGridTracks( renderedTemplate );

	// Fallback to the provided desktop columns if parsing fails.
	const columnCount = renderedColumnCount || columns || 1;

	// Cell size = full grid cell, figure size = 70% of that
	const cellSize = galleryWidth / columnCount;
	const figureMaxSize = cellSize * 0.7;

	// Optionally expose the cell size as a CSS variable for grid-auto-rows, etc.
	gallery.style.setProperty( '--pb-grid-cell-size', `${ cellSize }px` );

	// Target each image block inside the grid
	const blocks = gallery.querySelectorAll(
		'.wp-block-folioblocks-pb-image-block'
	);

	blocks.forEach( ( block ) => {
		// Skip items that are hidden by filtering
		if ( block.classList.contains( 'is-hidden' ) ) {
			return;
		}

		const figure = block.querySelector( 'figure' );
		const img = figure?.querySelector( 'img' );
		if ( ! figure || ! img ) {
			return;
		}

		// Reset existing sizing
		figure.style.width = '';
		figure.style.height = '';
		img.style.width = '';
		img.style.height = '';

		const { naturalWidth, naturalHeight } = img;

		// If we don't yet know the image's intrinsic size, bail for this one.
		if ( ! naturalWidth || ! naturalHeight ) {
			return;
		}

		// Compute a uniform scale so the image fits within figureMaxSize on both sides
		const maxSize = figureMaxSize;
		const scaleX = maxSize / naturalWidth;
		const scaleY = maxSize / naturalHeight;
		const scale = Math.min( scaleX, scaleY );

		// Fallback guard in case of invalid dimensions
		if ( ! isFinite( scale ) || scale <= 0 ) {
			return;
		}

		const targetWidth = naturalWidth * scale;
		const targetHeight = naturalHeight * scale;

		// Always set explicit width and height on the figure to avoid `auto`
		figure.style.width = `${ targetWidth }px`;
		figure.style.height = `${ targetHeight }px`;

		// Ensure the image fills the figure box; these are also explicit values
		img.style.width = '100%';
		img.style.height = '100%';
	} );
};

// Utility: Wait for all images in gallery to load before applying layout (robust version)
const applyGridLayoutWhenImagesLoaded = (
	galleryRef,
	wrapperRef,
	columnSettings
) => {
	const gallery = galleryRef?.current;
	if ( ! gallery ) {
		return;
	}

	const allImages = gallery.querySelectorAll( 'img' );
	if ( ! allImages.length ) {
		return;
	}

	let loadedCount = 0;

	const maybeApplyLayout = () => {
		loadedCount++;
		if ( loadedCount < allImages.length ) {
			return;
		}
		// Delay to improve reliability on first load
		setTimeout( () => {
			requestAnimationFrame( () =>
				applyGridLayout( galleryRef, wrapperRef, columnSettings )
			);
		}, 100 );
	};

	allImages.forEach( ( img ) => {
		if ( img.complete && img.naturalWidth && img.naturalHeight ) {
			maybeApplyLayout();
		} else {
			img.addEventListener( 'load', maybeApplyLayout, { once: true } );
			img.addEventListener( 'error', maybeApplyLayout, { once: true } );
		}
	} );
};

/**
 * Grid Gallery Block Edit Component
 * Organized for clarity and maintainability.
 * @param root0
 * @param root0.attributes
 * @param root0.setAttributes
 * @param root0.clientId
 */
export default function Edit( { attributes, setAttributes, clientId } ) {
	// ---------------------------------------------
	// Attribute Destructuring
	// ---------------------------------------------
	const {
		columns,
		tabletColumns,
		mobileColumns,
		lightbox,
		lightboxCaption,
		preview,
	} = attributes;

	// ---------------------------------------------
	// State & Effects
	// ---------------------------------------------

	// Block Preview Image
	if ( preview ) {
		return (
			<div className="pb-block-preview">
				<IconGridGallery />
			</div>
		);
	}

	const wrapperRef = useRef( null );
	const galleryRef = useRef( null );
	const { isInsideProofingGallery } = useProofingGalleryContext( clientId );
    useGlobalBlockDefaults(clientId, blockMetadata.name, attributes, setAttributes, blockMetadata.attributes, isInsideProofingGallery);
	const { replaceInnerBlocks, updateBlockAttributes } =
		useDispatch( 'core/block-editor' );
	const [ isLoading, setIsLoading ] = useState( false );

	// Runtime override: if WooCommerce is not active, force Woo features off without mutating saved attributes
	const hasWooCommerce = window.folioBlocksData?.hasWooCommerce ?? false;
	const effectiveEnableWoo = hasWooCommerce
		? attributes.enableWooCommerce || false
		: false;
	useEffect( () => {
		const wooActive = window.folioBlocksData?.hasWooCommerce ?? false;
		if ( wooActive !== attributes.hasWooCommerce ) {
			setAttributes( { hasWooCommerce: wooActive } );
		}
	}, [ window.folioBlocksData?.hasWooCommerce ] );

	// Get the currently selected block
	const selectedBlock = useSelect( ( select ) => {
		const { getSelectedBlock } = select( blockEditorStore );
		return getSelectedBlock();
	}, [] );

	// Determine if this block or one of its children is selected
	const isBlockOrChildSelected = useSelect(
		( select ) => {
			const selectedId =
				select( blockEditorStore ).getSelectedBlockClientId();
			if ( ! selectedId ) {
				return false;
			}

			const selectedBlock =
				select( blockEditorStore ).getBlock( selectedId );
			if ( ! selectedBlock ) {
				return false;
			}

			// Check if this block is selected
			if ( selectedBlock.clientId === clientId ) {
				return true;
			}

			// Check if selected block is a pb-image-block inside this gallery
			if (
				selectedBlock.name === 'folioblocks/pb-image-block' &&
				select( blockEditorStore ).getBlockRootClientId(
					selectedId
				) === clientId
			) {
				return true;
			}

			return false;
		},
		[ clientId ]
	);

	// Get inner blocks (images)
	const innerBlocks = useSelect(
		( select ) => select( 'core/block-editor' ).getBlocks( clientId ),
		[ clientId ]
	);
	const availableImageSizes = useSelect(
		( select ) =>
			select( 'core/block-editor' ).getSettings()?.imageSizes || [],
		[]
	);
	const imageSizeOptions = getImageSizeOptions( availableImageSizes, __ );

	// Inserts filtering logic
	applyFilters( 'folioBlocks.gridGallery.filterLogic', null, {
		innerBlocks,
		clientId,
		attributes,
		setAttributes,
		selectedBlock,
	} );

	// Keep attributes.images up to date with innerBlocks
	useEffect( () => {
		const updatedImages = getSyncedGalleryImages( innerBlocks );
		if ( ! areGalleryImagesEqual( attributes.images, updatedImages ) ) {
			setAttributes( { images: updatedImages } );
		}
		applyGridLayoutWhenImagesLoaded( galleryRef, wrapperRef, {
			columns,
		} );
	}, [ attributes.images, columns, innerBlocks, setAttributes ] );

	// Recalculate layout when border/columns/innerBlocks change
	useEffect( () => {
		const applyLayout = () => {
			setTimeout( () => {
				applyGridLayoutWhenImagesLoaded( galleryRef, wrapperRef, {
					columns,
				} );
			}, 50 );
		};
		applyLayout();
		window.addEventListener( 'resize', applyLayout );
		const observer = new ResizeObserver( applyLayout );
		if ( galleryRef.current?.parentElement ) {
			observer.observe( galleryRef.current.parentElement );
		}
		return () => {
			window.removeEventListener( 'resize', applyLayout );
			observer.disconnect();
		};
	}, [
		innerBlocks,
		attributes.borderWidth,
		attributes.borderRadius,
		attributes.columns,
		attributes.tabletColumns,
		attributes.mobileColumns,
	] );

	// Adds randomize logic on pro version
	applyFilters( 'folioBlocks.gridGallery.editorEnhancements', null, {
		clientId,
		innerBlocks,
		attributes,
		isBlockOrChildSelected,
	} );

	// Watch for DOM mutations to re-apply layout
	useEffect( () => {
		if ( ! galleryRef.current ) {
			return;
		}
		const observer = new MutationObserver( () => {
			setTimeout( () => {
				applyGridLayoutWhenImagesLoaded( galleryRef, wrapperRef, {
					columns,
				} );
			}, 100 );
		} );
		observer.observe( galleryRef.current, {
			childList: true,
			subtree: false,
		} );
		return () => observer.disconnect();
	}, [] );

	// ---------------------------------------------
	// Context
	// ---------------------------------------------

	const blockProps = useBlockProps( {
		context: {
			'folioBlocks/activeFilter': fbksNormalizeActiveFilterValue(
				attributes.activeFilter
			),
			'folioBlocks/filterCategories': attributes.filterCategories || [],
			'folioBlocks/enableWooCommerce': effectiveEnableWoo,
			'folioBlocks/hasWooCommerce': hasWooCommerce,
		},
		style: {
			'--pb--filter-text-color': attributes.filterTextColor || '#000',
			'--pb--filter-bg-color': attributes.filterBgColor || 'transparent',
			'--pb--filter-active-text':
				attributes.activeFilterTextColor || '#fff',
			'--pb--filter-active-bg': attributes.activeFilterBgColor || '#000',
		},
	} );
	const className = `${ blockProps.className }`;

	// ---------------------------------------------
	// Derived / Effective Values
	// ---------------------------------------------
	const { ref: innerRef, ...restInnerBlocksProps } = useInnerBlocksProps(
		{
			className: 'pb-grid-gallery',
			style: {
				'--grid-cols-desktop': attributes.columns,
				'--grid-cols-tablet': attributes.tabletColumns,
				'--grid-cols-mobile': attributes.mobileColumns,
			},
		},
		{
			allowedBlocks: ALLOWED_BLOCKS,
			orientation: 'horizontal',
			templateLock: false,
			renderAppender: false,
		}
	);
	// Merge refs for gallery DOM node
	const mergedRef = useCallback(
		( node ) => {
			galleryRef.current = node;
			if ( typeof innerRef === 'function' ) {
				innerRef( node );
			} else if ( innerRef && typeof innerRef === 'object' ) {
				innerRef.current = node;
			}
		},
		[ innerRef ]
	);

	// ---------------------------------------------
	// Controls & Handlers
	// ---------------------------------------------
	const imageClickAction = getImageClickAction( {
		lightbox,
		enableDownload: attributes.enableDownload,
		enableWooCommerce: effectiveEnableWoo,
		imageClickAction: attributes.imageClickAction,
	} );
	const imageClickActionOptions = applyFilters(
		'folioBlocks.gridGallery.imageClickActionOptions',
		[
			{ label: __( 'None', 'folioblocks' ), value: 'none' },
			{
				label: __( 'Open in Lightbox', 'folioblocks' ),
				value: 'lightbox',
			},
		],
		{ attributes, hasWooCommerce }
	);
	const activeImageClickAction = imageClickActionOptions.some(
		( option ) => option.value === imageClickAction
	)
		? imageClickAction
		: 'none';

	const onSelectImages = async ( media ) => {
		if ( ! media || media.length === 0 ) {
			return;
		}

		setIsLoading( true ); // <-- start spinner

		const currentBlocks = wp.data
			.select( 'core/block-editor' )
			.getBlocks( clientId );
		const existingImageIds = new Set(
			currentBlocks.map( ( block ) => Number( block.attributes.id ) )
		);
		const newMedia = media.filter(
			( image ) => ! existingImageIds.has( Number( image.id ) )
		);

		if ( newMedia.length === 0 ) {
			setIsLoading( false );
			return;
		}

		// Fetch titles in a single batch for performance
		const imageIds = newMedia.map( ( image ) => image.id );
		const titleMap = {};
		const mediaMap = {};
		try {
			const responses = [];
			for ( let offset = 0; offset < imageIds.length; offset += 100 ) {
				const batch = imageIds.slice( offset, offset + 100 );
				responses.push(
					...( await wp.apiFetch( {
						path: `/wp/v2/media?include=${ batch.join( ',' ) }&per_page=100`,
					} ) )
				);
			}

			responses.forEach( ( item ) => {
				mediaMap[ item.id ] = item;
				titleMap[ item.id ] = decodeEntities(
					item.title?.rendered || ''
				);
			} );
		} catch ( error ) {
			console.error( 'Failed to fetch image titles:', error );
		}

		// Create new blocks
		const newBlocks = newMedia.map( ( image ) => {
			const fullSize = image.sizes?.full || {};
			const width = fullSize.width || image.width || 0;
			const height = fullSize.height || image.height || 0;

			return wp.blocks.createBlock( 'folioblocks/pb-image-block', {
				id: image.id,
				src: image.url,
				alt: image.alt || '',
				title: titleMap[ image.id ] || image.title || '',
				width,
				height,
				sizes: image.sizes || {},
				caption: image.caption || '',
				...( getExifAttributesFromMedia(
					mediaMap[ image.id ] || image
				) || {} ),
			} );
		} );

		// Replace inner blocks
		const latestBlocks = wp.data
			.select( 'core/block-editor' )
			.getBlocks( clientId );
		const latestIds = new Set(
			latestBlocks.map( ( block ) => Number( block.attributes.id ) )
		);
		replaceInnerBlocks( clientId, [
			...latestBlocks,
			...newBlocks.filter(
				( block ) => ! latestIds.has( Number( block.attributes.id ) )
			),
		] );

		// Trigger layout recalculation
		setTimeout( () => {
			updateBlockAttributes( clientId, { _forceRefresh: Date.now() } );
			applyGridLayoutWhenImagesLoaded( galleryRef, wrapperRef, {
				columns,
			} );
			setIsLoading( false ); // <-- stop spinner
		}, 300 );
	};

	// ---------------------------------------------
	// Render
	// ---------------------------------------------
	return (
		<>
			{ /* Block Toolbar Controls */ }
			<BlockControls>
				<ToolbarGroup>
					<ToolbarButton
						icon={ plus }
						label={ __( 'Add Images', 'folioblocks' ) }
						onClick={ () => openGalleryImages(
							onSelectImages,
							innerBlocks.map( ( block ) => block.attributes.id ),
							__( 'Select Images', 'folioblocks' ),
							__( 'Add to Gallery', 'folioblocks' )
						) }
					>
						{ __( 'Add Images', 'folioblocks' ) }
					</ToolbarButton>
				</ToolbarGroup>
			</BlockControls>

			{ /* Inspector Controls */ }
			<ResponsiveLayoutInspector clientId={ clientId }>
				<ResponsiveRangeInspector
					clientId={ clientId }
					label={ __( 'Columns', 'folioblocks' ) }
					help={ __( 'Set the number of columns for this screen size.', 'folioblocks' ) }
					desktopKey="columns"
					tabletKey="tabletColumns"
					mobileKey="mobileColumns"
					min={ 1 }
					max={ columns || 8 }
					attributes={ attributes }
					setAttributes={ setAttributes }
				/>
			</ResponsiveLayoutInspector>
			<InspectorControls>
				{ /* Gallery Settings Panel */ }
				<PanelBody
					title={ __( 'Grid Gallery Settings', 'folioblocks' ) }
					initialOpen={ true }
				>
					<SelectControl
						label={ __( 'Resolution', 'folioblocks' ) }
						value={ attributes.resolution || 'large' }
						options={ imageSizeOptions }
						onChange={ ( newResolution ) => {
							setAttributes( { resolution: newResolution } );
							innerBlocks.forEach( ( block ) => {
								const newSrc =
									block.attributes.sizes?.[ newResolution ]
										?.url || block.attributes.src;
								updateBlockAttributes( block.clientId, {
									src: newSrc,
									imageSize: newResolution,
								} );
							} );
						} }
						__nextHasNoMarginBottom
						__next40pxDefaultSize
						help={ __(
							'Select the size of the source image.',
							'folioblocks'
						) }
					/>
					<ResponsiveRangeControl
						label={ __( 'Columns', 'folioblocks' ) }
						columns={ columns }
						tabletColumns={ tabletColumns }
						mobileColumns={ mobileColumns }
						onChange={ ( newValues ) => setAttributes( newValues ) }
					/>
					{ ! isInsideProofingGallery &&
						applyFilters(
							'folioBlocks.gridGallery.randomizeToggle',
							imageProFeatureNotice( 'randomize' ),
							{ attributes, setAttributes }
						) }
				</PanelBody>
				{ ! isInsideProofingGallery && (
					<>
						<PanelBody
							title={ __(
								'Gallery Click Settings',
								'folioblocks'
							) }
							initialOpen={ true }
						>
							<SelectControl
								label={ __(
									'Image Click Behavior',
									'folioblocks'
								) }
								value={ activeImageClickAction }
								options={ imageClickActionOptions }
								onChange={ ( value ) =>
									setAttributes(
										getImageClickAttributes( value )
									)
								}
								__nextHasNoMarginBottom
								__next40pxDefaultSize
								help={ __(
									'Choose what happens when visitors click gallery images.',
									'folioblocks'
								) }
							/>
							{ applyFilters(
								'folioBlocks.gridGallery.imageClickActionNotice',
								imageProFeatureNotice( 'clickActions' ),
								{
									attributes,
									setAttributes,
									hasWooCommerce,
									effectiveEnableWoo,
								}
							) }
							{ activeImageClickAction === 'lightbox' &&
								applyFilters(
									'folioBlocks.gridGallery.lightboxControls',
									null,
									{ attributes, setAttributes }
								) }
							{ activeImageClickAction === 'download' &&
								applyFilters(
									'folioBlocks.gridGallery.downloadControls',
									null,
									{ attributes, setAttributes }
								) }
							{ ( activeImageClickAction === 'custom_url' ||
								activeImageClickAction === 'page_post' ) &&
								applyFilters(
									'folioBlocks.gridGallery.linkTargetControls',
									null,
									{
										attributes,
										setAttributes,
										imageClickAction:
											activeImageClickAction,
									}
								) }
							{ activeImageClickAction === 'woocommerce' &&
								applyFilters(
									'folioBlocks.gridGallery.wooCommerceControls',
									null,
									{ attributes, setAttributes }
								) }
						</PanelBody>
						<PanelBody
							title={ __(
								'Gallery Hover Settings',
								'folioblocks'
							) }
							initialOpen={ true }
						>
							{ applyFilters(
								'folioBlocks.gridGallery.onHoverTitleToggle',
								imageProFeatureNotice( 'hoverSettings' ),
								{ attributes, setAttributes }
							) }
						</PanelBody>
					</>
				) }
				{ ! isInsideProofingGallery && (
					<PanelBody
						title={ __(
							'Gallery Filtering Settings',
							'folioblocks'
						) }
						initialOpen={ true }
					>
						{ applyFilters(
							'folioBlocks.gridGallery.enableFilterToggle',
							imageProFeatureNotice( 'filtering' ),
							{ attributes, setAttributes, clientId }
						) }
					</PanelBody>
				) }
				{ ! isInsideProofingGallery && (
					<PanelBody
						title={ __( 'Watermark Overlay', 'folioblocks' ) }
						initialOpen={ false }
					>
						{ applyFilters(
							'folioBlocks.gridGallery.watermarkControls',
							imageProFeatureNotice( 'watermarkOverlay' ),
							{ attributes, setAttributes }
						) }
					</PanelBody>
				) }
				</InspectorControls>
			<InspectorControls group="advanced">
				{ applyFilters(
					'folioBlocks.gridGallery.disableRightClickToggle',
					imageProFeatureNotice( 'protectionPerformance' ),
					{ attributes, setAttributes }
				) }
				{ applyFilters(
					'folioBlocks.gridGallery.lazyLoadToggle',
					null,
					{ attributes, setAttributes }
				) }
			</InspectorControls>
			<InspectorControls group="styles">
				<PanelBody
					title={ __( 'Gallery Image Styles', 'folioblocks' ) }
					initialOpen={ true }
				>
					{ applyFilters(
						'folioBlocks.gridGallery.imageStyles',
						imageProFeatureNotice( 'imageStyles' ),
						{ attributes, setAttributes }
					) }
				</PanelBody>
				{ applyFilters(
					'folioBlocks.gridGallery.iconStyleControls',
					null,
					{
						attributes,
						setAttributes,
					}
				) }
				{ applyFilters(
					'folioBlocks.gridGallery.hoverOverlayStyleControls',
					null,
					{
						attributes,
						setAttributes,
					}
				) }
				{ applyFilters(
					'folioBlocks.gridGallery.filterStyleSettings',
					<PanelBody
						title={ __(
							'Gallery Filtering Styles',
							'folioblocks'
						) }
						initialOpen={ true }
					>
						{ imageProFeatureNotice( 'filterStyles' ) }
					</PanelBody>,
					{ attributes, setAttributes }
				) }
			</InspectorControls>

			{ /* Main Block Render */ }
			<div ref={ wrapperRef } { ...{ ...blockProps, className } }>
				{ isLoading && (
					<div className="pb-spinner-wrapper">
						<IconPBSpinner />
					</div>
				) }
				{ ! isLoading && innerBlocks.length === 0 ? (
					<FolioMediaPlaceholder
						icon={ <IconGridGallery /> }
						labels={ {
							title: __( 'Grid Gallery', 'folioblocks' ),
							instructions: __(
								'Upload or select images to create a Grid Gallery.',
								'folioblocks'
							),
						} }
						onSelect={ onSelectImages }
						allowedTypes={ [ 'image' ] }
						multiple
					/>
				) : (
					<>
						{ applyFilters(
							'folioBlocks.gridGallery.renderFilterBar',
							null,
							{
								attributes,
								setAttributes,
							}
						) }
						<div ref={ mergedRef } { ...restInnerBlocksProps } />
					</>
				) }
			</div>
		</>
	);
}
