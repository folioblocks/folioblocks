/** Modular rows and stacks follow the mounted gallery's lifetime. */
import { getElement, store } from '@wordpress/interactivity';
import { mountGalleryLayout } from '../fbks-helpers/galleryLifecycle';

function getImageAspectRatio( img ) {
	if ( ! img ) {
		return 0;
	}

	// With sizes="auto", Safari can density-correct and round natural sizes
	// from the rendered width. Feeding those values back into layout can make
	// an observed image resize repeatedly. Attachment dimensions stay stable.
	const attributeWidth = parseFloat( img.getAttribute( 'width' ) );
	const attributeHeight = parseFloat( img.getAttribute( 'height' ) );
	if (
		attributeWidth > 0 &&
		attributeHeight > 0 &&
		Number.isFinite( attributeWidth ) &&
		Number.isFinite( attributeHeight )
	) {
		return attributeWidth / attributeHeight;
	}

	const width = img.naturalWidth || img.width || 0;
	const height = img.naturalHeight || img.height || 0;

	return width > 0 && height > 0 ? width / height : 1;
}

function getRowAspectRatio( row ) {
	const imageWrappers = row
		? Array.from( row.children ).filter( ( child ) =>
				child.classList.contains(
					'wp-block-folioblocks-pb-image-block'
				)
		  )
		: [];

	return imageWrappers.reduce( ( total, wrapper ) => {
		const ratio = getImageAspectRatio(
			wrapper.querySelector( 'img.pb-image-block-img' )
		);
		return total + ratio;
	}, 0 );
}

function getRowImageCount( row ) {
	return row
		? Array.from( row.children ).filter( ( child ) =>
				child.classList.contains(
					'wp-block-folioblocks-pb-image-block'
				)
		  ).length
		: 0;
}

function getStackItems( stack ) {
	return Array.from( stack.children )
		.map( ( child ) => {
			if (
				child.classList.contains(
					'wp-block-folioblocks-pb-image-block'
				)
			) {
				const ratio = getImageAspectRatio(
					child.querySelector( 'img.pb-image-block-img' )
				);
				return ratio ? { wrapper: child, type: 'image', ratio } : null;
			}

			if ( child.classList.contains( 'pb-image-row' ) ) {
				const ratio = getRowAspectRatio( child );
				return ratio
					? {
							wrapper: child,
							type: 'row',
							ratio,
							imageCount: getRowImageCount( child ),
					  }
					: null;
			}

			return null;
		} )
		.filter( Boolean );
}

function getStackAspectRatio( stack ) {
	const stackItems = getStackItems( stack );
	const totalInverseRatio = stackItems.reduce(
		( total, item ) => total + 1 / item.ratio,
		0
	);

	return totalInverseRatio > 0 ? 1 / totalInverseRatio : 0;
}

function getStackNestedRowGapAdjustment( stackItems, gap ) {
	return stackItems.reduce( ( total, item ) => {
		if ( item.type !== 'row' ) {
			return total;
		}

		const rowGaps = Math.max( 0, item.imageCount - 1 ) * gap;
		return total + rowGaps / item.ratio;
	}, 0 );
}

function applyImageWrapperLayout( wrapper, width, height, marginRight ) {
	const figure = wrapper.querySelector( '.pb-image-block' );
	wrapper.style.width = `${ width }px`;
	wrapper.style.height = `${ height }px`;
	wrapper.style.marginRight = marginRight;

	if ( figure ) {
		figure.style.width = '100%';
		figure.style.height = '100%';
		figure.style.marginRight = '0';
		figure.style.marginBottom = '0';
	}
}

