<?php
/** Local integration fixtures: only temporary attachments, terms and a user are written. */
if ( 'cli' !== PHP_SAPI ) { exit; }
require dirname( __DIR__, 5 ) . '/wp-load.php';
require_once ABSPATH . 'wp-admin/includes/user.php';
function fbks_org_assert( $condition, $message ) { if ( ! $condition ) { throw new RuntimeException( $message ); } }
$admins = get_users( array( 'role' => 'administrator', 'number' => 1, 'fields' => 'ID' ) );
fbks_org_assert( ! empty( $admins ), 'An administrator is required.' );
$admin = (int) $admins[0]; wp_set_current_user( $admin );
fbks_org_assert( fbks_can_use_advanced_media_library(), 'Business/Agency premium access is required.' );
$server = rest_get_server();
$call = function ( $method, $path, $params = array() ) use ( $server ) {
	$request = new WP_REST_Request( $method, '/folioblocks/v1/media-library/' . $path );
	foreach ( $params as $key => $value ) { $request->set_param( $key, $value ); }
	return $server->dispatch( $request );
};
$prefix = 'fbks-test-' . wp_generate_password( 10, false, false );
$attachments = array(); $terms = array(); $user_id = 0;
$create = function ( $kind, $name, $parent = 0 ) use ( $call, $prefix, &$terms ) {
	$response = $call( 'POST', 'terms', array( 'kind' => $kind, 'name' => $prefix . '-' . $name, 'parent' => $parent, 'color' => 'category' === $kind ? '#2271b1' : '' ) );
	fbks_org_assert( 200 === $response->get_status(), 'Term creation failed: ' . wp_json_encode( $response->get_data() ) );
	$id = $response->get_data()['id']; $terms[] = array( $id, fbks_media_library_taxonomy( $kind ) ); return $id;
};
$assign = function ( $ids, $kind, $term_ids, $operation = 'add' ) use ( $call ) {
	$response = $call( 'POST', 'assignments', compact( 'ids', 'kind', 'term_ids', 'operation' ) );
	fbks_org_assert( 200 === $response->get_status(), 'Assignment request failed.' ); return $response->get_data()['results'];
};
$count = function ( $kind, $id ) use ( $call ) {
	$response = $call( 'GET', 'organization' ); fbks_org_assert( 200 === $response->get_status(), 'Organization read failed.' );
	foreach ( $response->get_data()[ 'category' === $kind ? 'categories' : 'tags' ] as $term ) { if ( $term['id'] === $id ) { return $term['count']; } }
	throw new RuntimeException( 'Term absent from organization.' );
};
try {
	$user_id = wp_insert_user( array( 'user_login' => $prefix, 'user_pass' => wp_generate_password( 30 ), 'role' => 'author', 'user_email' => $prefix . '@example.invalid' ) );
	fbks_org_assert( ! is_wp_error( $user_id ), 'Could not create fixture author.' );
	foreach ( range( 0, 4 ) as $index ) {
		$id = wp_insert_attachment( array( 'post_title' => $prefix . '-' . $index, 'post_status' => 'inherit', 'post_author' => 4 === $index ? $user_id : $admin, 'post_mime_type' => $index < 2 ? ( 0 === $index ? 'image/jpeg' : 'image/png' ) : 'application/pdf' ), false, 0, true );
		fbks_org_assert( ! is_wp_error( $id ), 'Fixture attachment creation failed.' ); $attachments[] = $id;
	}
	list( $a, $b, $c, $d, $e ) = $attachments;
	$format_counts = array_column( fbks_media_library_totals( $attachments )['formats'], 'count', 'mime' );
	fbks_org_assert( array( 'application/pdf' => 3, 'image/jpeg' => 1, 'image/png' => 1 ) === $format_counts, 'Exact format totals mismatch.' );
	$totals = fbks_media_library_totals( $attachments );
	fbks_org_assert( 5 === $totals['total'] && 2 === $totals['types']['image'] && 3 === $totals['types']['document'], 'File-type totals mismatch.' );
	fbks_org_assert( 0 === fbks_media_library_totals( array() )['total'], 'Empty totals mismatch.' );
	$portfolio = $create( 'category', 'Portfolio' ); $sports = $create( 'category', 'Sports', $portfolio ); $portraits = $create( 'category', 'Portraits', $portfolio ); $clients = $create( 'category', 'Clients' );
	$featured = $create( 'tag', 'Featured' ); $getty = $create( 'tag', 'Getty' );
	$assign( array( $a ), 'category', array( $portfolio, $sports ) ); $assign( array( $b ), 'category', array( $sports, $portraits ) ); $assign( array( $c ), 'category', array( $portraits ) ); $assign( array( $d ), 'category', array( $sports, $clients ) ); $assign( array( $e ), 'category', array( $portfolio ) );
	$assign( array( $a, $b ), 'tag', array( $featured ) ); $assign( array( $b ), 'tag', array( $getty ) );
	foreach ( array( $portfolio => 5, $sports => 3, $portraits => 2, $clients => 1 ) as $id => $expected ) { fbks_org_assert( $expected === $count( 'category', $id ), 'Recursive/overlap count mismatch.' ); }
	fbks_org_assert( 2 === $count( 'tag', $featured ) && 1 === $count( 'tag', $getty ), 'Tag count mismatch.' );
	// Exercise the collection endpoint with a mix of embedded and manually edited values.
	$filter_settings = fbks_get_media_metadata_settings_defaults();
	$metadata_option = static function () use ( &$filter_settings ) { return $filter_settings; };
	$option_hook = 'pre_option_' . FBKS_MEDIA_METADATA_SETTINGS_OPTION;
	add_filter( $option_hook, $metadata_option );
	try {
		$embedded = array( 'rating' => '5', 'colorClass' => '4' );
		$record = array( 'version' => 1, 'embedded' => $embedded );
		update_post_meta( $a, FBKS_MEDIA_METADATA_META_KEY, $record );
		update_post_meta( $b, FBKS_MEDIA_METADATA_META_KEY, $record + array( 'library' => array( 'rating' => 3, 'colorClass' => 2 ) ) );
		update_post_meta( $c, FBKS_MEDIA_METADATA_META_KEY, $record ); // PDF must never match.
		$check_filter = static function ( $ratings, $colors, $expected ) use ( $call, $portfolio ) {
			$response = $call( 'GET', 'items', array( 'category' => $portfolio, 'ratings' => $ratings, 'color_classes' => $colors ) );
			$data = $response->get_data();
			fbks_org_assert( 200 === $response->get_status(), 'Metadata filter failed.' );
			$actual = array_column( $data['items'], 'id' );
			sort( $actual );
			sort( $expected );
			fbks_org_assert( $actual === $expected && count( $expected ) === $data['total'], 'Metadata filter returned incorrect IDs or count.' );
		};
		$check_filter( array( 5 ), array(), array( $a ) );
		$check_filter( array(), array( 2 ), array( $b ) );
		$check_filter( array( 3, 5 ), array( 2, 4 ), array( $a, $b ) );
		$check_filter( array( 5 ), array( 2 ), array() );
		update_post_meta( $b, FBKS_MEDIA_METADATA_META_KEY, $record + array( 'library' => array( 'rating' => null ) ) );
		$check_filter( array( 5 ), array( 4 ), array( $a ) );
		$check_filter( array(), array( 4 ), array( $a, $b ) );
		update_post_meta( $b, FBKS_MEDIA_METADATA_META_KEY, $record + array( 'library' => array( 'colorClass' => null ) ) );
		$check_filter( array(), array( 4 ), array( $a ) );
		$check_filter( array( 5 ), array(), array( $a, $b ) );
		$filter_settings['enableStarRatings'] = false;
		$check_filter( array( 5 ), array(), array() );
		$filter_settings['enableColorClasses'] = false;
		$check_filter( array(), array( 4 ), array() );
		$filter_settings = fbks_get_media_metadata_settings_defaults();
		$hide_photo = static function ( $args ) use ( $a ) {
			$args['post__not_in'] = array( $a );
			return $args;
		};
		add_filter( 'rest_attachment_query', $hide_photo );
		fbks_media_library_reset_visibility();
		try {
			$check_filter( array( 5 ), array(), array( $b ) );
		} finally {
			remove_filter( 'rest_attachment_query', $hide_photo );
			fbks_media_library_reset_visibility();
		}
	} finally {
		remove_filter( $option_hook, $metadata_option );
	}
	// A plugin may hide memberships without hiding the term or attachment itself.
	$hide_featured = static function ( $terms ) use ( $featured ) {
		return array_filter( $terms, static function ( $term ) use ( $featured ) {
			return (int) $term->term_id !== $featured;
		} );
	};
	add_filter( 'get_object_terms', $hide_featured );
	try {
		fbks_org_assert( 0 === $count( 'tag', $featured ), 'Filtered tag memberships were counted.' );
		fbks_org_assert( 5 === $count( 'category', $portfolio ), 'Filtered lookup changed ancestor counts.' );
	} finally {
		remove_filter( 'get_object_terms', $hide_featured );
	}
	// Compare native paging against the object-by-object path on mixed owners.
	$page_args = array( 'category' => $portfolio, 'per_page' => 2, 'page' => 2, 'orderby' => 'title', 'order' => 'asc' );
	$page_snapshot = function () use ( $call, $page_args ) {
		$data = $call( 'GET', 'items', $page_args )->get_data();
		return array( $data['total'], $data['total_pages'], array_column( $data['items'], 'id' ) );
	};
	$ordinary = $page_snapshot();
	$passthrough = static function ( $caps ) { return $caps; };
	add_filter( 'map_meta_cap', $passthrough );
	fbks_media_library_reset_visibility();
	try {
		fbks_org_assert( $ordinary === $page_snapshot(), 'Visibility paths disagree on page IDs or totals.' );
	} finally {
		remove_filter( 'map_meta_cap', $passthrough );
		fbks_media_library_reset_visibility();
	}
	// Even a user with edit_others_posts may be denied one specific attachment.
	$deny_edit = function ( $caps, $cap, $user, $args ) use ( $b ) {
		return 'edit_post' === $cap && ( $args[0] ?? 0 ) === $b ? array( 'do_not_allow' ) : $caps;
	};
	$deny_user = function ( $allcaps, $caps, $args ) use ( $b ) {
		if ( 'edit_post' === $args[0] && ( $args[2] ?? 0 ) === $b ) { return array(); }
		return $allcaps;
	};
	foreach ( array( 'map_meta_cap' => $deny_edit, 'user_has_cap' => $deny_user ) as $hook => $deny ) {
		add_filter( $hook, $deny, 99, 4 );
		fbks_media_library_reset_visibility();
		try {
			fbks_org_assert( ! fbks_media_library_can_query_ids(), 'Unexpected permission filter bypassed.' );
			fbks_org_assert( 4 === $count( 'category', $portfolio ), 'Denied attachment counted.' );
			$filtered = $call( 'GET', 'items', array( 'category' => $portfolio ) )->get_data();
			fbks_org_assert( 4 === $filtered['total'] && ! in_array( $b, array_column( $filtered['items'], 'id' ), true ), 'Denied attachment returned.' );
		} finally {
			remove_filter( $hook, $deny, 99 );
			fbks_media_library_reset_visibility();
		}
	}
	$restriction = function ( $args ) use ( $b ) { $args['post__not_in'] = array( $b ); return $args; };
	add_filter( 'rest_attachment_query', $restriction ); fbks_media_library_reset_visibility();
	fbks_org_assert( array( $a ) === array_values( fbks_media_library_visible_ids( array( $a, $b ) ) ), 'Targeted lookup ignored native exclusions.' );
	fbks_org_assert( empty( fbks_media_library_visible_ids( array() ) ), 'Empty selection broadened lookup.' );
	fbks_org_assert( is_wp_error( fbks_media_library_delete_item_permission( array( 'id' => $b ) ) ), 'Hidden attachment passed deletion permission.' );
	$denied = $assign( array( $b ), 'tag', array( $getty ) );
	fbks_org_assert( 'failed' === $denied[0]['status'], 'Hidden attachment passed assignment permission.' );
	$totals = $call( 'GET', 'organization' )->get_data()['totals'];
	fbks_org_assert( count( fbks_media_library_visible_ids() ) === $totals['total'] && array_sum( $totals['types'] ) === $totals['total'], 'Totals must respect native visibility restrictions.' );
	fbks_org_assert( 4 === $count( 'category', $portfolio ), 'Native REST restriction was not applied to counts.' );
	fbks_org_assert( 4 === $call( 'GET', 'items', array( 'category' => $portfolio ) )->get_data()['total'], 'Native REST restriction was not applied to results.' );
	remove_filter( 'rest_attachment_query', $restriction ); fbks_media_library_reset_visibility();
	$items = $call( 'GET', 'items', array( 'category' => $portfolio, 'tag' => $featured, 'file_type' => 'image' ) )->get_data();
	fbks_org_assert( 2 === $items['total'] && 2 === count( array_unique( array_column( $items['items'], 'id' ) ) ), 'Combined filters or deduplication failed.' );
	$png = $call( 'GET', 'items', array( 'category' => $portfolio, 'tag' => $featured, 'file_type' => 'image', 'formats' => array( 'image/png' ) ) )->get_data();
	fbks_org_assert( array( $b ) === array_column( $png['items'], 'id' ) && 1 === $png['total'], 'PNG/category/tag intersection failed.' );
	$both = $call( 'GET', 'items', array( 'category' => $portfolio, 'formats' => array( 'image/jpeg', 'image/png' ), 'per_page' => 1, 'page' => 2 ) )->get_data();
	fbks_org_assert( 2 === $both['total'] && 2 === $both['total_pages'] && 1 === count( $both['items'] ), 'OR formats or server pagination failed.' );
	$mismatch = $call( 'GET', 'items', array( 'category' => $portfolio, 'file_type' => 'audio', 'formats' => array( 'image/png' ) ) )->get_data();
	fbks_org_assert( 0 === $mismatch['total'], 'Format broadened the selected media group.' );
	$pdf = $call( 'GET', 'items', array( 'category' => $portfolio, 'file_type' => 'document', 'formats' => array( 'application/pdf' ) ) )->get_data();
	fbks_org_assert( 3 === $pdf['total'], 'Document format filter failed.' );
	fbks_org_assert( 400 === $call( 'GET', 'items', array( 'formats' => array( 'image/%' ) ) )->get_status(), 'Wildcard MIME query was accepted.' );
	add_filter( 'rest_attachment_query', $restriction ); fbks_media_library_reset_visibility();
	$restricted_png = $call( 'GET', 'items', array( 'category' => $portfolio, 'formats' => array( 'image/png' ) ) )->get_data();
	fbks_org_assert( 0 === $restricted_png['total'], 'Format filter bypassed native visibility restrictions.' );
	remove_filter( 'rest_attachment_query', $restriction ); fbks_media_library_reset_visibility();
	$unchanged = $assign( array( $a ), 'category', array( $sports ) ); fbks_org_assert( 'unchanged' === $unchanged[0]['status'], 'Repeated add was not idempotent.' );
	fbks_org_assert( 400 === $call( 'POST', 'assignments', array( 'kind' => 'tag', 'operation' => 'add', 'term_ids' => array( $featured ), 'ids' => array_fill( 0, 101, $a ) ) )->get_status(), 'Oversized batch was accepted.' );
	$assign( array( $a ), 'category', array( $portfolio ), 'remove' );
	$unchanged = $assign( array( $a ), 'category', array( $portfolio ), 'remove' ); fbks_org_assert( 'unchanged' === $unchanged[0]['status'], 'Repeated targeted removal was not idempotent.' );
	fbks_org_assert( 5 === $count( 'category', $portfolio ) && is_object_in_term( $a, 'fbks_media_category', $sports ), 'Targeted removal lost inherited or unrelated membership.' );
	$grandchild = $create( 'category', 'Grandchild', $sports ); $assign( array( $c ), 'category', array( $grandchild ) );
	fbks_org_assert( 4 === $count( 'category', $sports ) && 5 === $count( 'category', $portfolio ), 'Grandchild union mismatch.' );
	$cycle = $call( 'PATCH', 'terms/' . $portfolio, array( 'kind' => 'category', 'name' => $prefix . '-Portfolio', 'parent' => $grandchild ) );
	fbks_org_assert( 400 === $cycle->get_status(), 'Hierarchy cycle was accepted.' );
	fbks_org_assert( 400 === $call( 'POST', 'terms', array( 'kind' => 'category', 'name' => 'Invalid', 'color' => 'red' ) )->get_status(), 'Invalid color accepted.' );
	fbks_org_assert( 400 === $call( 'POST', 'terms', array( 'kind' => 'tag', 'name' => 'Invalid', 'parent' => $portfolio ) )->get_status(), 'Hierarchical tag accepted.' );
	wp_update_post( array( 'ID' => $b, 'post_status' => 'trash' ) ); fbks_org_assert( 4 === $count( 'category', $portfolio ), 'Trashed file was counted.' );
	wp_update_post( array( 'ID' => $b, 'post_status' => 'inherit' ) ); fbks_org_assert( 5 === $count( 'category', $portfolio ), 'Restored file was not counted.' );
	wp_set_current_user( $user_id ); fbks_media_library_reset_visibility();
	fbks_org_assert( 1 === $count( 'category', $portfolio ) && 0 === $count( 'tag', $featured ), 'Restricted author counts leaked other media.' );
	$restricted = $call( 'GET', 'items', array( 'category' => $portfolio ) )->get_data(); fbks_org_assert( 1 === $restricted['total'] && $e === $restricted['items'][0]['id'], 'Restricted query total or membership leaked.' );
	fbks_org_assert( 403 === $call( 'POST', 'terms', array( 'kind' => 'tag', 'name' => 'Forbidden' ) )->get_status(), 'Author managed shared terms.' );
	$partial = $assign( array( $a, $e ), 'tag', array( $getty ) ); fbks_org_assert( 'failed' === $partial[0]['status'] && 'changed' === $partial[1]['status'], 'Per-item permissions failed.' );
	wp_set_current_user( $admin ); fbks_media_library_reset_visibility();
	fbks_org_assert( 404 === rest_do_request( new WP_REST_Request( 'GET', '/wp/v2/fbks_media_category' ) )->get_status(), 'Core REST taxonomy route exposed.' );
	$deleted = $call( 'DELETE', 'terms/' . $sports, array( 'kind' => 'category' ) ); fbks_org_assert( 200 === $deleted->get_status(), 'Category deletion failed.' );
	fbks_org_assert( $portfolio === (int) get_term( $grandchild, 'fbks_media_category' )->parent && get_post( $a ), 'Deletion did not preserve files or reparent children.' );
	fbks_org_assert( is_object_in_term( $c, 'fbks_media_category', $grandchild ), 'Deletion lost child relationships.' );
	wp_set_current_user( 0 ); fbks_org_assert( 403 === $call( 'GET', 'organization' )->get_status(), 'Anonymous organization access allowed.' );
	echo "Passed: native CRUD, colors, nested/unique counts, AND/OR format filtering and pagination, idempotent additive and targeted removal, trash/restore, restricted-author totals, per-item permission failures, hidden core routes, safe deletion/reparenting.\n";
} finally {
	wp_set_current_user( $admin );
	foreach ( $attachments as $id ) { wp_delete_attachment( $id, true ); }
	foreach ( array_reverse( $terms ) as $term ) { wp_delete_term( $term[0], $term[1] ); }
	if ( $user_id && ! is_wp_error( $user_id ) ) { wp_delete_user( $user_id ); }
	echo "Temporary fixtures cleaned up.\n";
}
