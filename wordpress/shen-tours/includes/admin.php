<?php
if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

add_action( 'admin_menu', function () {
	add_menu_page( 'Shen Tours', 'Shen Tours', 'manage_options', 'shen-tours', 'shen_admin_settings', 'dashicons-palmtree', 58 );
	add_submenu_page( 'shen-tours', 'Settings', 'Settings', 'manage_options', 'shen-tours', 'shen_admin_settings' );
	add_submenu_page( 'shen-tours', 'Images', 'Images', 'manage_options', 'shen-images', 'shen_admin_images' );
	add_submenu_page( 'shen-tours', 'Help', 'Help', 'manage_options', 'shen-help', 'shen_admin_help' );
} );

add_action( 'admin_enqueue_scripts', function ( $hook ) {
	if ( false === strpos( $hook, 'shen-images' ) ) {
		return;
	}
	wp_enqueue_media();
	wp_enqueue_style( 'shen-admin', SHEN_URL . 'assets/admin/admin.css', array(), SHEN_VERSION );
	wp_enqueue_script( 'shen-admin', SHEN_URL . 'assets/admin/images.js', array( 'jquery' ), SHEN_VERSION, true );
} );

/* ---------- Settings ---------- */

function shen_admin_settings() {
	if ( ! current_user_can( 'manage_options' ) ) {
		return;
	}
	$notice = '';
	if ( isset( $_POST['shen_settings_nonce'] ) && wp_verify_nonce( sanitize_text_field( wp_unslash( $_POST['shen_settings_nonce'] ) ), 'shen_settings' ) ) {
		update_option( 'shen_media_url', esc_url_raw( wp_unslash( $_POST['shen_media_url'] ?? '' ) ) );
		update_option( 'shen_booking_email', sanitize_email( wp_unslash( $_POST['shen_booking_email'] ?? '' ) ) );
		update_option( 'shen_confirm_email', empty( $_POST['shen_confirm_email'] ) ? '' : '1' );
		$biz = array();
		foreach ( shen_business_fields() as $k => $f ) {
			$v = trim( (string) wp_unslash( $_POST['shen_biz'][ $k ] ?? '' ) );
			if ( 'price' === $f['type'] ) {
				$v = '' === $v ? '' : (string) absint( $v );
			} elseif ( 'url' === $f['type'] ) {
				$v = esc_url_raw( $v );
			} else {
				$v = sanitize_text_field( $v );
			}
			$biz[ $k ] = $v;
		}
		update_option( 'shen_business', $biz );
		shen_rewrite_rules();
		flush_rewrite_rules();
		$notice = 'Saved.';
		if ( isset( $_POST['shen_create_pages'] ) ) {
			$notice = shen_create_pages();
		}
		if ( isset( $_POST['shen_check'] ) ) {
			$notice = shen_check_media_pack();
		}
	}
	$media = (string) get_option( 'shen_media_url', '' );
	$email   = (string) get_option( 'shen_booking_email', '' );
	$confirm = (bool) get_option( 'shen_confirm_email', '1' );
	?>
	<div class="wrap">
		<h1>Shen Tours</h1>
		<?php if ( $notice ) : ?><div class="notice notice-info"><p><?php echo esc_html( $notice ); ?></p></div><?php endif; ?>
		<form method="post">
			<?php wp_nonce_field( 'shen_settings', 'shen_settings_nonce' ); ?>
			<table class="form-table" role="presentation">
				<tr>
					<th scope="row"><label for="shen_media_url">Media pack folder</label></th>
					<td>
						<input type="url" class="regular-text code" id="shen_media_url" name="shen_media_url" value="<?php echo esc_attr( $media ); ?>" placeholder="<?php echo esc_attr( content_url( 'uploads/shen-media' ) ); ?>" />
						<button type="submit" name="shen_check" value="1" class="button">Save and check</button>
						<p class="description">Unzip <code>shen-media.zip</code> into <code>wp-content/uploads/shen-media/</code> (folders img, loops, sig, road, hills, og). Leave empty to use that folder.</p>
					</td>
				</tr>
				<tr>
					<th scope="row"><label for="shen_booking_email">Booking requests go to</label></th>
					<td><input type="email" class="regular-text" id="shen_booking_email" name="shen_booking_email" value="<?php echo esc_attr( $email ); ?>" />
						<p class="description">Empty: the site admin email. Every request is also kept under Shen Tours › Booking requests.</p>
						<p><label><input type="checkbox" name="shen_confirm_email" value="1" <?php checked( $confirm ); ?> /> Send the visitor a copy of their request</label></p></td>
				</tr>
			</table>
			<h2>Business details</h2>
			<p>Shown across the site. Leave a field as it is to keep the built value.</p>
			<table class="form-table" role="presentation">
				<?php $biz = shen_business(); ?>
				<?php foreach ( shen_business_fields() as $k => $f ) : ?>
					<tr>
						<th scope="row"><label for="shen_biz_<?php echo esc_attr( $k ); ?>"><?php echo esc_html( $f['label'] ); ?></label></th>
						<td>
							<input type="<?php echo 'price' === $f['type'] ? 'number' : esc_attr( $f['type'] ); ?>" class="<?php echo 'price' === $f['type'] ? 'small-text' : 'regular-text'; ?>" id="shen_biz_<?php echo esc_attr( $k ); ?>" name="shen_biz[<?php echo esc_attr( $k ); ?>]" value="<?php echo esc_attr( $biz[ $k ] ); ?>" <?php echo 'price' === $f['type'] ? 'min="0" step="1"' : ''; ?> />
							<?php if ( ! empty( $f['hint'] ) ) : ?><p class="description"><?php echo esc_html( $f['hint'] ); ?></p><?php endif; ?>
						</td>
					</tr>
				<?php endforeach; ?>
			</table>
			<?php submit_button( 'Save' ); ?>
		</form>

		<h2>Pages</h2>
		<p>Each page uses the <strong>Elementor Canvas</strong> template and one shortcode. <em>Create missing pages</em> makes every English page and its Polish copy under <code>/pl/</code>, and sets the homepage. Existing pages are left alone.</p>
		<form method="post" style="margin:0 0 12px">
			<?php wp_nonce_field( 'shen_settings', 'shen_settings_nonce' ); ?>
			<input type="hidden" name="shen_media_url" value="<?php echo esc_attr( $media ); ?>" />
			<input type="hidden" name="shen_booking_email" value="<?php echo esc_attr( $email ); ?>" />
			<?php if ( $confirm ) : ?><input type="hidden" name="shen_confirm_email" value="1" /><?php endif; ?>
			<?php foreach ( shen_business() as $k => $v ) : ?><input type="hidden" name="shen_biz[<?php echo esc_attr( $k ); ?>]" value="<?php echo esc_attr( $v ); ?>" /><?php endforeach; ?>
			<button type="submit" name="shen_create_pages" value="1" class="button button-primary">Create missing pages</button>
		</form>
		<table class="widefat striped" style="max-width:820px">
			<thead><tr><th>Shortcode</th><th>English page</th><th>Polish page</th></tr></thead>
			<tbody>
			<?php foreach ( shen_pages() as $tag => $p ) : ?>
				<?php
				if ( '404' === $p['path'] ) {
					continue;
				}
				$slug = 'home' === $p['path'] ? '' : $p['path'];
				$en   = '' === $slug ? (int) get_option( 'page_on_front' ) : ( get_page_by_path( $slug ) ? get_page_by_path( $slug )->ID : 0 );
				$pl   = get_page_by_path( '' === $slug ? 'pl' : 'pl/' . $slug );
				?>
				<tr>
					<td><code>[<?php echo esc_html( $tag ); ?>]</code></td>
					<td><?php echo $en ? '✓ ' : '<span style="color:#b32d2e">missing</span> '; ?><code>/<?php echo esc_html( $slug ); ?></code><?php echo '' === $slug ? ' (front page)' : ''; ?></td>
					<td><?php echo $pl ? '✓ ' : '<span style="color:#b32d2e">missing</span> '; ?><code>/pl/<?php echo esc_html( $slug ); ?></code></td>
				</tr>
			<?php endforeach; ?>
			</tbody>
		</table>
	</div>
	<?php
}

