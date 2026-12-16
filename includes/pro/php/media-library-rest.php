<?php
/** Protected media organization endpoints and native attachment pagination. */
if ( ! defined( 'ABSPATH' ) ) { exit; }
require_once __DIR__ . '/media-library-workspace.php';

add_action( 'rest_api_init', function () {
	register_rest_route( 'folioblocks/v1', '/media-library/workspace', array(
		'methods' => WP_REST_Server::CREATABLE,
		'permission_callback' => 'fbks_media_library_permission_check',
		'callback' => 'fbks_media_library_save_workspace',
		'args' => array( 'preferences' => array_merge( fbks_media_library_workspace_schema(), array( 'required' => true ) ) ),
	) );
	register_rest_route( 'folioblocks/v1', '/media-library/items', array(
		'methods' => WP_REST_Server::READABLE,
		'permission_callback' => 'fbks_media_library_permission_check',
		'callback' => 'fbks_media_library_preview_items',
		'args' => array(
			'representation' => array( 'type' => 'string', 'enum' => array( 'dashboard', 'picker' ) ),
			'page' => array( 'type' => 'integer', 'default' => 1, 'minimum' => 1 ),
			'per_page' => array( 'type' => 'integer', 'default' => 50, 'minimum' => 1, 'maximum' => 100 ),
			'search' => array( 'type' => 'string', 'default' => '', 'sanitize_callback' => 'sanitize_text_field' ),
			'formats' => array( 'type' => 'array', 'default' => array(), 'maxItems' => 50, 'uniqueItems' => true, 'items' => array( 'type' => 'string', 'pattern' => '^[a-z0-9][a-z0-9!#$&^_.+-]{0,126}/[a-z0-9][a-z0-9!#$&^_.+-]{0,126}$' ) ),
			'ratings' => array( 'type' => 'array', 'default' => array(), 'maxItems' => 5, 'uniqueItems' => true, 'items' => array( 'type' => 'integer', 'minimum' => 1, 'maximum' => 5 ) ),
			'color_classes' => array( 'type' => 'array', 'default' => array(), 'maxItems' => 8, 'uniqueItems' => true, 'items' => array( 'type' => 'integer', 'minimum' => 1, 'maximum' => 8 ) ),
			'file_type' => array( 'type' => 'string', 'enum' => array( 'all', 'image', 'video', 'audio', 'document' ), 'default' => 'all' ),
			'orderby' => array( 'type' => 'string', 'enum' => array( 'date', 'title' ), 'default' => 'date' ),
			'order' => array( 'type' => 'string', 'enum' => array( 'asc', 'desc' ), 'default' => 'desc' ),
			'category' => array( 'type' => 'integer', 'default' => 0, 'minimum' => 0 ),
			'tag' => array( 'type' => 'integer', 'default' => 0, 'minimum' => 0 ),
		),
	) );
	register_rest_route( 'folioblocks/v1', '/media-library/items/(?P<id>[\d]+)', array(
		'methods' => WP_REST_Server::DELETABLE,
		'permission_callback' => 'fbks_media_library_delete_item_permission',
		'callback' => 'fbks_media_library_delete_item',
		'args' => array( 'force' => array( 'type' => 'boolean', 'default' => false ) ),
	) );
	register_rest_route( 'folioblocks/v1', '/media-library/gallery-filters', array(
		'methods' => WP_REST_Server::CREATABLE,
		'permission_callback' => static function () {
			return get_option( 'fbks_gallery_filter_import', true ) ? fbks_media_library_permission_check() : false;
		},
		'callback' => 'fbks_media_library_gallery_filters',
		'args' => array(
			'kind' => array( 'type' => 'string', 'enum' => array( 'category', 'tag' ), 'required' => true ),
			'ids' => array( 'type' => 'array', 'required' => true, 'minItems' => 1, 'maxItems' => 100, 'uniqueItems' => true, 'items' => array( 'type' => 'integer', 'minimum' => 1 ) ),
		),
	) );
	register_rest_route( 'folioblocks/v1', '/media-library/organization', array(
		'methods' => WP_REST_Server::READABLE, 'permission_callback' => 'fbks_media_library_permission_check', 'callback' => 'fbks_media_library_organization',
	) );
	$term_args = array(
		'kind' => array( 'type' => 'string', 'enum' => array( 'category', 'tag' ), 'required' => true ),
		'name' => array( 'type' => 'string', 'required' => true, 'minLength' => 1, 'maxLength' => 200 ),
		'parent' => array( 'type' => 'integer', 'default' => 0, 'minimum' => 0 ),
		'color' => array( 'type' => 'string', 'default' => '', 'pattern' => '^(#[a-fA-F0-9]{3}([a-fA-F0-9]{3})?)?$' ),
	);
	register_rest_route( 'folioblocks/v1', '/media-library/terms', array(
		'methods' => WP_REST_Server::CREATABLE, 'permission_callback' => 'fbks_media_library_manage_permission', 'callback' => 'fbks_media_library_save_term', 'args' => $term_args,
	) );
	register_rest_route( 'folioblocks/v1', '/media-library/terms/(?P<id>[\d]+)', array(
		array( 'methods' => 'PATCH', 'permission_callback' => 'fbks_media_library_manage_permission', 'callback' => 'fbks_media_library_save_term', 'args' => $term_args ),
		array( 'methods' => WP_REST_Server::DELETABLE, 'permission_callback' => 'fbks_media_library_manage_permission', 'callback' => 'fbks_media_library_delete_term', 'args' => array( 'kind' => $term_args['kind'] ) ),
	) );
	register_rest_route( 'folioblocks/v1', '/media-library/assignments', array(
		'methods' => WP_REST_Server::CREATABLE, 'permission_callback' => 'fbks_media_library_permission_check', 'callback' => 'fbks_media_library_assign',
		'args' => array(
			'kind' => $term_args['kind'],
			'operation' => array( 'type' => 'string', 'enum' => array( 'add', 'remove' ), 'required' => true ),
			'ids' => array( 'type' => 'array', 'minItems' => 1, 'maxItems' => 100, 'required' => true, 'items' => array( 'type' => 'integer', 'minimum' => 1 ) ),
			'term_ids' => array( 'type' => 'array', 'minItems' => 1, 'maxItems' => 20, 'required' => true, 'items' => array( 'type' => 'integer', 'minimum' => 1 ) ),
		),
	) );
} );

