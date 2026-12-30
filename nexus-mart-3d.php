<?php
/**
 * Plugin Name: Nexus Mart 3D
 * Description: Catalog-driven Three.js virtual storefront for any WooCommerce business. Add [nexus_mart_3d] to a page.
 * Version: 4.1.0
 * Requires at least: 6.4
 * Requires PHP: 7.4
 * Requires Plugins: woocommerce
 * License: MIT
 * Text Domain: nexus-mart-3d
 */
defined('ABSPATH') || exit;

add_action('before_woocommerce_init', static function () {
    // All order / payment handling remains in WooCommerce itself (no direct order-storage access).
    if (class_exists(\Automattic\WooCommerce\Utilities\FeaturesUtil::class)) {
        \Automattic\WooCommerce\Utilities\FeaturesUtil::declare_compatibility('custom_order_tables', __FILE__, true);
        \Automattic\WooCommerce\Utilities\FeaturesUtil::declare_compatibility('cart_checkout_blocks', __FILE__, true);
    }
});

/** Public display labels only. Never return gateway settings, credentials or sensitive customer data. */
function nexus_mart_3d_gateway_labels() {
    $labels = array();
    if (!function_exists('WC') || !WC()) {
        return $labels;
    }
    try {
        foreach (WC()->payment_gateways()->payment_gateways() as $id => $gateway) {
            if ('yes' === $gateway->enabled) {
                $labels[] = array('id' => sanitize_key($id), 'title' => wp_strip_all_tags($gateway->get_title()));
            }
        }
    } catch (\Throwable $e) {
        // A gateway's initialization must not prevent the catalog from loading.
    }
    return $labels;
}


function nexus_mart_3d_fixtures() {
    return array(
        'auto' => __('Automatic (catalog driven)', 'nexus-mart-3d'),
        'shelf' => __('Shelving', 'nexus-mart-3d'),
        'rail' => __('Hanging rail', 'nexus-mart-3d'),
        'podium' => __('Floor display / podium', 'nexus-mart-3d'),
        'pegboard' => __('Tool wall / pegboard', 'nexus-mart-3d'),
        'counter' => __('Display counter', 'nexus-mart-3d'),
        'bin' => __('Open display bins', 'nexus-mart-3d'),
        'kiosk' => __('Digital catalog kiosk', 'nexus-mart-3d'),
    );
}

function nexus_mart_3d_valid_fixture($value) {
    $value = sanitize_key((string) $value);
    return array_key_exists($value, nexus_mart_3d_fixtures()) && 'auto' !== $value ? $value : '';
}

/**
 * Optional merchandising overrides; automatic layouts require no configuration.
 * The product editor uses WooCommerce's authenticated product-save flow.
 */
add_action('woocommerce_product_options_general_product_data', static function () {
    woocommerce_wp_select(array(
        'id' => '_nexus3d_fixture',
        'label' => __('3D store display', 'nexus-mart-3d'),
        'description' => __('Automatic uses product type, dimensions and catalog metadata. Choose an override for unusual merchandise.', 'nexus-mart-3d'),
        'desc_tip' => true,
        'options' => nexus_mart_3d_fixtures(),
    ));
});
add_action('woocommerce_admin_process_product_object', static function ($product) {
    if (!current_user_can('edit_post', $product->get_id()) || !isset($_POST['_nexus3d_fixture'])) {
        return;
    }
    $fixture = nexus_mart_3d_valid_fixture(wp_unslash($_POST['_nexus3d_fixture']));
    if ($fixture) {
        $product->update_meta_data('_nexus3d_fixture', $fixture);
    } else {
        $product->delete_meta_data('_nexus3d_fixture');
    }
});