function applyNestedRowLayout( row, width, height, gap ) {
	row.style.width = `${ width }px`;
	row.style.height = `${ height }px`;

	const imageWrappers = Array.from( row.children ).filter( ( child ) =>
		child.classList.contains( 'wp-block-folioblocks-pb-image-block' )
	);
	const ratios = imageWrappers.map( ( wrapper ) =>
		getImageAspectRatio( wrapper.querySelector( 'img.pb-image-block-img' ) )
	);
	const totalRatio = ratios.reduce( ( total, ratio ) => total + ratio, 0 );

	if ( ! totalRatio || ratios.some( ( ratio ) => ! ratio ) ) {
		return;
	}

	const widths = ratios.map( ( ratio ) => ratio * height );

	imageWrappers.forEach( ( wrapper, imageIndex ) => {
		applyImageWrapperLayout(
			wrapper,
			widths[ imageIndex ],
			height,
			imageIndex === imageWrappers.length - 1 ? '0' : `${ gap }px`
		);
	} );
}

function applyStackLayout( stack, width, height, marginRight, gap ) {
	stack.style.width = `${ width }px`;
	stack.style.height = `${ height }px`;
	stack.style.marginRight = marginRight;
	stack.style.marginBottom = '0';

	const stackItems = getStackItems( stack );
	if ( ! stackItems.length ) {
		return;
	}

	stackItems.forEach( ( item, index ) => {
		const itemHeight =
			item.type === 'row'
				? Math.max(
						1,
						( width - Math.max( 0, item.imageCount - 1 ) * gap ) /
							item.ratio
				  )
				: width / item.ratio;
		item.wrapper.style.marginBottom =
			index === stackItems.length - 1 ? '0' : `${ gap }px`;

		if ( item.type === 'image' ) {
			applyImageWrapperLayout( item.wrapper, width, itemHeight, '0' );
			return;
		}

		applyNestedRowLayout( item.wrapper, width, itemHeight, gap );
	} );
}