/**
 * Scan only the stored metadata records for permitted attachments. Core applies
 * the remaining collection constraints and pagination after this intersection.
 */
function fbks_media_library_filter_metadata_ids( $visible, $ratings, $classes ) {
	$settings = fbks_media_library_card_metadata_settings();
	if ( ( $ratings && empty( $settings['rating'] ) ) || ( $classes && empty( $settings['palette'] ) ) ) {
		return array();
	}
	global $wpdb;
	$matches = array();
	foreach ( array_chunk( $visible, 2000 ) as $ids ) {
		$object_ids = implode( ',', array_map( 'intval', $ids ) );
		$records = $wpdb->get_results( $wpdb->prepare(
			"SELECT meta.post_id, meta.meta_value FROM {$wpdb->postmeta} meta
			 INNER JOIN {$wpdb->posts} attachment ON attachment.ID = meta.post_id
			 WHERE meta.meta_key = %s AND attachment.post_mime_type LIKE %s
			 AND meta.post_id IN ($object_ids) ORDER BY meta.meta_id",
			FBKS_MEDIA_METADATA_META_KEY, 'image/%'
		) );
		$seen = array();
		foreach ( $records as $record ) {
			$id = (int) $record->post_id;
			if ( isset( $seen[ $id ] ) ) { continue; }
			$seen[ $id ] = true;
			$stored = maybe_unserialize( $record->meta_value );
			if ( ! is_array( $stored ) ) { continue; }
			// Match card semantics without normalizing unrelated EXIF or source fields.
			// An explicit null in the library clears the embedded value.
			$library = is_array( $stored['library'] ?? null ) ? $stored['library'] : array();
			$embedded = is_array( $stored['embedded'] ?? null ) ? $stored['embedded'] : array();
			if ( $ratings ) {
				$rating = array_key_exists( 'rating', $library ) ? $library['rating'] : ( $embedded['rating'] ?? null );
				if ( ! in_array( fbks_sanitize_media_rating( $rating ), $ratings, true ) ) { continue; }
			}
			if ( $classes ) {
				$color = array_key_exists( 'colorClass', $library ) ? $library['colorClass'] : ( $embedded['colorClass'] ?? null );
				if ( ! in_array( fbks_sanitize_media_color_class( $color ), $classes, true ) ) { continue; }
			}
			$matches[] = $id;
		}
	}
	return $matches;
}

