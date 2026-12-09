<?php
if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Page shortcodes and the site path each one serves. Pages in WordPress use the same slugs as the
 * static site (/tours/, /airport-transfers/ …; Polish ones under /pl/), so every link in the
 * prepared pages works as it is. Types with a detail route serve /<path>/<slug>/ too.
 */
function shen_pages() {
	return array(
		'shen_home'         => array( 'path' => 'home' ),
		'shen_tours'        => array( 'path' => 'tours', 'detail' => true ),
		'shen_transfers'    => array( 'path' => 'airport-transfers' ),
		'shen_destinations' => array( 'path' => 'destinations', 'detail' => true ),
		'shen_daytrips'     => array( 'path' => 'day-trips', 'detail' => true ),
		'shen_plan'         => array( 'path' => 'plan-my-trip' ),
		'shen_book'         => array( 'path' => 'book' ),
		'shen_travel_info'  => array( 'path' => 'travel-info' ),
		'shen_guides'       => array( 'path' => 'guides', 'detail' => true ),
		'shen_about'        => array( 'path' => 'about' ),
		'shen_reviews'      => array( 'path' => 'reviews' ),
		'shen_contact'      => array( 'path' => 'contact' ),
		'shen_terms'        => array( 'path' => 'payment-terms' ),
		'shen_privacy'      => array( 'path' => 'privacy-policy' ),
		'shen_tos'          => array( 'path' => 'terms-of-service' ),
		'shen_404'          => array( 'path' => '404' ),
	);
}

/** Path of the current request below the site's home, without slashes ("pl/tours/ella-x"). */
function shen_request_path() {
	$home = trim( (string) wp_parse_url( home_url( '/' ), PHP_URL_PATH ), '/' );
	$path = trim( (string) wp_parse_url( isset( $_SERVER['REQUEST_URI'] ) ? wp_unslash( $_SERVER['REQUEST_URI'] ) : '', PHP_URL_PATH ), '/' );
	if ( '' !== $home && 0 === strpos( $path, $home ) ) {
		$path = trim( substr( $path, strlen( $home ) ), '/' );
	}
	return $path;
}

/** Language from the address: anything under /pl/ is Polish. */
function shen_lang() {
	$p = shen_request_path();
	return ( 'pl' === $p || 0 === strpos( $p, 'pl/' ) ) ? 'pl' : 'en';
}

/** Does the current singular page use a Shen shortcode (in its content or its Elementor data)? */
function shen_is_page() {
	static $is = null;
	if ( null !== $is ) {
		return $is;
	}
	$is = false;
	if ( ! is_singular() ) {
		return $is;
	}
	$id   = get_queried_object_id();
	$text = (string) get_post_field( 'post_content', $id ) . (string) get_post_meta( $id, '_elementor_data', true );
	$is   = false !== strpos( $text, '[shen_' );
	return $is;
}

/** Detail routes: /(pl/)?tours/<slug>/ → the "tours" page with shen_slug set. */
add_filter( 'query_vars', function ( $vars ) {
	$vars[] = 'shen_slug';
	return $vars;
} );
add_action( 'init', 'shen_rewrite_rules' );
function shen_rewrite_rules() {
	foreach ( shen_pages() as $page ) {
		if ( empty( $page['detail'] ) ) {
			continue;
		}
		$p = preg_quote( $page['path'], '#' );
		add_rewrite_rule( '^pl/' . $p . '/([^/]+)/?$', 'index.php?pagename=pl/' . $page['path'] . '&shen_slug=$matches[1]', 'top' );
		add_rewrite_rule( '^' . $p . '/([^/]+)/?$', 'index.php?pagename=' . $page['path'] . '&shen_slug=$matches[1]', 'top' );
	}
}
function shen_activate() {
	shen_rewrite_rules();
	flush_rewrite_rules();
}

/** Assets: the built CSS and the JS entry (an ES module), only on Shen pages. */
add_action( 'wp_enqueue_scripts', 'shen_enqueue' );
function shen_enqueue() {
	if ( ! shen_is_page() ) {
		return;
	}
	$file = SHEN_DIR . 'assets/dist/entry.json';
	if ( ! file_exists( $file ) ) {
		return;
	}
	$entry = json_decode( (string) file_get_contents( $file ), true );
	wp_enqueue_style( 'shen-fonts', 'https://fonts.googleapis.com/css2?family=Big+Shoulders+Display:wght@800;900&family=Big+Shoulders+Text:wght@500;700&family=Kalam:wght@400;700&family=Schibsted+Grotesk:wght@400;500;600&display=swap', array(), null );
	foreach ( (array) $entry['css'] as $i => $css ) {
		wp_enqueue_style( 'shen-' . $i, SHEN_URL . 'assets/dist/' . $css, array(), SHEN_VERSION );
	}
	wp_enqueue_script_module( 'shen-main', SHEN_URL . 'assets/dist/' . $entry['js'], array(), SHEN_VERSION );
}

/**
 * Theme and block styles are unlayered, so they beat the site's layered CSS (buttons, links).
 * Shen pages run on Elementor Canvas and need none of them.
 */
add_action( 'wp_enqueue_scripts', function () {
	if ( ! shen_is_page() ) {
		return;
	}
	foreach ( wp_styles()->queue as $h ) {
		if ( 0 === strpos( $h, 'hello-elementor' ) || in_array( $h, array( 'wp-block-library', 'global-styles', 'classic-theme-styles', 'wp-block-library-theme' ), true ) ) {
			wp_dequeue_style( $h );
		}
	}
}, 100 );

/** <head>: the page's critical inline style and curtain script, and where the media pack lives. */
add_action( 'wp_head', 'shen_head', 1 );
function shen_head() {
	if ( ! shen_is_page() ) {
		return;
	}
	$media = untrailingslashit( (string) get_option( 'shen_media_url', '' ) );
	echo '<script>window.SHEN_MEDIA=' . wp_json_encode( $media ? $media : SHEN_URL . 'media' ) . ';</script>' . "\n";
	$head_key = shen_fragment_file( shen_current_key(), shen_lang(), true ) ? shen_current_key() : 'home';
	echo shen_fragment( $head_key, shen_lang(), true ); // phpcs:ignore WordPress.Security.EscapeOutput -- prepared at build time
	// Elementor's wrappers add padding around the shortcode; Shen pages run edge to edge.
	echo '<style>.shen-page .elementor-widget-shortcode .elementor-widget-container,.shen-page .e-con,.shen-page .elementor-section .elementor-container{padding:0!important;max-width:none!important;gap:0!important}.shen-page .elementor-shortcode{display:contents}</style>' . "\n";
}

// Elementor's default Roboto fonts are unused on Shen pages.
add_filter( 'elementor/frontend/print_google_fonts', function ( $print ) {
	return shen_is_page() ? false : $print;
} );

add_filter( 'body_class', function ( $classes ) {
	if ( shen_is_page() ) {
		$classes[] = 'shen-page';
	}
	return $classes;
} );

add_filter( 'language_attributes', function ( $out ) {
	if ( shen_is_page() && 'pl' === shen_lang() ) {
		$out = preg_replace( '/lang="[^"]*"/', 'lang="pl"', $out );
	}
	return $out;
} );
