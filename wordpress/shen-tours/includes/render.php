<?php
if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * The fragment key for this request: the request path without /pl/ ("home", "tours",
 * "tours/complete-sri-lanka"), or, when the page has another slug, the path of its shortcode.
 */
function shen_current_key() {
	static $key = null;
	if ( null !== $key ) {
		return $key;
	}
	$path = preg_replace( '#^pl(/|$)#', '', shen_request_path() );
	$key  = '' === $path ? 'home' : $path;
	if ( shen_fragment_file( $key, shen_lang() ) ) {
		return $key;
	}
	$text  = (string) get_post_field( 'post_content', get_queried_object_id() ) . (string) get_post_meta( get_queried_object_id(), '_elementor_data', true );
	$pages = shen_pages();
	if ( preg_match( '/\[(shen_[a-z_]+)/', $text, $m ) && isset( $pages[ $m[1] ] ) ) {
		$slug = sanitize_title( (string) get_query_var( 'shen_slug' ) );
		$key  = $pages[ $m[1] ]['path'] . ( $slug && ! empty( $pages[ $m[1] ]['detail'] ) ? '/' . $slug : '' );
	}
	return $key;
}

function shen_fragment_file( $key, $lang, $head = false ) {
	$key  = trim( preg_replace( '#[^a-z0-9/_-]#', '', strtolower( $key ) ), '/' );
	$file = SHEN_DIR . 'fragments/' . $lang . '/' . $key . ( $head ? '.head' : '' ) . '.html';
	return file_exists( $file ) ? $file : '';
}

/** Saved photo links: key => array( url, id ). */
function shen_images() {
	$v = get_option( 'shen_images', array() );
	return is_array( $v ) ? $v : array();
}

/** The photo list built with the plugin (data/photos.json). */
function shen_photo_list() {
	static $list = null;
	if ( null === $list ) {
		$list = json_decode( (string) @file_get_contents( SHEN_DIR . 'data/photos.json' ), true );
		$list = is_array( $list ) ? $list : array();
	}
	return $list;
}

/** Media pack base URL (frames, loops, bundled photos), no trailing slash. */
function shen_media_base() {
	$m = untrailingslashit( (string) get_option( 'shen_media_url', '' ) );
	return $m ? $m : untrailingslashit( content_url( 'uploads/shen-media' ) );
}

/** Photo src and srcset: the Media Library link if set, else the media pack copy. */
function shen_photo( $key ) {
	$img = shen_images();
	if ( ! empty( $img[ $key ]['url'] ) ) {
		$url    = $img[ $key ]['url'];
		$srcset = ! empty( $img[ $key ]['id'] ) ? wp_get_attachment_image_srcset( (int) $img[ $key ]['id'], 'full' ) : '';
		return array( $url, $srcset ? $srcset : $url . ' 1280w' );
	}
	foreach ( shen_photo_list() as $p ) {
		if ( $p['key'] === $key && ! empty( $p['file'] ) ) {
			$url = shen_media_base() . substr( $p['file'], strlen( '/media' ) );
			return array( $url, $url . ' 1280w' );
		}
	}
	$blank = 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 4 3%22%3E%3Crect width=%224%22 height=%223%22 fill=%22%23dce6df%22/%3E%3C/svg%3E';
	return array( $blank, $blank . ' 1280w' );
}

/** A prepared page (or its head), with photo tokens, media, brand and link paths resolved. */
function shen_fragment( $key, $lang, $head = false ) {
	$file = shen_fragment_file( $key, $lang, $head );
	if ( ! $file ) {
		return '';
	}
	return shen_fragment_text( (string) file_get_contents( $file ) );
}

/** Resolve photo tokens, media, brand and link paths, and business details in prepared HTML. */
function shen_fragment_text( $html ) {
	$html = preg_replace_callback(
		'#/__shen/(photo|srcset)/([A-Za-z0-9]+)#',
		function ( $m ) {
			$p = shen_photo( $m[2] );
			return esc_attr( 'photo' === $m[1] ? $p[0] : $p[1] );
		},
		$html
	);
	// The build's relative public paths ("./media/", "../../brand/") become root paths first.
	$html = preg_replace( '#(["(\s,])(?:\.\./|\./)+(media|brand|og)/#', '$1/$2/', $html );
	$html = str_replace( array( '"/media/', "'/media/", '(/media/', ' /media/' ), array( '"' . shen_media_base() . '/', "'" . shen_media_base() . '/', '(' . shen_media_base() . '/', ' ' . shen_media_base() . '/' ), $html );
	// Booking form: post to this site's own endpoint instead of an outside form service.
	$html = str_replace( 'data-endpoint=""', 'data-endpoint="' . esc_url( rest_url( 'shen/v1/booking' ) ) . '"', $html );
	$html = str_replace( array( '"/brand/', '(/brand/' ), array( '"' . SHEN_URL . 'assets/brand/', '(' . SHEN_URL . 'assets/brand/' ), $html );
	$html = shen_apply_business( $html );
	// WordPress in a subfolder: root-relative site links get the home path.
	$home = untrailingslashit( (string) wp_parse_url( home_url( '/' ), PHP_URL_PATH ) );
	if ( '' !== $home ) {
		$html = preg_replace( '#(=["\']|":")/(?!/)#', '$1' . $home . '/', $html );
	}
	return $html;
}