/** Every page in English and Polish, on Canvas, with its shortcode; the English home becomes the front page. */
function shen_create_pages() {
	$made = 0;
	$mk   = function ( $title, $slug, $tag, $parent = 0 ) use ( &$made ) {
		$path = ( $parent ? get_post_field( 'post_name', $parent ) . '/' : '' ) . $slug;
		$have = get_page_by_path( $path );
		if ( $have ) {
			return $have->ID;
		}
		$id = wp_insert_post(
			array(
				'post_type'    => 'page',
				'post_status'  => 'publish',
				'post_title'   => $title,
				'post_name'    => $slug,
				'post_content' => '[' . $tag . ']',
				'post_parent'  => $parent,
			)
		);
		if ( $id && ! is_wp_error( $id ) ) {
			update_post_meta( $id, '_wp_page_template', 'elementor_canvas' );
			$made++;
		}
		return $id;
	};
	$home = $mk( 'Home', 'home', 'shen_home' );
	$pl   = $mk( 'Polski', 'pl', 'shen_home' );
	foreach ( shen_pages() as $tag => $p ) {
		if ( in_array( $p['path'], array( 'home', '404' ), true ) ) {
			continue;
		}
		$title = ucwords( str_replace( '-', ' ', $p['path'] ) );
		$mk( $title, $p['path'], $tag );
		$mk( $title, $p['path'], $tag, $pl );
	}
	if ( ! get_option( 'page_on_front' ) || 'page' !== get_option( 'show_on_front' ) ) {
		update_option( 'show_on_front', 'page' );
		update_option( 'page_on_front', $home );
	}
	if ( ! get_option( 'permalink_structure' ) ) {
		update_option( 'permalink_structure', '/%postname%/' );
	}
	shen_rewrite_rules();
	flush_rewrite_rules();
	return $made ? 'Created ' . $made . ' pages.' : 'All pages already exist.';
}