/** Keep the picker data passed to blocks by toSelectedMedia, including EXIF. */
function fbks_media_library_item_fields( $representation ) {
	$fields = array( 'id', 'date', 'title', 'mime_type', 'source_url', 'media_details', 'folioblocks_media_metadata' );
	if ( 'picker' === $representation ) {
		$fields = array_merge( $fields, array( 'alt_text', 'caption', 'folioblocks_image_meta' ) );
	}
	return $fields;
}

/** Core may add extra fields through REST filters. Limit nested card data here too. */
function fbks_media_library_compact_item( $item, $fields, $representation ) {
	$item = array_intersect_key( $item, array_flip( $fields ) );
	if ( 'picker' === $representation ) {
		if ( isset( $item['caption'] ) ) {
			$item['caption'] = array( 'raw' => $item['caption']['raw'] ?? '' );
		}
		return $item;
	}

	$details = (array) ( $item['media_details'] ?? array() );
	$preview = array_intersect_key( $details, array_flip( array( 'width', 'height', 'file' ) ) );
	foreach ( $details['sizes'] ?? array() as $name => $size ) {
		$preview['sizes'][ $name ] = array_intersect_key( (array) $size, array_flip( array( 'width', 'height', 'source_url' ) ) );
	}
	$item['media_details'] = (object) $preview;
	$library = $item['folioblocks_media_metadata']['library'] ?? null;
	if ( is_array( $library ) ) {
		$item['folioblocks_media_metadata'] = array(
			'library' => array_intersect_key( $library, array( 'rating' => true, 'colorClass' => true ) ),
		);
	} else {
		unset( $item['folioblocks_media_metadata'] );
	}
	return $item;
}

