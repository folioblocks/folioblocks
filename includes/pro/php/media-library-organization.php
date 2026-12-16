<?php
/** Shared visibility and exact recursive counts for the organization workspace. */
if ( ! defined( 'ABSPATH' ) ) { exit; }
require_once __DIR__ . '/media-library-palette.php';

/**
 * Core maps edit_post for inherited attachments to edit_posts or edit_others_posts.
 * Only use that equivalence when no object-specific policy can change the result.
 * An unrecognized callback always gets the full WP_Post and capability checks.
 */
function fbks_media_library_can_query_ids() {
	global $wp_filter;
	$type = get_post_type_object( 'attachment' );
	if ( ! $type || ! $type->map_meta_cap || is_multisite() || 'WP_User' !== get_class( wp_get_current_user() )
		|| 'edit_posts' !== $type->cap->edit_posts || 'edit_others_posts' !== $type->cap->edit_others_posts
		|| ! current_user_can( 'edit_posts' ) || ! current_user_can( 'edit_others_posts' ) ) {
		return false;
	}

	// ID queries skip posts_results and the_posts. Preserve plugins that filter
	// those results, restrict the REST collection or replace the query itself.
	$known = array(
		'map_meta_cap' => array(
			'fbks_map_media_term_caps', 'wc_modify_map_meta_cap',
			'Automattic\Jetpack\Connection\Manager::jetpack_connection_custom_caps',
			'Automattic\WooCommerce\Internal\DataStores\Orders\CustomOrdersTableController::maybe_translate_order_caps',
		),
		'user_has_cap' => array(
			'wp_maybe_grant_install_languages_cap', 'wp_maybe_grant_resume_extensions_caps',
			'wp_maybe_grant_site_health_caps', 'wc_customer_has_capability', 'wc_shop_manager_has_capability',
		),
		'rest_attachment_query' => array( 'Automattic\WooCommerce\Internal\ProductDownloads\DownloadableFileAttachments::handle_rest_attachment_query' ),
		'posts_results' => array( 'Automattic\WooCommerce\Internal\ProductDownloads\DownloadableFileAttachments::handle_posts_results' ),
		'the_posts' => array( '_close_comments_for_old_posts', 'fbks_prime_proofing_sessions_for_admin_list' ),
		'pre_get_posts' => array( 'WC_Query::pre_get_posts' ),
		'posts_where' => array( 'Automattic\WooCommerce\Internal\ProductDownloads\DownloadableFileAttachments::handle_posts_where' ),
		'posts_clauses' => array(
			'Automattic\WooCommerce\Internal\ProductFilters\QueryClauses::add_query_clauses_for_main_query',
			'Automattic\WooCommerce\Blocks\BlockTypes\ProductCollection\QueryBuilder::add_price_range_filter_posts_clauses',
		),
		'posts_pre_query' => array(),
		'parse_query' => array(),
		'all' => array(),
	);
	// A custom SQL restriction may depend on the original fields or paging.
	foreach ( array( 'posts_where_paged', 'posts_where_request', 'posts_join', 'posts_join_paged',
		'posts_join_request', 'posts_clauses_request', 'posts_request', 'posts_fields',
		'posts_fields_request', 'post_limits', 'post_limits_request', 'posts_groupby', 'posts_search' ) as $hook ) {
		if ( has_filter( $hook ) ) { return false; }
	}
	foreach ( $known as $hook => $allowed ) {
		foreach ( $wp_filter[ $hook ]->callbacks ?? array() as $callbacks ) {
			foreach ( $callbacks as $entry ) {
				$callback = $entry['function'];
				// WooCommerce registers its product collection SQL filter as a static closure.
				if ( 'posts_clauses' === $hook && $callback instanceof Closure ) {
					$scope = ( new ReflectionFunction( $callback ) )->getClosureScopeClass();
					if ( $scope && 'Automattic\WooCommerce\Blocks\BlockTypes\ProductCollection\QueryBuilder' === $scope->getName() ) {
						continue;
					}
				}
				if ( is_array( $callback ) ) {
					$class = is_object( $callback[0] ) ? get_class( $callback[0] ) : $callback[0];
					$callback = $class . '::' . $callback[1];
				}
				if ( ! in_array( $callback, $allowed, true ) ) { return false; }
			}
		}
	}
	return true;
}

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
	$initial_offset = isset( $args['offset'] ) ? max( 0, (int) $args['offset'] ) : 0;
	// Only accelerate collection reads. Writes and gallery imports always
	// recheck their selected objects. Never reuse this shortcut for those calls.
	if ( null === $requested && ! $initial_offset && fbks_media_library_can_query_ids() ) {
		$collection = new WP_Query( array_merge( $args, array(
			'fields' => 'ids', 'posts_per_page' => -1, 'cache_results' => false,
		) ) );
		// Query hooks may have installed a new permission or result filter.
		if ( 'ids' === $collection->get( 'fields' ) && 'attachment' === $collection->get( 'post_type' )
			&& 'inherit' === $collection->get( 'post_status' ) && fbks_media_library_can_query_ids() ) {
			$visible = $collection->posts;
			// Core also requires manage_privacy_options for the privacy policy post.
			$privacy_id = (int) get_option( 'wp_page_for_privacy_policy' );
			if ( $privacy_id && in_array( $privacy_id, $visible, true ) && ! current_user_can( 'edit_post', $privacy_id ) ) {
				$visible = array_diff( $visible, array( $privacy_id ) );
			}
			return array_values( array_unique( $visible, SORT_NUMERIC ) );
		}
	}
	$ids = array();
	$cursor = 0;
	$batch = null === $requested ? array() : wp_parse_id_list( $requested );
	if ( null !== $requested ) {
		$batch = array_diff( $batch, $args['post__not_in'] ?? array() );
		if ( ! $batch ) { return array(); }
	}
	do {
		$args['offset'] = $initial_offset + ( $args['paged'] - 1 ) * 500;
		$query = new WP_Query();
		// Keep native query hooks and object permissions. Seek only for the standard
		// ascending scan. Custom ordering, limits and offsets retain native paging.
		$scope = function ( $clauses, $current ) use ( $query, $args, $cursor, $batch, $initial_offset ) {
			if ( $current !== $query || $initial_offset ) { return $clauses; }
			global $wpdb;
			// Group third-party OR predicates before appending an ID constraint.
			if ( $batch || $cursor ) {
				$clauses['where'] = " AND ( 1=1 {$clauses['where']} )";
			}
			// A separate intersection preserves post__not_in, which WP_Query ignores
			// when a post__in list is supplied alongside it.
			if ( $batch ) {
				$clauses['where'] .= " AND {$wpdb->posts}.ID IN (" . implode( ',', $batch ) . ')';
			}
			if ( $cursor && "{$wpdb->posts}.ID ASC" === $clauses['orderby']
				&& 'LIMIT ' . $args['offset'] . ', 500' === $clauses['limits'] ) {
				$clauses['where'] .= $wpdb->prepare( " AND {$wpdb->posts}.ID > %d", $cursor );
				$clauses['limits'] = 'LIMIT 0, 500';
			}
			return $clauses;
		};
		add_filter( 'posts_clauses_request', $scope, PHP_INT_MAX, 2 );
		try {
			$query->query( $args );
		} finally {
			remove_filter( 'posts_clauses_request', $scope, PHP_INT_MAX );
		}
		$ascending = true;
		foreach ( $query->posts as $post ) {
			// Advance past denied files too, including a completely denied batch.
			$ascending = $ascending && $cursor < (int) $post->ID;
			$cursor = (int) $post->ID;
			if ( 'attachment' === $post->post_type && 'inherit' === $post->post_status && current_user_can( 'edit_post', $post->ID ) ) {
				$ids[] = (int) $post->ID;
			}
		}
		if ( ! $ascending ) { $cursor = 0; }
		$args['paged']++;
	} while ( count( $query->posts ) === 500 );
	if ( null !== $requested ) { return array_intersect( $requested, $batch, $ids ); }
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
			'application/vnd.apple.pages', 'application/vnd.apple.numbers', 'application/vnd.apple.keynote',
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
	foreach ( array_chunk( $ids, 2000 ) as $chunk ) {
		$object_ids = implode( ',', array_map( 'intval', $chunk ) );
		$rows = $wpdb->get_results( "SELECT post_mime_type AS mime, COUNT(*) AS quantity FROM {$wpdb->posts} WHERE ID IN ($object_ids) GROUP BY post_mime_type" );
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

/**
 * Reading ID pairs avoids constructing a WP_Term for every membership. Keep the
 * native, per-taxonomy query when a plugin may customize relationship results.
 */
function fbks_media_library_use_term_api() {
	global $wp_filter;
	foreach ( array( 'all', 'get_object_terms', 'get_object_terms_args', 'get_terms_args',
		'terms_pre_query', 'list_terms_exclusions', 'get_terms_orderby', 'get_term',
		'get_fbks_media_category', 'get_fbks_media_tag' ) as $hook ) {
		if ( has_filter( $hook ) ) { return true; }
	}
	// Core post-format and WooCommerce product filters leave these taxonomies alone.
	$known = array(
		'wp_get_object_terms' => array( '_post_format_wp_get_object_terms' ),
		'get_terms' => array( '_post_format_get_terms', 'wc_change_term_counts' ),
		'terms_clauses' => array( 'wc_terms_clauses' ),
		'pre_get_terms' => array( 'wc_change_pre_get_terms' ),
	);
	foreach ( $known as $hook => $allowed ) {
		foreach ( $wp_filter[ $hook ]->callbacks ?? array() as $callbacks ) {
			foreach ( $callbacks as $entry ) {
				if ( ! in_array( $entry['function'], $allowed, true ) ) { return true; }
			}
		}
	}
	return false;
}

function fbks_media_library_memberships( $ids, $use_api ) {
	global $wpdb;
	$taxonomies = array( fbks_media_library_taxonomy( 'category' ), fbks_media_library_taxonomy( 'tag' ) );
	if ( $use_api ) {
		$rows = array();
		foreach ( $taxonomies as $taxonomy ) {
			$terms = wp_get_object_terms( $ids, $taxonomy, array( 'fields' => 'all_with_object_id' ) );
			if ( is_wp_error( $terms ) ) { return $terms; }
			$rows = array_merge( $rows, $terms );
		}
		return $rows;
	}
	// Only query the permission-scoped IDs from this batch, including for restricted authors.
	$object_ids = implode( ',', array_map( 'intval', $ids ) );
	$rows = $wpdb->get_results( $wpdb->prepare(
		"SELECT r.object_id, t.term_id FROM {$wpdb->term_relationships} r
		INNER JOIN {$wpdb->term_taxonomy} t ON t.term_taxonomy_id = r.term_taxonomy_id
		WHERE r.object_id IN ($object_ids) AND t.taxonomy IN (%s, %s)",
		$taxonomies
	) );
	if ( $wpdb->last_error ) {
		return new WP_Error( 'fbks_media_counts', __( 'Could not load organization.', 'folioblocks' ), array( 'status' => 500 ) );
	}
	return $rows;
}

function fbks_media_library_organization() {
	$ids = fbks_media_library_visible_ids();
	if ( is_wp_error( $ids ) ) { return $ids; }
	$output = array( 'can_manage' => current_user_can( 'fbks_manage_media_terms' ), 'can_assign' => current_user_can( 'fbks_assign_media_terms' ), 'totals' => fbks_media_library_totals( $ids ), 'folder_palette' => fbks_media_library_folder_palette() );
	$output['card_metadata'] = fbks_media_library_card_metadata_settings();
	$terms_by_key = array();
	$parents = array();
	$counts = array();
	foreach ( array( 'category' => 'categories', 'tag' => 'tags' ) as $kind => $key ) {
		$taxonomy = fbks_media_library_taxonomy( $kind );
		$terms = get_terms( array( 'taxonomy' => $taxonomy, 'hide_empty' => false, 'orderby' => 'name', 'order' => 'ASC' ) );
		if ( is_wp_error( $terms ) ) { return $terms; }
		$terms_by_key[ $key ] = $terms;
		foreach ( $terms as $term ) {
			$parents[ $term->term_id ] = 'category' === $kind ? (int) $term->parent : 0;
			$counts[ $term->term_id ] = 0;
		}
	}
	// The visible IDs are unique. Deduplicate overlapping paths within each batch
	// so an attachment contributes only once to any ancestor, even via siblings.
	$use_api = fbks_media_library_use_term_api();
	foreach ( array_chunk( $ids, $use_api ? 500 : 2000 ) as $chunk ) {
		if ( ! $parents ) { break; }
		$relationships = fbks_media_library_memberships( $chunk, $use_api );
		if ( is_wp_error( $relationships ) ) { return $relationships; }
		$seen = array();
		foreach ( $relationships as $relationship ) {
			$term_id = (int) $relationship->term_id;
			$id = (int) $relationship->object_id;
			while ( isset( $parents[ $term_id ] ) && ! isset( $seen[ $id ][ $term_id ] ) ) {
				$seen[ $id ][ $term_id ] = true;
				++$counts[ $term_id ];
				$term_id = $parents[ $term_id ];
			}
		}
	}
	foreach ( $terms_by_key as $key => $terms ) {
		$output[ $key ] = array();
		foreach ( $terms as $term ) { $output[ $key ][] = fbks_media_library_term_record( $term, $counts[ $term->term_id ] ); }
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
	$visible = fbks_media_library_visible_ids( $request['ids'] );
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
