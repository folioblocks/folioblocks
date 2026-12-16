<?php
/** Shared visibility and exact recursive counts for the organization workspace. */
if ( ! defined( 'ABSPATH' ) ) { exit; }
require_once __DIR__ . '/media-library-palette.php';

/** Request-local index, shared by counts and collection queries; never cached across users. */
function fbks_media_library_visible_ids( $requested = null ) {
	$user_id = get_current_user_id();
	if ( isset( $GLOBALS['fbks_media_library_visible_ids'][ $user_id ] ) ) {
		$cached = $GLOBALS['fbks_media_library_visible_ids'][ $user_id ];
		return null === $requested ? $cached : array_intersect( $requested, $cached );
	}
	$controller = new WP_REST_Attachments_Controller( 'attachment' );
	$request = new WP_REST_Request( 'GET', '/wp/v2/media' );
	foreach ( $controller->get_collection_params() as $key => $schema ) {
		if ( array_key_exists( 'default', $schema ) ) { $request->set_param( $key, $schema['default'] ); }
	}
	$request->set_param( 'context', 'edit' );
	$permission = $controller->get_items_permissions_check( $request );
	if ( is_wp_error( $permission ) ) { return $permission; }
	// Honor media restrictions installed on the native REST query as well as WP_Query.
	$args = apply_filters( 'rest_attachment_query', array(
		'post_type' => 'attachment', 'post_status' => 'inherit',
		'orderby' => 'ID', 'order' => 'ASC',
	), $request );
	$args = array_merge( $args, array(
		'posts_per_page' => 500, 'paged' => 1, 'no_found_rows' => true,
		'fields' => '', 'orderby' => array( 'ID' => 'ASC' ),
		'update_post_meta_cache' => false, 'update_post_term_cache' => false,
	) );
	// Limit gallery imports to the requested batch without losing native restrictions.
	if ( null !== $requested ) {
		$allowed = empty( $args['post__in'] ) ? $requested : array_intersect( $requested, $args['post__in'] );
		$allowed = array_diff( $allowed, $args['post__not_in'] ?? array() );
		if ( ! $allowed ) { return array(); }
		$args['post__in'] = array_values( $allowed );
	}
	$initial_offset = isset( $args['offset'] ) ? max( 0, (int) $args['offset'] ) : 0;
	$ids = array();
	do {
		$args['offset'] = $initial_offset + ( $args['paged'] - 1 ) * 500;
		$query = new WP_Query( $args );
		foreach ( $query->posts as $post ) {
			if ( 'attachment' === $post->post_type && 'inherit' === $post->post_status && current_user_can( 'edit_post', $post->ID ) ) {
				$ids[] = (int) $post->ID;
			}
		}
		$args['paged']++;
	} while ( count( $query->posts ) === 500 );
	if ( null !== $requested ) { return array_intersect( $requested, $ids ); }
	$GLOBALS['fbks_media_library_visible_ids'][ $user_id ] = array_values( array_unique( $ids ) );
	return $GLOBALS['fbks_media_library_visible_ids'][ $user_id ];
}

function fbks_media_library_reset_visibility() { unset( $GLOBALS['fbks_media_library_visible_ids'] ); }
add_action( 'clean_post_cache', 'fbks_media_library_reset_visibility' );

function fbks_media_library_term_record( $term, $count = 0 ) {
	return array( 'id' => (int) $term->term_id, 'name' => $term->name, 'parent' => (int) $term->parent,
		'color' => sanitize_hex_color( get_term_meta( $term->term_id, 'fbks_folder_color', true ) ) ?: '', 'count' => (int) $count );
}

/** Shared document types keep collection filters and totals consistent. */
function fbks_media_library_document_mimes() {
	return array(
			'application/pdf', 'text/plain', 'text/csv', 'application/rtf', 'text/rtf',
			'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
			'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
			'application/vnd.ms-powerpoint', 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
			'application/vnd.oasis.opendocument.text', 'application/vnd.oasis.opendocument.spreadsheet',
			'application/vnd.oasis.opendocument.presentation',
		);
}

/** One classification shared by totals and format intersections. */
function fbks_media_library_mime_group( $mime ) {
	$type = explode( '/', $mime )[0];
	return in_array( $type, array( 'image', 'video', 'audio' ), true ) ? $type : ( in_array( $mime, fbks_media_library_document_mimes(), true ) ? 'document' : 'other' );
}

