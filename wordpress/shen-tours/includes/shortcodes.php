<?php
if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Every page shortcode prints the whole prepared page for this request: preloader, header, trip
 * slip, page body and footer. A detail slug with no page (an old or mistyped tour) gets the 404.
 */
add_action( 'init', function () {
	foreach ( array_keys( shen_pages() ) as $tag ) {
		add_shortcode( $tag, 'shen_render_page' );
	}
} );

function shen_render_page() {
	$lang = shen_lang();
	$key  = shen_current_key();
	if ( ! shen_fragment_file( $key, $lang ) ) {
		$key = '404';
	}
	return '<div class="shen">' . shen_fragment( $key, $lang ) . '</div>';
}

add_action( 'template_redirect', function () {
	if ( shen_is_page() && ! shen_sections_only() && ! shen_fragment_file( shen_current_key(), shen_lang() ) ) {
		status_header( 404 );
		nocache_headers();
	}
} );
