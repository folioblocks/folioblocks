<?php
/** Assets for Media > Advanced and the opt-in editor picker. */
if ( ! defined( 'ABSPATH' ) ) { exit; }

add_action( 'admin_menu', function () {
	if ( ! fbks_media_library_enabled() || ! fbks_can_use_advanced_media_library() ) { return; }
	$hook = add_media_page( __( 'Advanced Media Library', 'folioblocks' ), __( 'Advanced', 'folioblocks' ), 'upload_files', 'fbks-advanced-media', 'fbks_render_advanced_media_library', 1 );
	add_action( 'admin_enqueue_scripts', function ( $screen ) use ( $hook ) {
		if ( $screen !== $hook || true !== fbks_media_library_permission_check() ) { return; }
		$base = 'build/advanced-media-library/index';
		if ( ! file_exists( FBKS_PLUGIN_DIR . $base . '.asset.php' ) ) { return; }
		$asset = require FBKS_PLUGIN_DIR . $base . '.asset.php';
		wp_enqueue_script( 'fbks-advanced-media', FBKS_PLUGIN_URL . $base . '.js', $asset['dependencies'], $asset['version'], true );
		wp_add_inline_script( 'fbks-advanced-media', 'window.fbksMediaWorkspace = ' . wp_json_encode( array( 'preferences' => fbks_media_library_workspace_preferences() ), JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT ) . ';', 'before' );
		wp_enqueue_style( 'fbks-advanced-media', FBKS_PLUGIN_URL . 'build/advanced-media-library/style-index' . ( is_rtl() ? '-rtl.css' : '.css' ), array( 'wp-components' ), $asset['version'] );
		fbks_register_script_handle_translations( 'fbks-advanced-media' );
	} );
} );

function fbks_render_advanced_media_library() {
	if ( true !== fbks_media_library_permission_check() ) {
		wp_die( esc_html__( 'You cannot access the Advanced Media Library.', 'folioblocks' ), '', array( 'response' => 403 ) );
	}
	echo '<div class="wrap" id="fbks-advanced-media"></div>';
}

add_action( 'enqueue_block_editor_assets', function () {
	if ( ! get_option( 'fbks_use_advanced_editor_picker', false ) || true !== fbks_media_library_permission_check() ) { return; }
	$base = 'build/advanced-media-library/editor-picker';
	if ( ! is_readable( FBKS_PLUGIN_DIR . $base . '.asset.php' ) ) { return; }
	$asset = require FBKS_PLUGIN_DIR . $base . '.asset.php';
	wp_enqueue_script( 'fbks-editor-media-picker', FBKS_PLUGIN_URL . $base . '.js', $asset['dependencies'], $asset['version'], true );
	$style = 'build/advanced-media-library/style-index' . ( is_rtl() ? '-rtl.css' : '.css' );
	wp_enqueue_style( 'fbks-editor-media-picker-dataviews', FBKS_PLUGIN_URL . $style, array( 'wp-components' ), $asset['version'] );
	wp_enqueue_style( 'fbks-editor-media-picker', FBKS_PLUGIN_URL . $base . ( is_rtl() ? '-rtl.css' : '.css' ), array( 'fbks-editor-media-picker-dataviews' ), $asset['version'] );
	fbks_register_script_handle_translations( 'fbks-editor-media-picker' );
} );