/** Count only the same visible, non-trashed attachments as the library. */
function fbks_media_library_totals( $ids ) {
	global $wpdb;
	$counts = array_fill_keys( array( 'image', 'video', 'audio', 'document', 'other' ), 0 );
	$formats = array();
	foreach ( array_chunk( $ids, 500 ) as $chunk ) {
		$placeholders = implode( ',', array_fill( 0, count( $chunk ), '%d' ) );
		$rows = $wpdb->get_results( $wpdb->prepare( "SELECT post_mime_type AS mime, COUNT(*) AS quantity FROM {$wpdb->posts} WHERE ID IN ($placeholders) GROUP BY post_mime_type", $chunk ) );
		foreach ( $rows as $row ) {
			$key = fbks_media_library_mime_group( $row->mime );
			if ( '' !== $row->mime ) {
				if ( ! isset( $formats[ $row->mime ] ) ) { $formats[ $row->mime ] = array( 'mime' => $row->mime, 'group' => $key, 'count' => 0 ); }
				$formats[ $row->mime ]['count'] += (int) $row->quantity;
			}
			$counts[ $key ] += (int) $row->quantity;
		}
	}
	ksort( $formats );
	return array( 'total' => array_sum( $counts ), 'types' => $counts, 'formats' => array_values( $formats ) );
}

function fbks_media_library_card_metadata_settings() {
	if ( ! function_exists( 'fbks_current_user_can_view_media_metadata' ) || ! fbks_current_user_can_view_media_metadata() ) { return null; }
	$settings = fbks_get_media_metadata_settings();
	return array(
		'rating' => $settings['enableStarRatings'] && in_array( 'ratings', $settings['visibleMetadata'], true ),
		'unratedLabel' => $settings['unratedLabel'],
		'palette' => $settings['enableColorClasses'] && in_array( 'colors', $settings['visibleMetadata'], true )
			? $settings['palette']
			: array(),
	);
}

function fbks_media_library_organization() {
	$ids = fbks_media_library_visible_ids();
	if ( is_wp_error( $ids ) ) { return $ids; }
	$output = array( 'can_manage' => current_user_can( 'fbks_manage_media_terms' ), 'can_assign' => current_user_can( 'fbks_assign_media_terms' ), 'totals' => fbks_media_library_totals( $ids ), 'folder_palette' => fbks_media_library_folder_palette() );
	$output['card_metadata'] = fbks_media_library_card_metadata_settings();
	foreach ( array( 'category' => 'categories', 'tag' => 'tags' ) as $kind => $key ) {
		$taxonomy = fbks_media_library_taxonomy( $kind );
		$terms = get_terms( array( 'taxonomy' => $taxonomy, 'hide_empty' => false, 'orderby' => 'name', 'order' => 'ASC' ) );
		if ( is_wp_error( $terms ) ) { return $terms; }
		$parents = array(); $counts = array();
		foreach ( $terms as $term ) { $parents[ $term->term_id ] = (int) $term->parent; $counts[ $term->term_id ] = array(); }
		foreach ( array_chunk( $ids, 500 ) as $chunk ) {
			$relationships = wp_get_object_terms( $chunk, $taxonomy, array( 'fields' => 'all_with_object_id' ) );
			if ( is_wp_error( $relationships ) ) { return $relationships; }
			foreach ( $relationships as $relationship ) {
				$term_id = (int) $relationship->term_id; $seen = array();
				while ( isset( $parents[ $term_id ] ) && ! isset( $seen[ $term_id ] ) ) {
					$seen[ $term_id ] = true;
					$counts[ $term_id ][ $relationship->object_id ] = true;
					$term_id = 'category' === $kind ? $parents[ $term_id ] : 0;
				}
			}
		}
		$output[ $key ] = array();
		foreach ( $terms as $term ) { $output[ $key ][] = fbks_media_library_term_record( $term, count( $counts[ $term->term_id ] ) ); }
	}
	return rest_ensure_response( $output );
}

function fbks_media_library_manage_permission() {
	$permission = fbks_media_library_permission_check();
	return true === $permission && current_user_can( 'fbks_manage_media_terms' ) ? true : new WP_Error( 'fbks_media_terms_forbidden', __( 'You cannot manage media categories or tags.', 'folioblocks' ), array( 'status' => 403 ) );
}

function fbks_media_library_save_term( $request ) {
	$taxonomy = fbks_media_library_taxonomy( $request['kind'] );
	$id = (int) ( $request->get_url_params()['id'] ?? 0 );
	if ( 'POST' !== $request->get_method() && ! $id ) { return new WP_Error( 'fbks_term_missing', __( 'This category or tag no longer exists.', 'folioblocks' ), array( 'status' => 404 ) ); }
	if ( 'tag' === $request['kind'] && $request['parent'] ) { return new WP_Error( 'fbks_tag_parent', __( 'Tags cannot have parent terms.', 'folioblocks' ), array( 'status' => 400 ) ); }
	if ( $id && ! term_exists( $id, $taxonomy ) ) { return new WP_Error( 'fbks_term_missing', __( 'This category or tag no longer exists.', 'folioblocks' ), array( 'status' => 404 ) ); }
	$name = trim( sanitize_text_field( $request['name'] ) );
	if ( '' === $name ) { return new WP_Error( 'fbks_term_name', __( 'Enter a name.', 'folioblocks' ), array( 'status' => 400 ) ); }
	$args = array( 'name' => $name );
	if ( 'category' === $request['kind'] ) {
		$parent = (int) $request['parent'];
		$descendants = $id ? get_term_children( $id, $taxonomy ) : array();
		if ( $parent && ( ! term_exists( $parent, $taxonomy ) || $parent === $id || in_array( $parent, array_map( 'intval', $descendants ), true ) ) ) {
			return new WP_Error( 'fbks_term_parent', __( 'Choose a valid parent category outside this category’s descendants.', 'folioblocks' ), array( 'status' => 400 ) );
		}
		$args['parent'] = $parent;
	}
	$result = $id ? wp_update_term( $id, $taxonomy, $args ) : wp_insert_term( $name, $taxonomy, $args );
	if ( is_wp_error( $result ) ) { $result->add_data( array( 'status' => 400 ) ); return $result; }
	$id = (int) $result['term_id'];
	if ( 'category' === $request['kind'] ) {
		$color = sanitize_hex_color( $request['color'] );
		if ( $color ) { update_term_meta( $id, 'fbks_folder_color', $color ); }
		else { delete_term_meta( $id, 'fbks_folder_color' ); }
	}
	return rest_ensure_response( fbks_media_library_term_record( get_term( $id, $taxonomy ) ) );
}

