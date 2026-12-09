<?php
/**
 * Plugin Name: Shen Tours
 * Description: The Shen Tours Sri Lanka website as shortcodes, one per page. Use each on an Elementor Canvas page.
 * Version: 0.1.0
 * Requires at least: 6.5
 * Requires PHP: 7.4
 * Author: GarageApex
 * Text Domain: shen-tours
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

define( 'SHEN_VERSION', '0.1.0' );
define( 'SHEN_FILE', __FILE__ );
define( 'SHEN_DIR', plugin_dir_path( __FILE__ ) );
define( 'SHEN_URL', plugin_dir_url( __FILE__ ) );

require_once SHEN_DIR . 'includes/core.php';
require_once SHEN_DIR . 'includes/business.php';
require_once SHEN_DIR . 'includes/render.php';
require_once SHEN_DIR . 'includes/shortcodes.php';
require_once SHEN_DIR . 'includes/sections.php';
require_once SHEN_DIR . 'includes/admin.php';
require_once SHEN_DIR . 'includes/booking.php';
require_once SHEN_DIR . 'includes/seo.php';

register_activation_hook( SHEN_FILE, 'shen_activate' );
register_deactivation_hook( SHEN_FILE, 'flush_rewrite_rules' );