function shen_check_media_pack() {
	$pack   = json_decode( (string) @file_get_contents( SHEN_DIR . 'data/media-pack.json' ), true );
	$sample = shen_media_base() . '/' . ( $pack['sample'] ?? 'sig/d/0001.webp' );
	$res    = wp_remote_head( $sample, array( 'timeout' => 10 ) );
	$code   = is_wp_error( $res ) ? 0 : (int) wp_remote_retrieve_response_code( $res );
	return 200 === $code ? 'Media pack found.' : 'Media pack not found at ' . $sample . ' (status ' . $code . '). Scroll animations and clips show still photos until it is there.';
}

/* ---------- Images ---------- */

function shen_photo_group( $pages ) {
	// The most prominent place a photo appears decides its group.
	$order = array(
		'Homepage'      => 'home',
		'Tours'         => 'tours',
		'Destinations'  => 'destinations',
		'Day trips'     => 'day-trips',
		'Travel guides' => 'guides',
	);
	foreach ( $order as $label => $k ) {
		foreach ( $pages as $p ) {
			if ( $p === $k || 0 === strpos( $p, $k . '/' ) ) {
				return $label;
			}
		}
	}
	return 'Other pages';
}

function shen_admin_images() {
	if ( ! current_user_can( 'manage_options' ) ) {
		return;
	}
	$notice = '';
	if ( isset( $_POST['shen_images_nonce'] ) && wp_verify_nonce( sanitize_text_field( wp_unslash( $_POST['shen_images_nonce'] ) ), 'shen_images' ) ) {
		$in = isset( $_POST['shen_img'] ) && is_array( $_POST['shen_img'] ) ? wp_unslash( $_POST['shen_img'] ) : array();
		if ( ! empty( $_POST['shen_import'] ) ) {
			$json = json_decode( wp_unslash( $_POST['shen_import'] ), true );
			if ( is_array( $json ) ) {
				$in = array_merge( $in, $json );
			}
		}
		$keys = wp_list_pluck( shen_photo_list(), 'key' );
		$save = array();
		foreach ( $in as $key => $url ) {
			$url = esc_url_raw( trim( (string) $url ) );
			if ( $url && in_array( $key, $keys, true ) ) {
				$save[ $key ] = array( 'url' => $url, 'id' => attachment_url_to_postid( $url ) );
			}
		}
		update_option( 'shen_images', $save, false );
		$notice = 'Saved ' . count( $save ) . ' image links.';
	}

	$saved  = shen_images();
	$groups = array_fill_keys( array( 'Homepage', 'Tours', 'Destinations', 'Day trips', 'Travel guides', 'Other pages' ), array() );
	foreach ( shen_photo_list() as $p ) {
		$groups[ shen_photo_group( $p['pages'] ) ][] = $p;
	}
	$groups = array_filter( $groups );
	$total  = count( shen_photo_list() );
	$export = wp_json_encode( array_map( function ( $v ) { return $v['url']; }, $saved ) );
	?>
	<div class="wrap shen-images">
		<h1>Images</h1>
		<?php if ( $notice ) : ?><div class="notice notice-success"><p><?php echo esc_html( $notice ); ?></p></div><?php endif; ?>
		<p>Upload each photo to the Media Library, then paste its link here or press <em>Choose</em>. A photo with no link uses the copy in the media pack.</p>
		<div class="shen-bar">
			<strong><span data-shen-count><?php echo count( $saved ); ?></span> of <?php echo (int) $total; ?> set</strong>
			<input type="search" placeholder="Search photos" data-shen-search />
			<label><input type="checkbox" data-shen-missing /> Show missing only</label>
		</div>
		<form method="post">
			<?php wp_nonce_field( 'shen_images', 'shen_images_nonce' ); ?>
			<?php foreach ( $groups as $label => $rows ) : ?>
				<h2><?php echo esc_html( $label ); ?></h2>
				<table class="widefat shen-table">
					<tbody>
					<?php foreach ( $rows as $p ) : ?>
						<?php $url = $saved[ $p['key'] ]['url'] ?? ''; ?>
						<tr data-shen-row data-key="<?php echo esc_attr( strtolower( $p['key'] . ' ' . $p['alt'] ) ); ?>">
							<td class="shen-thumb"><img src="<?php echo esc_url( $url ? $url : shen_photo( $p['key'] )[0] ); ?>" alt="" loading="lazy" /></td>
							<td class="shen-name"><strong><?php echo esc_html( $p['key'] ); ?></strong><br /><span><?php echo esc_html( $p['alt'] ); ?></span><br /><small>Used on: <?php echo esc_html( implode( ', ', array_slice( $p['pages'], 0, 4 ) ) . ( count( $p['pages'] ) > 4 ? ' +' . ( count( $p['pages'] ) - 4 ) . ' more' : '' ) ); ?></small></td>
							<td class="shen-url">
								<input type="url" name="shen_img[<?php echo esc_attr( $p['key'] ); ?>]" value="<?php echo esc_attr( $url ); ?>" placeholder="https://…/wp-content/uploads/…" data-shen-url />
								<button type="button" class="button" data-shen-pick>Choose</button>
								<button type="button" class="button-link" data-shen-clear>Clear</button>
								<p class="shen-bad" hidden>This link does not load.</p>
							</td>
						</tr>
					<?php endforeach; ?>
					</tbody>
				</table>
			<?php endforeach; ?>
			<details class="shen-io">
				<summary>Export / import all links</summary>
				<p><label>Export (copy this)<br /><textarea readonly rows="4"><?php echo esc_textarea( $export ); ?></textarea></label></p>
				<p><label>Import (paste an export, then Save)<br /><textarea name="shen_import" rows="4"></textarea></label></p>
			</details>
			<?php submit_button( 'Save image links' ); ?>
		</form>
	</div>
	<?php
}