function fbks_media_library_delete_term( $request ) {
	$taxonomy = fbks_media_library_taxonomy( $request['kind'] );
	if ( ! term_exists( (int) $request['id'], $taxonomy ) ) { return new WP_Error( 'fbks_term_missing', __( 'This category or tag no longer exists.', 'folioblocks' ), array( 'status' => 404 ) ); }
	// Native deletion reparents direct children to the deleted term's parent; files survive.
	$result = wp_delete_term( (int) $request['id'], $taxonomy );
	if ( is_wp_error( $result ) ) { return $result; }
	return rest_ensure_response( array( 'deleted' => true === $result ) );
}

function fbks_media_library_assign( $request ) {
	if ( ! current_user_can( 'fbks_assign_media_terms' ) ) { return new WP_Error( 'fbks_media_assign_forbidden', __( 'You cannot assign media categories or tags.', 'folioblocks' ), array( 'status' => 403 ) ); }
	$taxonomy = fbks_media_library_taxonomy( $request['kind'] );
	$term_ids = array_values( array_unique( array_map( 'intval', $request['term_ids'] ) ) );
	foreach ( $term_ids as $term_id ) {
		if ( ! term_exists( $term_id, $taxonomy ) ) { return new WP_Error( 'fbks_term_missing', __( 'A selected category or tag no longer exists.', 'folioblocks' ), array( 'status' => 404 ) ); }
	}
	$visible = fbks_media_library_visible_ids();
	if ( is_wp_error( $visible ) ) { return $visible; }
	$visible = array_fill_keys( $visible, true );
	$results = array();
	foreach ( array_unique( array_map( 'intval', $request['ids'] ) ) as $id ) {
		if ( ! isset( $visible[ $id ] ) || ! current_user_can( 'edit_post', $id ) ) {
			$results[] = array( 'id' => $id, 'status' => 'failed', 'message' => __( 'This file is unavailable or cannot be edited.', 'folioblocks' ), 'changed' => array() ); continue;
		}
		$before = wp_get_object_terms( $id, $taxonomy, array( 'fields' => 'ids' ) );
		if ( is_wp_error( $before ) ) {
			$results[] = array( 'id' => $id, 'status' => 'failed', 'message' => $before->get_error_message(), 'changed' => array() );
			continue;
		}
		$before = array_map( 'intval', $before );
		$changed = 'add' === $request['operation'] ? array_diff( $term_ids, $before ) : array_intersect( $term_ids, $before );
		$changed = array_values( $changed );
		$result = true;
		if ( $changed ) {
			$result = 'add' === $request['operation'] ? wp_add_object_terms( $id, $changed, $taxonomy ) : wp_remove_object_terms( $id, $changed, $taxonomy );
		}
		// Re-read: native writes can silently skip a term deleted during the request.
		$after = wp_get_object_terms( $id, $taxonomy, array( 'fields' => 'ids' ) );
		$failed = is_wp_error( $result ) || is_wp_error( $after );
		if ( ! is_wp_error( $after ) ) {
			$after = array_map( 'intval', $after );
			$missing = 'add' === $request['operation'] ? array_diff( $term_ids, $after ) : array_intersect( $term_ids, $after );
			$failed = $failed || ! empty( $missing );
			$changed = array_values( array_intersect( $term_ids, 'add' === $request['operation'] ? array_diff( $after, $before ) : array_diff( $before, $after ) ) );
		}
		$results[] = array( 'id' => $id, 'status' => $failed ? 'failed' : ( $changed ? 'changed' : 'unchanged' ),
			'message' => $failed ? __( 'The assignment could not be saved. Refresh and retry.', 'folioblocks' ) : '', 'changed' => is_wp_error( $after ) ? array() : $changed );
	}
	return rest_ensure_response( array( 'results' => $results ) );
}
