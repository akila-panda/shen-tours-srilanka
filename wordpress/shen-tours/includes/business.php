<?php
if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Business details editable in Settings. Pages are prepared with the values in data/business.json;
 * anything changed here is swapped in when a page is printed (display text, wa.me / tel: digits,
 * social links, "from" prices and the planner's worked example).
 */
function shen_business_fields() {
	return array(
		'whatsapp'                 => array( 'label' => 'WhatsApp number', 'type' => 'text', 'hint' => 'As shown, e.g. +94 743 717 419' ),
		'phone'                    => array( 'label' => 'Phone number', 'type' => 'text', 'hint' => 'As shown, e.g. +94 779 166 168' ),
		'facebook'                 => array( 'label' => 'Facebook link', 'type' => 'url' ),
		'instagram'                => array( 'label' => 'Instagram link', 'type' => 'url' ),
		'tripadvisor'              => array( 'label' => 'Tripadvisor link', 'type' => 'url' ),
		'fromPricePerPersonPerDay' => array( 'label' => 'Tours from (USD per person per day)', 'type' => 'price' ),
		'transfersFrom'            => array( 'label' => 'Airport transfers from (USD)', 'type' => 'price' ),
		'dayTripsFromPerDay'       => array( 'label' => 'Car and driver from (USD per day)', 'type' => 'price' ),
		'cityTransfersFrom'        => array( 'label' => 'Town-to-town transfers from (USD)', 'type' => 'price' ),
	);
}

/** Values the pages were built with: field => value (prices as whole dollars). */
function shen_business_built() {
	static $b = null;
	if ( null === $b ) {
		$raw = json_decode( (string) @file_get_contents( SHEN_DIR . 'data/business.json' ), true );
		$raw = is_array( $raw ) ? $raw : array();
		$b   = array();
		foreach ( shen_business_fields() as $k => $f ) {
			if ( 'price' === $f['type'] ) {
				$b[ $k ] = isset( $raw[ $k ] ) ? (string) round( $raw[ $k ] / 100 ) : '';
			} elseif ( in_array( $k, array( 'facebook', 'instagram', 'tripadvisor' ), true ) ) {
				$b[ $k ] = (string) ( $raw['socials'][ $k ] ?? '' );
			} else {
				$b[ $k ] = (string) ( $raw[ $k ] ?? '' );
			}
		}
	}
	return $b;
}

function shen_business() {
	$saved = get_option( 'shen_business', array() );
	return array_merge( shen_business_built(), array_filter( is_array( $saved ) ? $saved : array(), 'strlen' ) );
}

/** Swap built values for edited ones in a prepared page. */
function shen_apply_business( $html ) {
	$old = shen_business_built();
	$new = shen_business();
	$map = array();
	$re  = array();
	foreach ( array( 'whatsapp', 'phone' ) as $k ) {
		if ( $old[ $k ] && $new[ $k ] !== $old[ $k ] ) {
			$map[ $old[ $k ] ]                              = $new[ $k ];
			$map[ preg_replace( '/\D/', '', $old[ $k ] ) ] = preg_replace( '/\D/', '', $new[ $k ] );
		}
	}
	foreach ( array( 'facebook', 'instagram', 'tripadvisor' ) as $k ) {
		if ( $old[ $k ] && $new[ $k ] !== $old[ $k ] ) {
			$map[ $old[ $k ] ]                                 = $new[ $k ];
			$map[ str_replace( '=', '&#x3D;', $old[ $k ] ) ] = $new[ $k ];
		}
	}
	foreach ( shen_business_fields() as $k => $f ) {
		if ( 'price' !== $f['type'] || ! $old[ $k ] || $new[ $k ] === $old[ $k ] ) {
			continue;
		}
		$re[ '/\$' . preg_quote( $old[ $k ], '/' ) . '(?![0-9]|[.,][0-9])/' ] = '$' . (int) $new[ $k ];
		if ( 'fromPricePerPersonPerDay' === $k ) {
			// Planner rate in cents, and the worked example (2 people, 7 days).
			$map[ 'data-perday="' . ( $old[ $k ] * 100 ) . '"' ] = 'data-perday="' . ( (int) $new[ $k ] * 100 ) . '"';
			$re[ '/\$' . number_format( $old[ $k ] * 14 ) . '(?![0-9]|[.,][0-9])/' ] = '$' . number_format( (int) $new[ $k ] * 14 );
		}
	}
	if ( $map ) {
		$html = strtr( $html, $map );
	}
	foreach ( $re as $pattern => $to ) {
		$html = preg_replace( $pattern, str_replace( '$', '\\$', $to ), $html );
	}
	return $html;
}
