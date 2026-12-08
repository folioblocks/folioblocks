<?php
/** Standalone access matrix; no WordPress database or license writes. */
define( 'ABSPATH', __DIR__ );
if ( ! in_array( '--disabled', $argv, true ) ) { define( 'FBKS_ADVANCED_MEDIA_LIBRARY_PREVIEW', true ); }
function __( $text, $domain = '' ) { return $text; }
class WP_Error { public function __construct( $code, $message, $data ) {} }
$license = new class {
	public $premium = false;
	public $plan = 'free';
	function can_use_premium_code__premium_only() { return $this->premium; }
	function is_plan( $plan ) { return $this->plan === $plan; }
};
function fbks_fs() { global $license; return $license; }
function current_user_can( $cap ) { global $upload; return $upload && 'upload_files' === $cap; }
require dirname( __DIR__, 2 ) . '/includes/pro/php/media-library-access.php';
foreach ( array( 'free', 'starter', 'personal', 'business', 'agency' ) as $plan ) {
	foreach ( array( false, true ) as $premium ) {
		foreach ( array( false, true ) as $upload ) {
			$license->plan = $plan;
			$license->premium = $premium;
			$expected = $premium && in_array( $plan, array( 'business', 'agency' ), true );
			if ( $expected !== fbks_can_use_advanced_media_library() || ( $expected && $upload && fbks_media_library_preview_enabled() ) !== ( true === fbks_media_library_permission_check() ) ) {
				throw new RuntimeException( 'Access policy mismatch.' );
			}
		}
	}
}
echo "Passed: premium/plan/upload capability matrix; preview " . ( fbks_media_library_preview_enabled() ? 'enabled' : 'disabled' ) . ".\n";