function fbks_media_library_preview_items( $request ) {
	// Repeat the feature gate for internal callers; never proxy arbitrary core params.
	$permission = fbks_media_library_permission_check();
	if ( is_wp_error( $permission ) ) { return $permission; }
	$ratings = array_map( 'intval', $request['ratings'] ?? array() );
	$classes = array_map( 'intval', $request['color_classes'] ?? array() );
	// For unrestricted collection reads, let WordPress paginate its own query.
	// Metadata filters still need an explicit candidate list. A null scope means
	// native visibility, whereas an empty list must always yield zero results.
	$visible = null;
	$privacy_id = (int) get_option( 'wp_page_for_privacy_policy' );
	if ( $ratings || $classes || ! fbks_media_library_can_query_ids()
		|| ( $privacy_id && 'attachment' === get_post_type( $privacy_id ) ) ) {
		$visible = fbks_media_library_visible_ids();
		if ( is_wp_error( $visible ) ) { return $visible; }
	}
	if ( $ratings || $classes ) {
		$visible = fbks_media_library_filter_metadata_ids( $visible, $ratings, $classes );
	}
	$tax_query = array( 'relation' => 'AND' );
	foreach ( array( 'category', 'tag' ) as $kind ) {
		$id = (int) $request[ $kind ];
		if ( ! $id ) { continue; }
		$taxonomy = fbks_media_library_taxonomy( $kind );
		if ( ! term_exists( $id, $taxonomy ) ) { return new WP_Error( 'fbks_term_missing', __( 'A selected category or tag no longer exists.', 'folioblocks' ), array( 'status' => 404 ) ); }
		$tax_query[] = array( 'taxonomy' => $taxonomy, 'field' => 'term_id', 'terms' => array( $id ), 'include_children' => 'category' === $kind );
	}
	$core_request = new WP_REST_Request( 'GET', '/wp/v2/media' );
	foreach ( array( 'page', 'per_page', 'search', 'orderby', 'order' ) as $key ) {
		$core_request->set_param( $key, $request[ $key ] );
	}
	// Unversioned callers that omit representation retain the original response.
	$representation = $request['representation'];
	$fields = $representation ? fbks_media_library_item_fields( $representation ) : array();
	if ( $fields ) {
		$core_request->set_param( '_fields', $fields );
	}
	$core_request->set_param( 'context', 'edit' );
	$core_request->set_param( 'status', array( 'inherit' ) );
	if ( 'document' === $request['file_type'] ) {
		// Explicit document types; archives and executable application types are excluded.
		$core_request->set_param( 'mime_type', implode( ',', fbks_media_library_document_mimes() ) );
	} elseif ( 'all' !== $request['file_type'] ) {
		$core_request->set_param( 'media_type', $request['file_type'] );
	}
	$formats_requested = ! empty( $request['formats'] );
	$formats = array_values( array_filter( $request['formats'], function ( $mime ) use ( $request ) { return 'all' === $request['file_type'] || fbks_media_library_mime_group( $mime ) === $request['file_type']; } ) );
	// Core prepares MIME arguments after rest_attachment_query on some versions.
	// Apply exact formats as an additional SQL intersection, scoped to this request.
	$format_scope = spl_object_hash( $core_request );
	$format_where = function ( $where, $query ) use ( $format_scope, $formats ) {
		if ( $query->get( 'fbks_media_format_scope' ) !== $format_scope ) { return $where; }
		if ( ! $formats ) { return $where . ' AND 1=0'; }
		global $wpdb;
		$placeholders = implode( ',', array_fill( 0, count( $formats ), '%s' ) );
		return $where . $wpdb->prepare( " AND {$wpdb->posts}.post_mime_type IN ($placeholders)", $formats );
	};
	// Internal REST dispatch applies core schema validation, permissions and filters.
	$scope = function ( $args, $native_request ) use ( $core_request, $visible, $tax_query, $formats_requested, $format_scope ) {
		if ( $native_request !== $core_request ) { return $args; }
		if ( null !== $visible ) {
			$ids = isset( $args['post__in'] ) && $args['post__in'] ? array_intersect( $visible, $args['post__in'] ) : $visible;
			$args['post__in'] = $ids ? array_values( $ids ) : array( 0 );
		}
		if ( count( $tax_query ) > 1 ) { $args['tax_query'] = empty( $args['tax_query'] ) ? $tax_query : array( 'relation' => 'AND', $args['tax_query'], $tax_query ); }
		if ( $formats_requested ) { $args['fbks_media_format_scope'] = $format_scope; $args['suppress_filters'] = false; }
		$args['orderby'] = array( $core_request['orderby'] => $core_request['order'], 'ID' => $core_request['order'] );
		return $args;
	};
	add_filter( 'rest_attachment_query', $scope, PHP_INT_MAX, 2 );
	if ( $formats_requested ) { add_filter( 'posts_where', $format_where, PHP_INT_MAX, 2 ); }
	try { $response = rest_do_request( $core_request ); }
	finally { remove_filter( 'rest_attachment_query', $scope, PHP_INT_MAX ); if ( $formats_requested ) { remove_filter( 'posts_where', $format_where, PHP_INT_MAX ); } }
	if ( $response->is_error() ) { return $response; }
	$headers = $response->get_headers();
	$items = $response->get_data();
	$relations = $items ? wp_get_object_terms( array_column( $items, 'id' ), array( 'fbks_media_category', 'fbks_media_tag' ), array( 'fields' => 'all_with_object_id' ) ) : array();
	if ( is_wp_error( $relations ) ) { return $relations; }
	$memberships = array();
	foreach ( $relations as $relation ) { $memberships[ $relation->object_id ][ $relation->taxonomy ][] = (int) $relation->term_id; }
	foreach ( $items as &$item ) {
		if ( $fields ) {
			$item = fbks_media_library_compact_item( $item, $fields, $representation );
		}
		if ( 0 === strpos( $item['mime_type'], 'video/' ) ) {
			$poster_id = get_post_thumbnail_id( $item['id'] );
			if ( $poster_id && current_user_can( 'read_post', $poster_id ) && wp_attachment_is_image( $poster_id ) ) {
				$item['fbks_video_poster'] = wp_get_attachment_image_url( $poster_id, 'medium_large' ) ?: '';
			}
		}
		if ( 0 === strpos( $item['mime_type'], 'image/' ) && function_exists( 'fbks_current_user_can_view_media_metadata' ) ) {
			$item['fbks_can_view_card_metadata'] = fbks_current_user_can_view_media_metadata( $item['id'] );
		}
		if ( 'picker' !== $representation ) {
			$item['fbks_can_delete'] = current_user_can( 'delete_post', $item['id'] );
			$item['fbks_can_trash'] = fbks_media_library_can_trash( get_post( $item['id'] ) );
		}
		$item['fbks_categories'] = $memberships[ $item['id'] ]['fbks_media_category'] ?? array();
		$item['fbks_tags'] = $memberships[ $item['id'] ]['fbks_media_tag'] ?? array();
	}
	unset( $item );
	return rest_ensure_response( array(
		'items' => $items,
		'total' => (int) ( $headers['X-WP-Total'] ?? 0 ),
		'total_pages' => (int) ( $headers['X-WP-TotalPages'] ?? 0 ),
	) );
}

