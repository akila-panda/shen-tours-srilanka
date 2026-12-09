<?php
if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Homepage sections as their own shortcodes, for mixing with Elementor content. On a page with
 * sections but no page shortcode, the preloader, header and trip slip open the body and the footer
 * closes it, once.
 */
function shen_sections() {
	return array(
		'shen_hero_map'      => 'heromap',
		'shen_trust'         => 'trust',
		'shen_booking_board' => 'book',
		'shen_passport'      => 'tours',
		'shen_climb'         => 'climb',
		'shen_reel'          => 'reel',
		'shen_how'           => 'how',
		'shen_guide_team'    => 'guide2',
		'shen_before'        => 'before',
		'shen_faq'           => 'faq',
	);
}

/** True when the page uses section shortcodes and no page shortcode. */
function shen_sections_only() {
	static $only = null;
	if ( null !== $only ) {
		return $only;
	}
	$only = false;
	if ( ! is_singular() ) {
		return $only;
	}
	$id   = get_queried_object_id();
	$text = (string) get_post_field( 'post_content', $id ) . (string) get_post_meta( $id, '_elementor_data', true );
	$has_section = false;
	foreach ( array_keys( shen_sections() ) as $tag ) {
		$has_section = $has_section || false !== strpos( $text, '[' . $tag );
	}
	$has_page = false;
	foreach ( array_keys( shen_pages() ) as $tag ) {
		$has_page = $has_page || preg_match( '/\[' . preg_quote( $tag, '/' ) . '[\]\s]/', $text );
	}
	$only = $has_section && ! $has_page;
	return $only;
}

function shen_section_html( $name ) {
	$lang = shen_lang();
	$file = SHEN_DIR . 'fragments/' . $lang . '/_sections/' . $name . '.html';
	if ( ! file_exists( $file ) ) {
		return '';
	}
	return shen_fragment_text( (string) file_get_contents( $file ) );
}

add_action( 'init', function () {
	foreach ( shen_sections() as $tag => $name ) {
		add_shortcode(
			$tag,
			function () use ( $name ) {
				return '<div class="shen">' . shen_section_html( $name ) . '</div>';
			}
		);
	}
} );

add_action( 'wp_body_open', function () {
	if ( shen_sections_only() ) {
		echo '<div class="shen">' . shen_section_html( '_top' ) . '</div>'; // phpcs:ignore WordPress.Security.EscapeOutput -- prepared at build time
	}
} );
add_action( 'wp_footer', function () {
	if ( shen_sections_only() ) {
		echo '<div class="shen">' . shen_section_html( '_bottom' ) . '</div>'; // phpcs:ignore WordPress.Security.EscapeOutput -- prepared at build time
	}
}, 5 );
