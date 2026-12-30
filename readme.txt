=== Nexus Mart 3D ===
Contributors: ildrm
Tags: woocommerce, threejs, virtual store, rtl, shopping
Requires at least: 6.4
Requires PHP: 7.4
Stable tag: 4.1.0
License: MIT

A universal, catalog-driven 3D WooCommerce game storefront.

== Installation ==
1. Ensure WooCommerce is installed and active.
2. Upload this ZIP through Plugins > Add New > Upload Plugin, then activate it.
3. Add [nexus_mart_3d] to a WordPress page.
4. Optional: [nexus_mart_3d height="90vh" locale="fa_IR" direction="rtl"].
5. Configure and enable your payment gateways in WooCommerce > Settings > Payments, and test using the gateway's sandbox/staging environment.

== What's new in 4.1.0 ==
- Replaced 150 procedural look-alikes with 12 actual robot simulation models, sourced from MuJoCo Menagerie with model-specific licenses and source links in the studio. Six humanoids and six quadrupeds, native joint geometry, anatomically constrained knee flexion, and IK-derived Idle, Walk and Run preview. Model size and distance-based gait playback. Real G1 store NPCs use lower-detail source geometry.
- No unverified fictional assets are bundled. The licensed GLB import option remains. WebGL is recommended; software fallback has reduced surface detail and may be slower. Animations are game kinematics, not official motion capture.
- Six locomotion rig families, actual-speed animation, gradual acceleration/stopping, inverse-kinematic foot/knee motion, improved body proportions and details.
- New natural retail lighting, material finishes, storefront, greenery and signage.
- Gamepad API dual-stick controls, D-pad, standard controller actions, generic joystick axis assignment and adjustable dead zones. Requires browser/device support.
- Optional two-hand MediaPipe tracking, explicit permission, local processing, pinch-to-engage with separate movement and camera hands, swap roles, neutralize movement on lost tracking, stop camera on hide/disable.
- Optional session-local self-contained GLB avatar up to 25 MB with Idle, Walk and Run animation clips, requiring WebGL 2. Merchant/player supplies only assets they own or license. No external GLB resources or file upload.
- English, Persian and Arabic controls UI. Existing dynamic WooCommerce catalog, mutually dependent map facets and native checkout integration remain unchanged.

== What's new in 3.1.0 ==
- All five map filters are mutually dependent and generated from the current WooCommerce catalog; category, product type, brand, attribute and tag choices and distinct matching product counts adapt to any selection or search.
- Map, floor counts and product results update together. Selected fields retain valid alternatives and incompatible selections remain clearable.
- Category hierarchies, multiple brands, unique term IDs and taxonomy-qualified attribute values are retained. New or removed catalog terms are reflected on refresh without any predefined retail-specific filter lists.

== What's new in 3.0.0 ==
- Large 68 m retail halls with a 12 m central promenade and minimum 5.7 m separation between merchandise rows.
- Detailed articulated humanoid robot, animated NPC shoppers and service staff, seating, illuminated signs, richer fixtures and camera collision avoidance. Three camera modes, including full avatar view. Activity and graphics preferences.
- English, Persian and Arabic interface, automatic WordPress locale/direction, explicit RTL/LTR selection, locale-aware money, normalized Persian/Arabic search and physical game keyboard codes. Other languages use the correct direction with English UI fallback; translate UI with the nexus_mart_3d_ui_translations filter.
- Full same-origin WooCommerce Store API cart synchronization for simple products (add, change quantity, remove, update totals) with security nonce refresh. WooCommerce owns all payment processing and order records.
- Dynamic payment method IDs from the cart, with labels from enabled WooCommerce gateways. Native checkout determines actual gateway availability by merchant settings, customer, shipping and cart.
- Native WooCommerce product page is used for variable products, subscriptions, grouped/bundled products and products requiring option selection. Extension-specific forms and cart validation remain intact. Use nexus_mart_3d_requires_product_page to mark additional extension products.
- Dynamic category hierarchy, all catalog-visible products, attributes, types, brands, tags, prices, stock, images and dimensions. No fixed catalog limit. Product and category display overrides remain supported.
- The checkout island and store map lead to the bag; native checkout handles coupons, shipping, taxes, customer details and supported payment methods. No payment information is collected by the game.

== Payment methods ==
This plugin does not invent or register substitute payment gateways. It uses the store's installed, enabled WooCommerce gateway extensions, including supported card processors, wallets, bank transfers, cash on delivery and local/regional gateways. Install and configure the payment extension appropriate to your store. Real payment and checkout occur on the native WooCommerce checkout page. The hosted demo is fictional; its bag never takes payment or creates orders.

== Product presentation ==
The avatar walks or runs around dynamically generated departments. Search/filter by category, product type, brand, attributes or tag; select a product or map point and teleport. Shelf display formats include shelves, clothing rails, podiums, tool walls, counters, bins and kiosks. Actual WooCommerce images are used where accessible. Automatically generated models are representative, not exact 3D scans. Product/category editor display preferences override automatic classification. Add custom taxonomy names with the nexus_mart_3d_brand_taxonomies filter.

== Internationalization ==
The shortcode honors the active WordPress locale and direction by default. Change language/direction in game settings, or pass locale and direction shortcode attributes. Built-in UI languages: English, Persian, Arabic. WordPress/WooCommerce remains the source of product titles, taxonomies and prices. The optional nexus_mart_3d_ui_translations filter receives an English-keyed string dictionary and locale. WPML/Polylang language context is forwarded when supplied; merchant-specific multilingual behavior must be tested. No external font or JS service is required for ordinary browsing. Optional camera mode downloads pinned MediaPipe code/model from jsDelivr and Google; custom GLB mode downloads a pinned Three.js loader. Camera frames are processed locally. HTTPS and appropriate browser permissions are required. The plugin iframe allows camera and gamepad access, subject to the merchant/site Permissions-Policy. Hardware camera/controller/console and real WooCommerce tests must be conducted on staging.

== Compatibility notes ==
Requires current WooCommerce Store API functionality and normal first-party WooCommerce session cookies. The shortcode serves from the same origin as the store. If REST API or cookies are blocked by a security/caching plugin, checkout/cart cannot sync; adjust the merchant configuration without disabling security. WooCommerce checkout and cart use native APIs/URLs. The hosted external catalog preview is read-only. No API credentials, card data, billing fields or order settings are exposed by the catalog endpoint. Validate installation, logged-in and guest cart, variable products, taxes/shipping, coupons and each enabled payment gateway on staging before production.

== Changelog ==
= 4.1.0 =
12 source-verified robot models; OEM-derived visual geometry, source licenses, native-joint kinematic motion, movement preview and low-detail source mesh fallback.
Fixed WooCommerce cart requests in browsers and kept map search results clickable in narrow page embeds.

= 4.0.0 =
150 original avatar options, improved rigs/retail architecture, gamepad and optional local two-hand camera input, licensed GLB support.
= 3.1.0 =
Interconnected catalog-driven map facets, matching counts, stable term identities and catalog refresh handling.
= 3.0.0 =
Spacious floor layout, humanoid and ambient population, responsive RTL/LTR, native WooCommerce shopping cart/checkout, graphics and camera upgrades.
= 2.0.0 =
Catalog-driven multi-industry fixtures, dynamic data and cross-floor navigation.
