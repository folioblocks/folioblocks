<?php
/** Standalone palette fixtures; no site settings or theme changes. */
define( 'ABSPATH', __DIR__ );
$settings = array(); $legacy = false;
function wp_get_global_settings( $path ) { global $settings; return $settings; }
function get_theme_support( $feature ) { global $legacy; return $legacy; }
function sanitize_title( $value ) { return strtolower( preg_replace( '/[^a-zA-Z0-9-]/', '', $value ) ); }
function sanitize_text_field( $value ) { return strip_tags( $value ); }
require dirname( __DIR__, 2 ) . '/includes/pro/php/media-library-palette.php';
function palette_check( $condition, $message ) { if ( ! $condition ) { throw new RuntimeException( $message ); } }
$settings = array(
	'default' => array( array( 'slug' => 'black', 'name' => 'Core black', 'color' => '#000000' ) ),
	'theme' => array( array( 'slug' => 'brand', 'name' => 'Brand', 'color' => '#123456' ), array( 'slug' => 'reference', 'name' => 'Reference', 'color' => 'var(--wp--preset--color-black)' ) ),
	'custom' => array( array( 'slug' => 'brand', 'name' => 'User brand', 'color' => '#abcdef' ), array( 'slug' => 'personal', 'name' => 'Personal', 'color' => 'rgb(1, 2, 3)' ) ),
);
$palette = fbks_media_library_folder_palette();
palette_check( 3 === count( $palette ), 'Core defaults were added or custom override duplicated.' );
palette_check( '#abcdef' === $palette[0]['color'] && 'User brand' === $palette[0]['name'], 'User override did not win.' );
palette_check( '#000000' === $palette[1]['color'], 'Preset reference was not resolved.' );
$settings = array( array( 'slug' => 'flat', 'name' => 'Flat', 'color' => '#abc' ) );
palette_check( '#abc' === fbks_media_library_folder_palette()[0]['color'], 'Flat palette not supported.' );
$settings = array( 'default' => array( array( 'slug' => 'black', 'color' => '#000' ) ) );
palette_check( array() === fbks_media_library_folder_palette(), 'Default-only theme should use the app fallback.' );
$legacy = array( array( array( 'slug' => 'classic', 'name' => 'Classic', 'color' => '#345678' ) ) );
palette_check( 'Classic' === fbks_media_library_folder_palette()[0]['name'], 'Classic theme palette missing.' );
$settings = array( 'theme' => array( array( 'slug' => 'a', 'color' => 'var:preset|color|b' ), array( 'slug' => 'b', 'color' => 'var(--wp--preset--color-a)' ) ) );
palette_check( array() === fbks_media_library_folder_palette(), 'Cyclic references were not rejected.' );
echo "Passed: theme/custom precedence, default references, flat and classic palettes, fallback, cyclic reference safety.\n";
