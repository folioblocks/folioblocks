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
		wp_enqueue_media();
		wp_enqueue_script( 'fbks-advanced-media', FBKS_PLUGIN_URL . $base . '.js', array_merge( $asset['dependencies'], array( 'media-editor' ) ), $asset['version'], true );
		wp_add_inline_script( 'fbks-advanced-media', 'window.fbksMediaWorkspace = ' . wp_json_encode( array( 'preferences' => fbks_media_library_workspace_preferences() ), JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT ) . ';', 'before' );
		wp_enqueue_style( 'fbks-advanced-media', FBKS_PLUGIN_URL . 'build/advanced-media-library/style-index' . ( is_rtl() ? '-rtl.css' : '.css' ), array( 'wp-components', 'media-views' ), $asset['version'] );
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
	if ( true !== fbks_media_library_permission_check() ) { return; }
	if ( get_option( 'fbks_gallery_filter_import', true ) ) {
		wp_add_inline_script( 'wp-block-editor', 'window.fbksGalleryFilterImport = true;', 'before' );
	}
	if ( ! get_option( 'fbks_use_advanced_editor_picker', false ) ) { return; }
	$base = 'build/advanced-media-library/editor-picker';
	if ( ! is_readable( FBKS_PLUGIN_DIR . $base . '.asset.php' ) ) { return; }
	$asset = require FBKS_PLUGIN_DIR . $base . '.asset.php';
	$rtl_suffix = is_rtl() ? '-rtl.css' : '.css';
	$paths = array( $base . '.js', 'build/advanced-media-library/style-index' . $rtl_suffix, $base . $rtl_suffix );
	foreach ( $paths as $path ) {
		if ( ! is_readable( FBKS_PLUGIN_DIR . $path ) ) { return; }
	}
	wp_enqueue_media();
	$handle = 'fbks-editor-media-picker-loader';
	$loader = 'includes/pro/js/media-picker-loader.js';
	wp_enqueue_script(
		$handle,
		FBKS_PLUGIN_URL . $loader,
		array_merge( $asset['dependencies'], array( 'wp-block-editor', 'wp-notices', 'media-editor' ) ),
		filemtime( FBKS_PLUGIN_DIR . $loader ),
		true
	);
	$urls = array_map( static function ( $path ) use ( $asset ) {
		return add_query_arg( 'ver', $asset['version'], FBKS_PLUGIN_URL . $path );
	}, $paths );
	wp_add_inline_script( $handle, 'window.fbksMediaPickerAssets = ' . wp_json_encode( array(
		'mimeTypes' => get_allowed_mime_types(),
		'script' => $urls[0],
		'styles' => array_slice( $urls, 1 ),
	), JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT ) . ';', 'before' );
	fbks_register_script_handle_translations( $handle );
} );
