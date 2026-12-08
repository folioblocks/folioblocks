<?php
/** Deletion regression: temporary attachment records only; no uploaded files. */
if ( 'cli' !== PHP_SAPI ) { exit; }
require dirname( __DIR__, 5 ) . '/wp-load.php';
if ( ! defined( 'FBKS_ADVANCED_MEDIA_LIBRARY_PREVIEW' ) ) { define( 'FBKS_ADVANCED_MEDIA_LIBRARY_PREVIEW', true ); }
function fbks_delete_assert( $condition, $message ) { if ( ! $condition ) { throw new RuntimeException( $message ); } }
$admins = get_users( array( 'role' => 'administrator', 'number' => 1, 'fields' => 'ID' ) );
fbks_delete_assert( ! empty( $admins ), 'Administrator required.' );
$admin = (int) $admins[0]; wp_set_current_user( $admin );
fbks_delete_assert( fbks_can_use_advanced_media_library(), 'Business/Agency access required.' );
$server = rest_get_server();
$call = function ( $method, $path, $params = array() ) use ( $server ) {
	$request = new WP_REST_Request( $method, '/folioblocks/v1/media-library/' . $path );
	foreach ( $params as $key => $value ) { $request->set_param( $key, $value ); }
	return $server->dispatch( $request );
};
$ids = array(); $term_id = 0;
try {
	$term = wp_insert_term( 'fbks-delete-test-' . wp_generate_password( 10, false, false ), 'fbks_media_category' );
	fbks_delete_assert( ! is_wp_error( $term ), 'Fixture term failed.' ); $term_id = (int) $term['term_id'];
	foreach ( array( false, true ) as $can_trash ) {
		$id = wp_insert_attachment( array( 'post_title' => 'Deletion fixture', 'post_author' => $admin, 'post_status' => 'inherit', 'post_mime_type' => 'image/jpeg' ), false, 0, true );
		fbks_delete_assert( ! is_wp_error( $id ), 'Fixture attachment failed.' ); $ids[] = $id;
		wp_add_object_terms( $id, array( $term_id ), 'fbks_media_category' );
		$mode = function ( $supported, $post ) use ( $id, $can_trash ) { return $post && $post->ID === $id ? $can_trash : $supported; };
		add_filter( 'rest_attachment_trashable', $mode, 10, 2 );
		try {
			$data = $call( 'GET', 'items', array( 'category' => $term_id ) )->get_data();
			fbks_delete_assert( true === $data['items'][0]['fbks_can_delete'] && $can_trash === $data['items'][0]['fbks_can_trash'], 'Deletion affordance does not match native policy.' );
			wp_set_current_user( 0 );
			fbks_delete_assert( 403 === $call( 'DELETE', 'items/' . $id, array( 'force' => ! $can_trash ) )->get_status(), 'Anonymous deletion allowed.' );
			wp_set_current_user( $admin );
			$deny = function ( $caps, $cap, $user_id, $args ) use ( $id ) { return 'delete_post' === $cap && (int) $args[0] === $id ? array( 'do_not_allow' ) : $caps; };
			add_filter( 'map_meta_cap', $deny, PHP_INT_MAX, 4 );
			try {
				fbks_delete_assert( 403 === $call( 'DELETE', 'items/' . $id, array( 'force' => ! $can_trash ) )->get_status(), 'Object delete capability bypassed.' );
				$data = $call( 'GET', 'items', array( 'category' => $term_id ) )->get_data();
				fbks_delete_assert( false === $data['items'][0]['fbks_can_delete'], 'Forbidden deletion offered in item metadata.' );
			} finally { remove_filter( 'map_meta_cap', $deny, PHP_INT_MAX ); }
			fbks_delete_assert( 409 === $call( 'DELETE', 'items/' . $id, array( 'force' => $can_trash ) )->get_status() && get_post( $id ), 'Mismatched confirmation mode was accepted.' );
			$response = $call( 'DELETE', 'items/' . $id, array( 'force' => ! $can_trash ) );
			fbks_delete_assert( 200 === $response->get_status(), 'Native deletion failed: ' . wp_json_encode( $response->get_data() ) );
			fbks_delete_assert( $can_trash ? 'trash' === get_post_status( $id ) : null === get_post( $id ), 'Incorrect native deletion outcome.' );
			fbks_delete_assert( 0 === $call( 'GET', 'items', array( 'category' => $term_id ) )->get_data()['total'], 'Deleted media still listed.' );
			foreach ( $call( 'GET', 'organization' )->get_data()['categories'] as $entry ) {
				if ( $entry['id'] === $term_id ) { fbks_delete_assert( 0 === $entry['count'], 'Deleted media still counted.' ); }
			}
		} finally {
			remove_filter( 'rest_attachment_trashable', $mode );
			if ( get_post( $id ) ) { wp_delete_attachment( $id, true ); }
		}
	}
	echo "Passed: native trash/permanent modes, confirmation mismatch, anonymous and object-capability denial, item affordances, refreshed results/counts.\n";
} finally {
	wp_set_current_user( $admin );
	foreach ( $ids as $id ) { if ( get_post( $id ) ) { wp_delete_attachment( $id, true ); } }
	if ( $term_id ) { wp_delete_term( $term_id, 'fbks_media_category' ); }
	echo "Temporary fixtures cleaned up; no uploaded files were used.\n";
}
