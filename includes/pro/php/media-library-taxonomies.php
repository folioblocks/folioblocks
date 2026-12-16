<?php
/** Native virtual organization. No attachment paths or URLs are changed. */
if ( ! defined( 'ABSPATH' ) ) { exit; }

function fbks_media_library_taxonomy( $kind ) {
	return 'category' === $kind ? 'fbks_media_category' : 'fbks_media_tag';
}

add_action( 'init', function () {
	foreach ( array( 'category', 'tag' ) as $kind ) {
		$taxonomy = fbks_media_library_taxonomy( $kind );
		if ( taxonomy_exists( $taxonomy ) ) { $GLOBALS['fbks_media_library_taxonomy_conflict'] = true; continue; }
		register_taxonomy( $taxonomy, array( 'attachment' ), array(
			'label' => 'category' === $kind ? __( 'Media categories', 'folioblocks' ) : __( 'Media tags', 'folioblocks' ),
			'hierarchical' => 'category' === $kind,
			'public' => false, 'publicly_queryable' => false, 'show_ui' => false,
			'show_in_rest' => false, 'show_in_nav_menus' => false,
			'rewrite' => false, 'query_var' => false, 'meta_box_cb' => false,
			'update_count_callback' => '_update_generic_term_count',
			'capabilities' => array(
				'manage_terms' => 'fbks_manage_media_terms',
				'edit_terms' => 'fbks_manage_media_terms',
				'delete_terms' => 'fbks_manage_media_terms',
				'assign_terms' => 'fbks_assign_media_terms',
			),
		) );
	}
	register_term_meta( 'fbks_media_category', 'fbks_folder_color', array(
		'type' => 'string', 'single' => true, 'show_in_rest' => false,
		'sanitize_callback' => 'sanitize_hex_color',
		'auth_callback' => function () { return current_user_can( 'fbks_manage_media_terms' ); },
	) );
} );

function fbks_map_media_term_caps( $caps, $cap ) {
	if ( ! in_array( $cap, array( 'fbks_manage_media_terms', 'fbks_assign_media_terms' ), true ) ) { return $caps; }
	if ( ! fbks_media_library_enabled() || ! fbks_can_use_advanced_media_library() ) { return array( 'do_not_allow' ); }
	return array( 'fbks_manage_media_terms' === $cap ? 'manage_categories' : 'upload_files' );
}
add_filter( 'map_meta_cap', 'fbks_map_media_term_caps', 10, 2 );
