<?php
/** Read theme/user presets without loading an editor or changing saved folder colors. */
if ( ! defined( 'ABSPATH' ) ) { exit; }

function fbks_media_library_folder_palette() {
	$palette = wp_get_global_settings( array( 'color', 'palette' ) );
	$palette = is_array( $palette ) ? $palette : array();
	$flat = isset( $palette[0] );
	$theme = isset( $palette['theme'] ) && is_array( $palette['theme'] ) ? $palette['theme'] : array();
	$custom = isset( $palette['custom'] ) && is_array( $palette['custom'] ) ? $palette['custom'] : array();
	$candidates = $flat ? $palette : array_merge( $theme, $custom );
	if ( ! $candidates ) {
		$legacy = get_theme_support( 'editor-color-palette' );
		$candidates = is_array( $legacy ) && isset( $legacy[0] ) && is_array( $legacy[0] ) ? $legacy[0] : array();
	}
	// References can target defaults, but defaults are not added as extra swatches.
	$defaults = isset( $palette['default'] ) && is_array( $palette['default'] ) ? $palette['default'] : array();
	$lookup = array();
	foreach ( array_merge( $defaults, $theme, $custom, $candidates ) as $entry ) {
		if ( is_array( $entry ) && isset( $entry['slug'], $entry['color'] ) && is_string( $entry['slug'] ) && is_string( $entry['color'] ) ) { $lookup[ sanitize_title( $entry['slug'] ) ] = $entry['color']; }
	}
	$resolve = function ( $color, $seen = array() ) use ( &$resolve, $lookup ) {
		$color = trim( $color );
		if ( preg_match( '/^var:preset\|color\|([a-z0-9-]+)$/i', $color, $match ) || preg_match( '/^var\(\s*--wp--preset--color-([a-z0-9-]+)\s*\)$/i', $color, $match ) ) {
			$slug = $match[1];
			if ( isset( $seen[ $slug ] ) || ! isset( $lookup[ $slug ] ) || count( $seen ) >= 64 ) { return ''; }
			$seen[ $slug ] = true;
			return $resolve( $lookup[ $slug ], $seen );
		}
		return $color;
	};
	$result = array();
	foreach ( $candidates as $index => $entry ) {
		if ( ! is_array( $entry ) || ! isset( $entry['color'] ) || ! is_string( $entry['color'] ) ) { continue; }
		$color = $resolve( $entry['color'] );
		if ( '' === $color ) { continue; }
		$slug = isset( $entry['slug'] ) && is_string( $entry['slug'] ) ? sanitize_title( $entry['slug'] ) : '';
		$key = $slug ?: 'folder-color-' . $index;
		// Later custom entries override an identically named theme preset.
		$result[ $key ] = array( 'slug' => $key, 'name' => isset( $entry['name'] ) && is_string( $entry['name'] ) ? sanitize_text_field( $entry['name'] ) : '', 'color' => sanitize_text_field( $color ) );
	}
	return array_values( $result );
}