function nexus_mart_3d_category_select($value = '') {
    wp_nonce_field('nexus3d_category_fixture', 'nexus3d_category_nonce');
    echo '<select name="nexus3d_category_fixture" id="nexus3d_category_fixture">';
    foreach (nexus_mart_3d_fixtures() as $key => $title) {
        printf('<option value="%s" %s>%s</option>', esc_attr($key), selected($value ?: 'auto', $key, false), esc_html($title));
    }
    echo '</select>';
    echo '<p class="description">' . esc_html__('Merchandising preference for products in this category. Product-specific overrides take precedence.', 'nexus-mart-3d') . '</p>';
}
add_action('product_cat_add_form_fields', static function () {
    echo '<div class="form-field"><label for="nexus3d_category_fixture">' . esc_html__('3D store display', 'nexus-mart-3d') . '</label>';
    nexus_mart_3d_category_select();
    echo '</div>';
});
add_action('product_cat_edit_form_fields', static function ($term) {
    echo '<tr class="form-field"><th scope="row"><label for="nexus3d_category_fixture">' . esc_html__('3D store display', 'nexus-mart-3d') . '</label></th><td>';
    nexus_mart_3d_category_select(get_term_meta($term->term_id, '_nexus3d_fixture', true));
    echo '</td></tr>';
});
function nexus_mart_3d_save_category_fixture($term_id) {
    $taxonomy = get_taxonomy('product_cat');
    if (!$taxonomy || !current_user_can($taxonomy->cap->manage_terms)
        || !isset($_POST['nexus3d_category_nonce'], $_POST['nexus3d_category_fixture'])
        || !wp_verify_nonce(sanitize_text_field(wp_unslash($_POST['nexus3d_category_nonce'])), 'nexus3d_category_fixture')) {
        return;
    }
    $value = nexus_mart_3d_valid_fixture(wp_unslash($_POST['nexus3d_category_fixture']));
    if ($value) {
        update_term_meta($term_id, '_nexus3d_fixture', $value);
    } else {
        delete_term_meta($term_id, '_nexus3d_fixture');
    }
}
add_action('created_product_cat', 'nexus_mart_3d_save_category_fixture');
add_action('edited_product_cat', 'nexus_mart_3d_save_category_fixture');

function nexus_mart_3d_terms($product_id, $taxonomy) {
    if (!taxonomy_exists($taxonomy)) {
        return array();
    }
    $terms = wp_get_post_terms($product_id, $taxonomy);
    if (is_wp_error($terms)) {
        return array();
    }
    return array_values(array_map(static function ($term) {
        return array('id' => (int) $term->term_id, 'name' => $term->name, 'slug' => $term->slug, 'parent' => (int) $term->parent);
    }, $terms));
}

/** Read the actual product category tree, retaining ancestors and assigned terms. */
function nexus_mart_3d_categories($product_id) {
    $assigned = wp_get_post_terms($product_id, 'product_cat');
    if (is_wp_error($assigned)) {
        return array();
    }
    $all = array();
    foreach ($assigned as $term) {
        $ancestor_ids = array_reverse(get_ancestors($term->term_id, 'product_cat', 'taxonomy'));
        $chain = array();
        foreach ($ancestor_ids as $ancestor_id) {
            $ancestor = get_term($ancestor_id, 'product_cat');
            if ($ancestor && !is_wp_error($ancestor)) {
                $chain[] = $ancestor;
            }
        }
        $chain[] = $term;
        $names = array();
        foreach ($chain as $depth => $current) {
            $names[] = $current->name;
            $was_assigned = isset($all[$current->term_id]) && $all[$current->term_id]['assigned'];
            $all[$current->term_id] = array(
                'id' => (int) $current->term_id,
                'parent' => (int) $current->parent,
                'slug' => $current->slug,
                'name' => $current->name,
                'path' => implode(' / ', $names),
                'depth' => $depth,
                'assigned' => $was_assigned || $current->term_id === $term->term_id,
            );
        }
    }
    return array_values($all);
}

function nexus_mart_3d_brand_taxonomies() {
    $known = array('product_brand', 'product_brands', 'pwb-brand', 'yith_product_brand', 'pa_brand', 'pa_manufacturer', 'brand');
    foreach (get_object_taxonomies('product', 'objects') as $taxonomy) {
        if ($taxonomy->public && preg_match('/(^|[_-])(brands?|manufacturer)([_-]|$)/i', $taxonomy->name)) {
            $known[] = $taxonomy->name;
        }
    }
    // A merchant's custom brand taxonomy can be provided by this filter.
    return array_unique((array) apply_filters('nexus_mart_3d_brand_taxonomies', $known));
}

function nexus_mart_3d_product_fixture($product, $categories) {
    $fixture = nexus_mart_3d_valid_fixture($product->get_meta('_nexus3d_fixture', true));
    if ($fixture) {
        return $fixture;
    }
    usort($categories, static function ($a, $b) {
        return $b['depth'] <=> $a['depth'];
    });
    foreach ($categories as $category) {
        $fixture = nexus_mart_3d_valid_fixture(get_term_meta($category['id'], '_nexus3d_fixture', true));
        if ($fixture) {
            return $fixture;
        }
    }
    return '';
}

