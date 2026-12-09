<?php
if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * SEO for Shen pages, from the meta prepared at build time: title, description, robots, canonical,
 * hreflang, share image and JSON-LD. Yoast and Rank Math get our title, description and canonical
 * through their filters; with neither active the plugin prints the tags itself.
 */
function shen_meta() {
	static $meta = null;
	if ( shen_sections_only() ) {
		return array(); // a page built from sections keeps its own WordPress / SEO-plugin title
	}
	if ( null === $meta ) {
		$file = shen_fragment_file( shen_current_key(), shen_lang() );
		$file = $file ? $file : shen_fragment_file( '404', shen_lang() );
		$json = $file ? @file_get_contents( substr( $file, 0, -5 ) . '.meta.json' ) : '';
		$meta = $json ? json_decode( shen_apply_business( $json ), true ) : array();
	}
	return is_array( $meta ) ? $meta : array();
}

function shen_url_for( $lang ) {
	$key = shen_current_key();
	$p   = 'home' === $key ? '' : $key . '/';
	return home_url( '/' . ( 'pl' === $lang ? 'pl/' : '' ) . $p );
}

function shen_seo_plugin() {
	return defined( 'WPSEO_VERSION' ) || defined( 'RANK_MATH_VERSION' );
}

add_filter( 'pre_get_document_title', function ( $t ) {
	return shen_is_page() && ! empty( shen_meta()['title'] ) ? shen_meta()['title'] : $t;
}, 20 );
foreach ( array( 'wpseo_title', 'rank_math/frontend/title' ) as $f ) {
	add_filter( $f, function ( $t ) {
		return shen_is_page() && ! empty( shen_meta()['title'] ) ? shen_meta()['title'] : $t;
	} );
}
foreach ( array( 'wpseo_metadesc', 'rank_math/frontend/description' ) as $f ) {
	add_filter( $f, function ( $d ) {
		return shen_is_page() && ! empty( shen_meta()['description'] ) ? shen_meta()['description'] : $d;
	} );
}
foreach ( array( 'wpseo_canonical', 'rank_math/frontend/canonical' ) as $f ) {
	add_filter( $f, function ( $c ) {
		return shen_is_page() ? shen_url_for( shen_lang() ) : $c;
	} );
}
add_filter( 'get_canonical_url', function ( $c ) {
	return shen_is_page() && ! shen_sections_only() ? shen_url_for( shen_lang() ) : $c;
} );

add_filter( 'wp_robots', function ( $r ) {
	if ( shen_is_page() && ! empty( shen_meta()['noindex'] ) ) {
		$r['noindex']  = true;
		$r['nofollow'] = true;
	}
	return $r;
} );

add_action( 'wp_head', function () {
	if ( ! shen_is_page() ) {
		return;
	}
	$m = shen_meta();
	if ( ! shen_seo_plugin() ) {
		if ( ! empty( $m['description'] ) ) {
			printf( '<meta name="description" content="%s" />' . "\n", esc_attr( $m['description'] ) );
			printf( '<meta property="og:description" content="%s" />' . "\n", esc_attr( $m['description'] ) );
		}
		if ( ! empty( $m['title'] ) ) {
			printf( '<meta property="og:title" content="%s" />' . "\n", esc_attr( $m['title'] ) );
		}
		printf( '<meta property="og:url" content="%s" />' . "\n", esc_url( shen_url_for( shen_lang() ) ) );
		echo '<meta property="og:type" content="website" />' . "\n";
		if ( ! empty( $m['og'] ) ) {
			printf( '<meta property="og:image" content="%s" />' . "\n", esc_url( shen_media_base() . $m['og'] ) );
			echo '<meta name="twitter:card" content="summary_large_image" />' . "\n";
		}
	}
	foreach ( shen_sections_only() ? array() : array( 'en', 'pl' ) as $lang ) {
		printf( '<link rel="alternate" hreflang="%s" href="%s" />' . "\n", esc_attr( $lang ), esc_url( shen_url_for( $lang ) ) );
	}
	if ( ! shen_sections_only() ) {
		printf( '<link rel="alternate" hreflang="x-default" href="%s" />' . "\n", esc_url( shen_url_for( 'en' ) ) );
	}
	foreach ( (array) ( $m['ld'] ?? array() ) as $ld ) {
		echo '<script type="application/ld+json">' . wp_strip_all_tags( $ld ) . '</script>' . "\n"; // phpcs:ignore WordPress.Security.EscapeOutput
	}
}, 5 );

/** Sitemap: every indexable Shen page in both languages, at /shen-sitemap.xml. */
add_action( 'init', function () {
	add_rewrite_rule( '^shen-sitemap\.xml$', 'index.php?shen_sitemap=1', 'top' );
} );
add_filter( 'query_vars', function ( $v ) {
	$v[] = 'shen_sitemap';
	return $v;
} );
add_action( 'template_redirect', function () {
	if ( ! get_query_var( 'shen_sitemap' ) ) {
		return;
	}
	header( 'Content-Type: application/xml; charset=UTF-8' );
	echo '<?xml version="1.0" encoding="UTF-8"?>' . "\n" . '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' . "\n";
	foreach ( array( 'en', 'pl' ) as $lang ) {
		$dir = SHEN_DIR . 'fragments/' . $lang . '/';
		$it  = new RecursiveIteratorIterator( new RecursiveDirectoryIterator( $dir, FilesystemIterator::SKIP_DOTS ) );
		foreach ( $it as $f ) {
			if ( '.meta.json' !== substr( $f->getFilename(), -10 ) ) {
				continue;
			}
			$m   = json_decode( (string) file_get_contents( $f->getPathname() ), true );
			$key = substr( str_replace( $dir, '', $f->getPathname() ), 0, -10 );
			if ( ! empty( $m['noindex'] ) || '404' === $key ) {
				continue;
			}
			$url = home_url( '/' . ( 'pl' === $lang ? 'pl/' : '' ) . ( 'home' === $key ? '' : $key . '/' ) );
			echo '<url><loc>' . esc_url( $url ) . '</loc></url>' . "\n";
		}
	}
	echo '</urlset>';
	exit;
} );
