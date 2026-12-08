<?php
/** Read-only integration check against the local WordPress installation. */
if ( 'cli' !== PHP_SAPI ) { exit; }
require dirname( __DIR__, 5 ) . '/wp-load.php';
if ( ! defined( 'FBKS_ADVANCED_MEDIA_LIBRARY_PREVIEW' ) ) { define( 'FBKS_ADVANCED_MEDIA_LIBRARY_PREVIEW', true ); }

function fbks_media_check( $condition, $message ) {
	if ( ! $condition ) { throw new RuntimeException( $message ); }
}
fbks_media_check( function_exists( 'fbks_media_library_preview_items' ), 'Premium module is not loaded.' );
$server = rest_get_server();
$make_request = function ( $params = array() ) use ( $server ) {
	$request = new WP_REST_Request( 'GET', '/folioblocks/v1/media-library/items' );
	foreach ( $params as $key => $value ) { $request->set_param( $key, $value ); }
	return $server->dispatch( $request );
};
wp_set_current_user( 0 );
fbks_media_check( 403 === $make_request()->get_status(), 'Anonymous request was not blocked.' );
$admins = get_users( array( 'role' => 'administrator', 'number' => 1, 'fields' => 'ID' ) );
fbks_media_check( ! empty( $admins ), 'No administrator available for the integration check.' );
wp_set_current_user( $admins[0] );
fbks_media_check( fbks_can_use_advanced_media_library(), 'Business/Agency entitlement is needed for this integration check.' );

foreach ( array( 'all', 'image', 'video', 'audio', 'document' ) as $type ) {
	$response = $make_request( array( 'file_type' => $type, 'per_page' => 2 ) );
	fbks_media_check( 200 === $response->get_status(), 'Read failed for file type: ' . $type );
	$data = $response->get_data();
	fbks_media_check( count( $data['items'] ) <= 2 && $data['total'] >= count( $data['items'] ), 'Pagination bounds failed.' );
	foreach ( $data['items'] as $item ) {
		fbks_media_check( current_user_can( 'edit_post', $item['id'] ), 'Unexpected uneditable attachment in edit-context results.' );
		if ( in_array( $type, array( 'image', 'video', 'audio' ), true ) ) {
			fbks_media_check( 0 === strpos( $item['mime_type'], $type . '/' ), 'MIME filter returned the wrong type.' );
		}
	}
}

$preview = $make_request( array( 'per_page' => 2 ) )->get_data();
$core = new WP_REST_Request( 'GET', '/wp/v2/media' );
foreach ( array( 'context' => 'edit', 'per_page' => 2, 'orderby' => 'date', 'order' => 'desc' ) as $key => $value ) { $core->set_param( $key, $value ); }
$native = rest_do_request( $core );
fbks_media_check( array_column( $preview['items'], 'id' ) === array_column( $native->get_data(), 'id' ), 'Preview differs from the native media query.' );
foreach ( array( array( 'per_page' => 101 ), array( 'page' => 0 ), array( 'orderby' => 'meta_value' ), array( 'file_type' => 'invalid' ) ) as $params ) {
	fbks_media_check( 400 === $make_request( $params )->get_status(), 'Invalid query was accepted.' );
}
// Requesting arbitrary core params must not expose trashed media or bypass edit context.
$injected = $make_request( array( 'per_page' => 2, 'context' => 'view', 'status' => 'trash' ) )->get_data();
fbks_media_check( array_column( $preview['items'], 'id' ) === array_column( $injected['items'], 'id' ), 'Unapproved core query parameters were forwarded.' );

$asset = require dirname( __DIR__, 2 ) . '/build/advanced-media-library/index.asset.php';
foreach ( $asset['dependencies'] as $handle ) {
	fbks_media_check( wp_script_is( $handle, 'registered' ), 'Unregistered script dependency: ' . $handle );
}
echo "Passed: anonymous denial, five file types, server pagination, core result parity, query validation, parameter allowlist, registered script dependencies. No media or settings changed.\n";
