<?php
/** Access policy for the Advanced Media Library. */
if ( ! defined( 'ABSPATH' ) ) { exit; }

function fbks_can_use_advanced_media_library() {
	// The modular DataViews build uses wp-theme and the WordPress 7.0 private API registry.
	global $wp_version;
	return version_compare( $wp_version, '7.0', '>=' ) &&
		function_exists( 'fbks_fs' ) && fbks_fs()->can_use_premium_code__premium_only() &&
		( fbks_fs()->is_plan( 'business' ) || fbks_fs()->is_plan( 'agency' ) );
}

function fbks_media_library_enabled() {
	return (bool) get_option( 'fbks_enable_advanced_media_library', true );
}

function fbks_media_library_permission_check() {
	if ( ! empty( $GLOBALS['fbks_media_library_taxonomy_conflict'] ) ) {
		return new WP_Error( 'fbks_media_library_conflict', __( 'A media organization taxonomy is already registered by another component.', 'folioblocks' ), array( 'status' => 409 ) );
	}
	if ( ! fbks_media_library_enabled() || ! fbks_can_use_advanced_media_library() || ! current_user_can( 'upload_files' ) ) {
		return new WP_Error( 'fbks_media_library_forbidden', __( 'You cannot access the Advanced Media Library.', 'folioblocks' ), array( 'status' => 403 ) );
	}
	return true;
}