add_action('rest_api_init', static function () {
    register_rest_route('nexus-mart/v1', '/catalog', array(
        'methods' => WP_REST_Server::READABLE,
        'callback' => 'nexus_mart_3d_public_catalog',
        'permission_callback' => '__return_true',
        'args' => array(
            'page' => array('type' => 'integer', 'default' => 1, 'minimum' => 1),
            'per_page' => array('type' => 'integer', 'default' => 50, 'minimum' => 1, 'maximum' => 100),
        ),
    ));
});

function nexus_mart_3d_public_catalog(WP_REST_Request $request) {
    if (!function_exists('wc_get_product')) {
        return new WP_Error('nexus_woocommerce_required', 'WooCommerce must be active.', array('status' => 503));
    }
    $page = max(1, (int) $request->get_param('page'));
    $per_page = min(100, max(1, (int) $request->get_param('per_page')));
    $excluded = array('exclude-from-catalog');
    if ('yes' === get_option('woocommerce_hide_out_of_stock_items')) {
        $excluded[] = 'outofstock';
    }
    $query = new WP_Query(array(
        'post_type' => 'product',
        'post_status' => 'publish',
        'has_password' => false,
        'fields' => 'ids',
        'posts_per_page' => $per_page,
        'paged' => $page,
        'orderby' => 'ID',
        'order' => 'ASC',
        'ignore_sticky_posts' => true,
        'tax_query' => array(array(
            'taxonomy' => 'product_visibility',
            'field' => 'slug',
            'terms' => $excluded,
            'operator' => 'NOT IN',
        )),
    ));
    $minor = (int) wc_get_price_decimals();
    $currency = get_woocommerce_currency();
    $unit = get_option('woocommerce_dimension_unit', 'cm');
    $brand_taxonomies = nexus_mart_3d_brand_taxonomies();
    $rows = array();
    foreach ($query->posts as $id) {
        $product = wc_get_product($id);
        if (!$product || !in_array($product->get_catalog_visibility(), array('visible', 'catalog'), true)) {
            continue;
        }
        $attrs = array();
        foreach ($product->get_attributes() as $attribute) {
            // Variation attributes are public customer-facing selections, too.
            if (!is_a($attribute, 'WC_Product_Attribute') || (!$attribute->get_visible() && !$attribute->get_variation())) {
                continue;
            }
            $name = $attribute->get_name();
            $terms = $attribute->is_taxonomy() ? nexus_mart_3d_terms($id, $name) : array_map(static function ($option) {
                return array('name' => sanitize_text_field((string) $option));
            }, $attribute->get_options());
            $attrs[] = array('id' => (int) $attribute->get_id(), 'taxonomy' => $attribute->is_taxonomy() ? $name : '', 'name' => wc_attribute_label($name, $product), 'terms' => $terms, 'variation' => $attribute->get_variation());
        }
        $brands = array();
        foreach ($brand_taxonomies as $tax) {
            $tax_obj = get_taxonomy($tax);
            // Do not expose private/internal taxonomies.
            if (!$tax_obj || !$tax_obj->public) {
                continue;
            }
            foreach (nexus_mart_3d_terms($id, $tax) as $brand) {
                $brands[$brand['name']] = $brand;
            }
        }
        $categories = nexus_mart_3d_categories($id);
        $images = array();
        foreach (array_unique(array_filter(array_merge(array($product->get_image_id()), $product->get_gallery_image_ids()))) as $image_id) {
            $image_url = wp_get_attachment_image_url($image_id, 'woocommerce_single');
            if ($image_url) {
                $images[] = array('src' => $image_url, 'thumbnail' => wp_get_attachment_image_url($image_id, 'woocommerce_thumbnail') ?: $image_url, 'alt' => get_post_meta($image_id, '_wp_attachment_image_alt', true));
            }
        }
        $display_price = (float) wc_get_price_to_display($product);
        $range = null;
        if ($product->is_type('variable')) {
            $min = (float) $product->get_variation_price('min', true);
            $max = (float) $product->get_variation_price('max', true);
            if ($min !== $max) {
                $range = array('min_amount' => (string) round($min * pow(10, $minor)), 'max_amount' => (string) round($max * pow(10, $minor)));
            }
        }
        $rows[] = array(
            'id' => (int) $id,
            'name' => wp_strip_all_tags($product->get_name()),
            'sku' => $product->get_sku(),
            'type' => $product->get_type(),
            'permalink' => get_permalink($id),
            'short_description' => wp_strip_all_tags($product->get_short_description()),
            'description' => wp_strip_all_tags($product->get_description()),
            'is_in_stock' => $product->is_in_stock(),
            'is_purchasable' => $product->is_purchasable(),
            // Native product forms own variants, bundles, grouped items, subscriptions and add-ons.
            'requires_options' => (bool) apply_filters(
                'nexus_mart_3d_requires_product_page',
                !$product->is_type('simple') || $product->has_options() || !empty($product->get_meta('_product_addons')),
                $product
            ),
            'virtual' => $product->is_virtual(),
            'downloadable' => $product->is_downloadable(),
            'categories' => $categories,
            'tags' => nexus_mart_3d_terms($id, 'product_tag'),
            'brands' => array_values($brands),
            'attributes' => $attrs,
            'images' => $images,
            'fixture' => nexus_mart_3d_product_fixture($product, $categories),
            'dimensions' => array('length' => $product->get_length(), 'width' => $product->get_width(), 'height' => $product->get_height()),
            'dimension_unit' => $unit,
            'prices' => array(
                'currency_code' => $currency,
                'currency_minor_unit' => $minor,
                'price' => '' === $product->get_price() ? '' : (string) round($display_price * pow(10, $minor)),
                'price_range' => $range,
            ),
        );
    }
    $logo_id = (int) get_theme_mod('custom_logo');
    $logo = $logo_id ? wp_get_attachment_image_url($logo_id, 'medium') : get_site_icon_url();
    $response = rest_ensure_response(array(
        'items' => $rows,
        'total' => (int) $query->found_posts,
        'total_pages' => (int) $query->max_num_pages,
        'store' => array(
            'name' => html_entity_decode(get_bloginfo('name'), ENT_QUOTES, get_bloginfo('charset')),
            'logo' => $logo ?: '',
            'url' => home_url('/'),
            'currency' => $currency,
            'dimension_unit' => $unit,
            'locale' => get_locale(),
            'direction' => is_rtl() ? 'rtl' : 'ltr',
            'payment_gateways' => nexus_mart_3d_gateway_labels(),
            // Override a UI string dictionary for any additional locale. Keys are the English UI strings.
            'ui_translations' => (object) apply_filters('nexus_mart_3d_ui_translations', array(), get_locale()),
        ),
    ));
    $response->header('X-WP-Total', (string) $query->found_posts);
    $response->header('X-WP-TotalPages', (string) $query->max_num_pages);
    $response->header('Cache-Control', 'no-store');
    return $response;
}