/* ---------- Help ---------- */

function shen_admin_help() {
	$sections = implode( '</code>, <code>[', array_keys( shen_sections() ) );
	?>
	<div class="wrap">
		<h1>Shen Tours: setup</h1>
		<ol style="max-width:760px;font-size:14px;line-height:1.7">
			<li><strong>Theme and builder.</strong> Activate Hello Elementor and Elementor.</li>
			<li><strong>Media pack.</strong> Unzip <code>shen-media.zip</code> into <code>wp-content/uploads/shen-media/</code> with your host's file manager (folders img, loops, sig, road, hills, og). Then <a href="<?php echo esc_url( admin_url( 'admin.php?page=shen-tours' ) ); ?>">Settings</a> › <em>Save and check</em>.</li>
			<li><strong>Pages.</strong> Settings › <em>Create missing pages</em>. Every English page and its Polish copy under <code>/pl/</code> is made on the Elementor Canvas template with its shortcode, and Home becomes the front page.</li>
			<li><strong>Business details.</strong> Settings › WhatsApp, phone, social links and "from" prices. Changes show on every page at once.</li>
			<li><strong>Booking email.</strong> Settings › <em>Booking requests go to</em>. Every request is also kept under Shen Tours › Booking requests. Send one test request and check it arrives.</li>
			<li><strong>Photos.</strong> Upload each photo to the Media Library, then paste its link on the <a href="<?php echo esc_url( admin_url( 'admin.php?page=shen-images' ) ); ?>">Images</a> page or press <em>Choose</em>. A photo with no link uses the copy in the media pack.</li>
			<li><strong>Permalinks.</strong> Settings › Permalinks must be <em>Post name</em> (the page setup sets it if it was plain).</li>
			<li><strong>SEO.</strong> Yoast or Rank Math work as they are: Shen pages give them their titles, descriptions and canonical links. Sitemap: <code><?php echo esc_html( home_url( '/shen-sitemap.xml' ) ); ?></code>.</li>
		</ol>
		<h2>Mixing with Elementor content</h2>
		<p style="max-width:760px">Homepage sections also work on their own, between your own Elementor widgets: <code>[<?php echo wp_kses_post( $sections ); ?>]</code>. The header and footer are added once. Such a page keeps the title and SEO settings you give it in WordPress.</p>
		<h2>Updating</h2>
		<p style="max-width:760px">Tours, places and text are built into the plugin. To change them, edit the project, run <code>npm run build:wp</code>, and upload the new <code>shen-tours.zip</code> (Plugins › Add New › Upload, replace current). Settings, images and booking requests are kept.</p>
	</div>
	<?php
}
