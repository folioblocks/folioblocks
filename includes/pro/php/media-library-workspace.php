<?php
/** Per-user, per-site presentation preferences; query and selection are never stored. */
if ( ! defined( 'ABSPATH' ) ) { exit; }

function fbks_media_library_workspace_key() { return '_fbks_media_workspace_' . get_current_blog_id(); }

function fbks_media_library_workspace_schema() {
	$layout = array( 'type' => 'object', 'additionalProperties' => false, 'properties' => array(
		'mediaFit' => array( 'type' => 'string', 'enum' => array( 'contain', 'cover' ) ),
		'previewSize' => array( 'type' => 'integer', 'enum' => array( 120, 170, 230, 290, 350, 430 ) ),
		'density' => array( 'type' => 'string', 'enum' => array( 'compact', 'balanced', 'comfortable' ) ),
		'aspectRatio' => array( 'type' => 'string', 'enum' => array( '1/1', '4/3', '3/4', '3/2', '2/3', '16/9', '9/16' ) ),
	) );
	return array( 'type' => 'object', 'additionalProperties' => false, 'required' => array( 'version', 'type', 'perPage', 'sort', 'layouts', 'fields', 'collapsed' ), 'properties' => array(
		'version' => array( 'type' => 'integer', 'enum' => array( 1 ) ),
		'type' => array( 'type' => 'string', 'enum' => array( 'grid', 'table' ) ),
		'perPage' => array( 'type' => 'integer', 'enum' => array( 10, 20, 50, 100 ) ),
		'sort' => array( 'type' => 'object', 'additionalProperties' => false, 'required' => array( 'field', 'direction' ), 'properties' => array(
			'field' => array( 'type' => 'string', 'enum' => array( 'date', 'title' ) ), 'direction' => array( 'type' => 'string', 'enum' => array( 'asc', 'desc' ) ),
		) ),
		'layouts' => array( 'type' => 'object', 'additionalProperties' => false, 'required' => array( 'grid', 'table' ), 'properties' => array( 'grid' => $layout, 'table' => $layout ) ),
		'showTitle' => array( 'type' => 'boolean' ),
		'fields' => array( 'type' => 'array', 'maxItems' => 7, 'uniqueItems' => true, 'items' => array( 'type' => 'string', 'enum' => array( 'mime_type', 'date', 'fbks_categories', 'fbks_tags', 'format', 'rating', 'color_class' ) ) ),
		'collapsed' => array( 'type' => 'array', 'maxItems' => 2000, 'uniqueItems' => true, 'items' => array( 'type' => 'integer', 'minimum' => 1, 'maximum' => 9007199254740991 ) ),
	) );
}

function fbks_media_library_workspace_preferences() {
	$value = get_user_meta( get_current_user_id(), fbks_media_library_workspace_key(), true );
	if ( is_array( $value ) && 40 === ( $value['perPage'] ?? null ) ) { $value['perPage'] = 50; }
	return true === rest_validate_value_from_schema( $value, fbks_media_library_workspace_schema() ) ? $value : null;
}

function fbks_media_library_save_workspace( $request ) {
	$permission = fbks_media_library_permission_check();
	if ( true !== $permission ) { return $permission; }
	$value = $request['preferences'];
	$valid = rest_validate_value_from_schema( $value, fbks_media_library_workspace_schema() );
	if ( is_wp_error( $valid ) ) { $valid->add_data( array( 'status' => 400 ) ); return $valid; }
	$key = fbks_media_library_workspace_key();
	$user = get_current_user_id();
	if ( get_user_meta( $user, $key, true ) !== $value && ! update_user_meta( $user, $key, $value ) ) {
		return new WP_Error( 'fbks_workspace_save_failed', __( 'Could not save workspace preferences.', 'folioblocks' ), array( 'status' => 500 ) );
	}
	return rest_ensure_response( array( 'saved' => true ) );
}
