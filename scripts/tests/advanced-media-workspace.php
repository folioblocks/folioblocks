<?php
/** Integration fixtures: writes only temporary users and their workspace preferences. */
if ( 'cli' !== PHP_SAPI ) { exit; }
require dirname( __DIR__, 5 ) . '/wp-load.php';
require_once ABSPATH . 'wp-admin/includes/user.php';
function fbks_workspace_assert( $value, $message ) { if ( ! $value ) { throw new RuntimeException( $message ); } }
$server = rest_get_server();
$users = array();
$call = function ( $preferences, $extra = array() ) use ( $server ) {
	$request = new WP_REST_Request( 'POST', '/folioblocks/v1/media-library/workspace' );
	$request->set_param( 'preferences', $preferences );
	foreach ( $extra as $key => $value ) { $request->set_param( $key, $value ); }
	return $server->dispatch( $request );
};
$preferences = array( 'version' => 1, 'type' => 'table', 'perPage' => 20, 'sort' => array( 'field' => 'title', 'direction' => 'asc' ), 'layouts' => array( 'grid' => array( 'mediaFit' => 'cover', 'previewSize' => 350 ), 'table' => array( 'density' => 'compact' ) ), 'fields' => array( 'date' ), 'collapsed' => array( 10, 20 ) );
try {
	foreach ( array( 'author', 'author', 'subscriber' ) as $role ) {
		$id = wp_insert_user( array( 'user_login' => 'fbks-workspace-' . wp_generate_password( 12, false, false ), 'user_pass' => wp_generate_password( 30 ), 'role' => $role ) );
		fbks_workspace_assert( ! is_wp_error( $id ), 'Fixture user creation failed.' ); $users[] = $id;
	}
	wp_set_current_user( $users[0] );
	fbks_workspace_assert( true === fbks_media_library_permission_check(), 'Business/Agency preview access is required.' );
	fbks_workspace_assert( null === fbks_media_library_workspace_preferences(), 'New users should have no saved preferences.' );
	fbks_workspace_assert( 200 === $call( $preferences, array( 'user_id' => $users[1] ) )->get_status(), 'Preference save failed.' );
	fbks_workspace_assert( $preferences === fbks_media_library_workspace_preferences(), 'Saved preferences did not round-trip.' );
	fbks_workspace_assert( 200 === $call( $preferences )->get_status(), 'An unchanged save should succeed.' );
	fbks_workspace_assert( '' === get_user_meta( $users[1], fbks_media_library_workspace_key(), true ), 'Caller changed another user’s preferences.' );
	fbks_workspace_assert( '_fbks_media_workspace_' . get_current_blog_id() === fbks_media_library_workspace_key(), 'Preference storage must be scoped by site.' );
	foreach ( array( array_merge( $preferences, array( 'version' => 2 ) ), array_merge( $preferences, array( 'selection' => array( 9 ) ) ), array_merge( $preferences, array( 'perPage' => 500 ) ), array_merge( $preferences, array( 'collapsed' => array( -1 ) ) ), array() ) as $invalid ) {
		fbks_workspace_assert( 400 === $call( $invalid )->get_status(), 'Invalid preferences were accepted.' );
	}
	fbks_workspace_assert( $preferences === fbks_media_library_workspace_preferences(), 'Invalid input changed saved preferences.' );
	wp_set_current_user( $users[1] );
	fbks_workspace_assert( null === fbks_media_library_workspace_preferences(), 'Preferences leaked between users.' );
	update_user_meta( $users[1], fbks_media_library_workspace_key(), array( 'version' => 99 ) );
	fbks_workspace_assert( null === fbks_media_library_workspace_preferences(), 'Unsupported stored versions must fall back.' );
	wp_set_current_user( $users[2] );
	fbks_workspace_assert( 403 === $call( $preferences )->get_status(), 'Subscriber preference writes must be denied.' );
	wp_set_current_user( 0 );
	fbks_workspace_assert( 403 === $call( $preferences )->get_status(), 'Anonymous preference writes must be denied.' );
	echo "Passed: preference round-trip, idempotency, user/site isolation, malformed/version/selection rejection and access checks.\n";
} finally {
	wp_set_current_user( 0 );
	foreach ( $users as $id ) { wp_delete_user( $id ); }
	echo "Temporary users and preferences cleaned up.\n";
}