/** Same-origin, self-contained game; each visit reads the actual WooCommerce catalog. */
add_shortcode('nexus_mart_3d', static function ($attributes = array()) {
    if (!function_exists('wc_get_product')) {
        return '<p>' . esc_html__('WooCommerce must be active to display the virtual store.', 'nexus-mart-3d') . '</p>';
    }
    $atts = shortcode_atts(array('height' => '90vh', 'locale' => get_locale(), 'direction' => is_rtl() ? 'rtl' : 'ltr'), $attributes, 'nexus_mart_3d');
    $height = (string) $atts['height'];
    if (!preg_match('/^(?:[5-9][0-9]|100)vh$|^[5-9][0-9]{2}px$|^1[0-2][0-9]{2}px$/', $height)) {
        $height = '90vh';
    }
    $game_locale = preg_match('/^[a-zA-Z]{2,3}(?:[-_][a-zA-Z0-9]{2,8}){0,3}$/', (string) $atts['locale']) ? sanitize_text_field($atts['locale']) : get_locale();
    $game_direction = in_array($atts['direction'], array('ltr', 'rtl', 'auto'), true) ? $atts['direction'] : (is_rtl() ? 'rtl' : 'ltr');
    $catalog_url = rest_url('nexus-mart/v1/catalog');
    $content_language = apply_filters('wpml_current_language', null);
    if (function_exists('pll_current_language')) {
        $content_language = pll_current_language('slug') ?: $content_language;
    }
    if ($content_language && is_string($content_language)) {
        $catalog_url = add_query_arg('lang', sanitize_key($content_language), $catalog_url);
    }
    $src = add_query_arg(array(
        'store' => home_url('/'),
        'endpoint' => $catalog_url,
        'game_version' => '4.1.0',
        'locale' => $game_locale,
        'direction' => $game_direction,
        'cart_api' => rest_url('wc/store/v1/cart'),
        'checkout' => wc_get_checkout_url(),
        'cart_page' => wc_get_cart_url(),
    ), plugins_url('assets/index.html', __FILE__));
    return sprintf(
        '<iframe title="%s" src="%s" style="display:block;width:100%%;height:%s;min-height:480px;border:0;border-radius:8px;background:#14262b" allow="fullscreen; camera; gamepad" loading="eager"></iframe>',
        esc_attr(get_bloginfo('name') . ' — Virtual store'),
        esc_url($src),
        esc_attr($height)
    );
});
