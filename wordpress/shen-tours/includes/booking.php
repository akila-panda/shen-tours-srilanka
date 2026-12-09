<?php
if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Booking requests: the form on /book/ posts here (booking-form.js sends subject, replyto, email,
 * message as FormData). Each request is emailed to Shen (Reply-To = the visitor) and kept as a
 * private "Booking request" in wp-admin, so nothing is lost if mail fails.
 */
add_action( 'init', function () {
	register_post_type(
		'shen_request',
		array(
			'labels'          => array( 'name' => 'Booking requests', 'singular_name' => 'Booking request' ),
			'public'          => false,
			'show_ui'         => true,
			'show_in_menu'    => 'shen-tours',
			'supports'        => array( 'title', 'editor' ),
			'capability_type' => 'post',
			'capabilities'    => array( 'create_posts' => 'do_not_allow' ),
			'map_meta_cap'    => true,
		)
	);
} );

add_action( 'rest_api_init', function () {
	register_rest_route(
		'shen/v1',
		'/booking',
		array(
			'methods'             => 'POST',
			'callback'            => 'shen_booking_submit',
			'permission_callback' => '__return_true',
		)
	);
} );

function shen_booking_submit( WP_REST_Request $req ) {
	if ( '' !== (string) $req->get_param( 'company' ) ) {
		return new WP_REST_Response( array( 'success' => true ), 200 ); // honeypot: pretend it went
	}
	$ip   = isset( $_SERVER['REMOTE_ADDR'] ) ? sanitize_text_field( wp_unslash( $_SERVER['REMOTE_ADDR'] ) ) : '';
	$rate = 'shen_rate_' . md5( $ip );
	$n    = (int) get_transient( $rate );
	if ( $n >= 5 ) {
		return new WP_REST_Response( array( 'success' => false, 'message' => 'Too many requests. Please try again later or use WhatsApp.' ), 429 );
	}
	set_transient( $rate, $n + 1, 10 * MINUTE_IN_SECONDS );

	$email   = sanitize_email( (string) $req->get_param( 'email' ) );
	$message = sanitize_textarea_field( (string) $req->get_param( 'message' ) );
	$subject = sanitize_text_field( (string) $req->get_param( 'subject' ) );
	if ( ! is_email( $email ) || strlen( $message ) < 10 || strlen( $message ) > 5000 ) {
		return new WP_REST_Response( array( 'success' => false, 'message' => 'Please check your email address and details.' ), 400 );
	}
	$subject = $subject ? $subject : 'Booking request';

	$id = wp_insert_post(
		array(
			'post_type'    => 'shen_request',
			'post_status'  => 'private',
			'post_title'   => $subject . ' — ' . $email,
			'post_content' => $message,
		)
	);

	$to   = (string) get_option( 'shen_booking_email', '' );
	$to   = is_email( $to ) ? $to : get_option( 'admin_email' );
	$sent = wp_mail( $to, '[Shen Tours] ' . $subject, $message . "\n\n— Sent from " . home_url( '/' ), array( 'Reply-To: ' . $email ) );
	if ( $id ) {
		update_post_meta( $id, '_shen_mailed', $sent ? 'yes' : 'no' );
	}

	// A short copy for the visitor, in the language of the page they sent it from.
	if ( get_option( 'shen_confirm_email', '1' ) ) {
		$ref = (string) $req->get_header( 'referer' );
		$pl  = false !== strpos( (string) wp_parse_url( $ref, PHP_URL_PATH ), '/pl/' );
		$sub = $pl ? 'Otrzymaliśmy Twoją prośbę o rezerwację — Shen Tours' : 'We have your booking request — Shen Tours';
		$top = $pl
			? "Dziękujemy! Shen odpowie e-mailem lub na WhatsAppie z propozycją trasy i ceną. Na stronie nie pobieramy żadnych płatności.\n\nTwoja prośba:\n\n"
			: "Thank you! Shen will reply by email or WhatsApp with a suggested route and price. No payment is taken on the website.\n\nYour request:\n\n";
		wp_mail( $email, $sub, $top . $message, array( 'Reply-To: ' . $to ) );
	}
	return new WP_REST_Response( array( 'success' => true ), 200 );
}