// Function to recalculate layout
function recalculateLayout( container ) {
	if ( ! container ) {
		return false;
	}

	// Skip layout on mobile if collapse-on-mobile is active
	const gallery = container.closest( '.pb-modular-gallery' );
	if (
		gallery?.classList.contains( 'collapse-on-mobile' ) &&
		window.innerWidth < 768
	) {
		// Nested stacks and rows also carry dimensions from the desktop layout.
		const nodes = [
			container,
			...container.querySelectorAll(
				'.pb-image-row, .pb-image-stack, .wp-block-folioblocks-pb-image-block, figure.pb-image-block'
			),
		];
		nodes.forEach( ( node ) => {
			node.style.width = '';
			node.style.height = '';
			node.style.marginRight = '';
			node.style.marginBottom = '';
		} );
		return true;
	}
	const children = Array.from( container.children );
	const containerWidth = container.clientWidth;
	const modularGallery = container.closest( '.pb-modular-gallery' );
	const wrapper = container.closest(
		'.wp-block-folioblocks-modular-gallery-block'
	);
	const styles = window.getComputedStyle( wrapper || modularGallery );
	let gapProperty = '--pb-gallery-gap-desktop';
	if ( containerWidth <= 600 ) {
		gapProperty = '--pb-gallery-gap-mobile';
	} else if ( containerWidth <= 1024 ) {
		gapProperty = '--pb-gallery-gap-tablet';
	}
	const responsiveGap = parseFloat( styles.getPropertyValue( gapProperty ) );
	let gap = Number.isFinite( responsiveGap ) ? responsiveGap : 10;
	if ( modularGallery?.classList.contains( 'no-gap' ) ) {
		gap = 0;
	}

	if ( ! children.length || ! containerWidth ) {
		return false;
	}

	const layoutItems = children.map( ( child ) => {
		if (
			child.classList.contains( 'wp-block-folioblocks-pb-image-block' )
		) {
			const img = child.querySelector( 'img.pb-image-block-img' );
			if ( img ) {
				const aspectRatio = getImageAspectRatio( img );
				if ( aspectRatio ) {
					return {
						aspectRatio,
						isStack: false,
						stackImageCount: 0,
					};
				}
			}
		} else if ( child.classList.contains( 'pb-image-stack' ) ) {
			const aspectRatio = getStackAspectRatio( child );
			if ( aspectRatio ) {
				const stackItems = getStackItems( child );
				return {
					aspectRatio,
					isStack: true,
					stackImageCount: stackItems.length,
					nestedRowGapAdjustment: getStackNestedRowGapAdjustment(
						stackItems,
						gap
					),
				};
			}
		}
		return null;
	} );
	const totalAspectRatio = layoutItems.reduce(
		( sum, item ) => sum + ( item?.aspectRatio || 0 ),
		0
	);

	if (
		layoutItems.some( ( item ) => ! item ) ||
		! totalAspectRatio ||
		! Number.isFinite( totalAspectRatio )
	) {
		return false;
	}

	const stackGapWidthAdjustment = layoutItems.reduce( ( sum, item ) => {
		if ( ! item.isStack ) {
			return sum;
		}
		const stackGaps = Math.max( 0, item.stackImageCount - 1 );
		return sum + stackGaps * gap * item.aspectRatio;
	}, 0 );
	const nestedRowGapWidthAdjustment = layoutItems.reduce( ( sum, item ) => {
		if ( ! item.isStack ) {
			return sum;
		}

		return sum + item.nestedRowGapAdjustment * item.aspectRatio;
	}, 0 );
	const targetHeight =
		( containerWidth -
			gap * ( children.length - 1 ) +
			stackGapWidthAdjustment -
			nestedRowGapWidthAdjustment ) /
		totalAspectRatio;

	if ( targetHeight <= 0 || ! Number.isFinite( targetHeight ) ) {
		return false;
	}

	children.forEach( ( child ) => {
		if (
			child.classList.contains( 'wp-block-folioblocks-pb-image-block' )
		) {
			const img = child.querySelector( 'figure img.pb-image-block-img' );
			if ( img ) {
				const aspectRatio = getImageAspectRatio( img );
				if ( ! aspectRatio ) {
					return;
				}
				const width = targetHeight * aspectRatio;
				const figure = child.querySelector( '.pb-image-block' );
				child.style.width = `${ width }px`;
				child.style.height = `${ targetHeight }px`;
				child.style.marginRight = `${ gap }px`;
				child.style.marginBottom = `${ gap }px`;
				if ( figure ) {
					figure.style.width = '100%';
					figure.style.height = '100%';
					figure.style.marginRight = '0';
					figure.style.marginBottom = '0';
				}
			}
		} else if ( child.classList.contains( 'pb-image-stack' ) ) {
			const aspectRatio = getStackAspectRatio( child );
			if ( ! aspectRatio ) {
				return;
			}
			const stackGaps =
				Math.max( 0, getStackItems( child ).length - 1 ) * gap;
			const stackItems = getStackItems( child );
			const nestedRowGapAdjustment = getStackNestedRowGapAdjustment(
				stackItems,
				gap
			);
			const width =
				Math.max(
					1,
					targetHeight - stackGaps + nestedRowGapAdjustment
				) * aspectRatio;
			applyStackLayout( child, width, targetHeight, `${ gap }px`, gap );
		}
	} );

	// Remove right margin from last child
	if ( children.length > 0 ) {
		const lastChild = children[ children.length - 1 ];
		if (
			lastChild.classList.contains(
				'wp-block-folioblocks-pb-image-block'
			)
		) {
			const figure = lastChild.querySelector( '.pb-image-block' );
			if ( figure ) {
				lastChild.style.marginRight = '0';
			}
		} else {
			lastChild.style.marginRight = '0';
		}
	}

	return true;
}

store( 'folioblocks/modular', {
	callbacks: {
		initialize() {
			const { ref: root } = getElement();
			const gallery = root.querySelector( '.pb-modular-gallery' );
			if ( ! gallery ) {
				root.classList.remove( 'is-loading' );
				return;
			}
			const rows = Array.from(
				gallery.querySelectorAll( '.pb-image-row' )
			).filter( ( row ) => ! row.closest( '.pb-image-stack' ) );
			const lifecycle = mountGalleryLayout(
				root,
				gallery,
				() => rows.forEach( ( row ) => recalculateLayout( row ) ),
				'pb:modular:reflow',
				( index ) => Math.min( index * 25, 300 )
			);
			return () => lifecycle.dispose();
		},
	},
} );