function fbks_media_library_can_trash( $post ) {
	return (bool) apply_filters( 'rest_attachment_trashable', EMPTY_TRASH_DAYS > 0 && MEDIA_TRASH, $post );
}

function fbks_media_library_delete_item_permission( $request ) {
	$permission = fbks_media_library_permission_check();
	if ( true !== $permission ) { return $permission; }
	$id = (int) $request['id'];
	$visible = fbks_media_library_visible_ids( array( $id ) );
	if ( is_wp_error( $visible ) ) { return $visible; }
	if ( ! in_array( $id, $visible, true ) || ! current_user_can( 'delete_post', $id ) ) {
		return new WP_Error( 'fbks_media_delete_forbidden', __( 'You cannot delete this media file.', 'folioblocks' ), array( 'status' => 403 ) );
	}
	return true;
}

function fbks_media_library_delete_item( $request ) {
	$permission = fbks_media_library_delete_item_permission( $request );
	if ( true !== $permission ) { return $permission; }
	$id = (int) $request['id'];
	$force = (bool) $request['force'];
	// Never silently change a confirmed trash action into permanent deletion (or vice versa).
	if ( $force === fbks_media_library_can_trash( get_post( $id ) ) ) {
		return new WP_Error( 'fbks_media_delete_mode', __( 'Media deletion settings changed. Refresh and try again.', 'folioblocks' ), array( 'status' => 409 ) );
	}
	$core = new WP_REST_Request( 'DELETE', '/wp/v2/media/' . $id );
	$core->set_param( 'force', $force );
	$response = rest_do_request( $core );
	if ( $response->is_error() ) { return $response; }
	fbks_media_library_reset_visibility();
	return rest_ensure_response( array( 'id' => $id, 'permanent' => $force ) );
}


/** Return only direct assignments for gallery attachments visible in the library. */
function fbks_media_library_gallery_filters( $request ) {
	$ids = fbks_media_library_visible_ids( $request['ids'] );
	if ( is_wp_error( $ids ) || ! $ids ) { return $ids; }
	$terms = wp_get_object_terms( $ids, fbks_media_library_taxonomy( $request['kind'] ), array( 'fields' => 'all_with_object_id' ) );
	if ( is_wp_error( $terms ) ) { return $terms; }
	$labels = array();
	foreach ( $terms as $term ) {
		$labels[ $term->object_id ][] = wp_specialchars_decode( $term->name, ENT_QUOTES );
	}
	return $labels;
}
