# Nexus Mart 3D — v4.1
Original Three.js game storefront, built from the live catalog of any WooCommerce store. The hosted static Site starts in a clearly marked, fictional preview. The bundled WordPress plugin runs the same game on the merchant's own origin and adds real cart/checkout integration.

## Experience
- 68-meter-wide floor halls, 12-meter promenade, at least 5.7 meters between merchandise rows, 18-meter display bays, separate services and rest areas. Dynamic floors are generated as needed, up to 6 zones per floor.
- Catalog-driven shelving, rails, podiums, displays, pegboards, bins and kiosks. The most specific assigned category determines location; all category memberships remain searchable.
- Verified real robot assets with kinematic walking/running cycles, browsing service robots, animated wayfinding and inspection focus. GPU physically based materials, shadows, environmental reflections and procedural architecture; Canvas software fallback with smooth projected ellipsoids. Performance and activity controls.
- WASD/arrows move, Shift runs, E inspects or interacts with the nearest service, M opens the map, C opens the bag, V cycles third-person, wide and avatar views. Drag to orbit, wheel to zoom, touch controls. The camera checks fixture clearances. Map searches the entire catalog and teleports across floors; the checkout kiosk opens the shopping bag.
- EN/FA/AR interface, logical RTL and LTR positioning, locale-sensitive numbers/currencies, physical keyboard codes independent of the selected input language, Arabic/Persian keyword normalization, automatic WordPress locale and direction. Unsupported locales retain correct direction with English fallback. Merchants can extend UI translations.
- Real WooCommerce product images, prices, stock, categories, brands, attributes, tags and product dimensions. No fixed catalog-size cap; pagination, abort and visible failure handling. Only the active floor is rendered. The product-level and category-level display override fields are available in WordPress admin.

## Character studio and control methods
Open **Character** (K). The default is Unitree G1. The selectable library contains 12 source-verified, redistributable robots: Unitree G1/H1, Apptronik Apollo, PAL TALOS, ROBOTIS OP3, Booster T1, Boston Dynamics Spot, Unitree Go1/Go2/A1, ANYbotics ANYmal C, and Google Barkour v0. The previous 150 procedural look-alikes are not selectable. The licensed fictional-model tab permits authorized local GLB imports; no unverified characters or unlicensed commercial character meshes are bundled.

Each source comes from the [MuJoCo Menagerie](https://github.com/google-deepmind/mujoco_menagerie/tree/0b8773ab17a2472e819ac366cd9f73d4df352435). Per-model licenses and exact source links are available in the studio and under assets/robots. Native visual geometry and material colors are converted from the original MJCF packages; visual meshes are welded and simplified for interactive use, and texture colors are sampled where present. No collision proxy is substituted for a robot's exterior. Idle/walk/run cycles use numerical inverse kinematics against each model's original joint axes, limits and foot geometry; humanoid knees are constrained to the anatomical bend direction. Gait playback is synchronized to actual traveled distance, with transitions between clips. Gaits are game animations, not manufacturer motion-capture data, physics controllers, or safety-certified real-robot trajectories. Model sizes are preserved; smaller robots walk more slowly. The preview allows rotation and motion selection. CPU-only rendering remains lower detail than GPU WebGL.

For reproducibility, tools/download_robots.py acquires the pinned source revision; tools/export_robots.py generates the articulated data (Python 3, mujoco, numpy, scipy, fast-simplification). See dist/robots/ATTRIBUTION.md.

For a character you own or have licensed, load a self-contained .glb file (25 MB maximum) from Character Studio. It must contain named Idle, Walk and Run clips. This session-local feature needs WebGL 2 and downloads the Three.js GLTFLoader matching bundled Three.js r180; it uses a local file, does not upload it, and rejects external model resource requests. Compressed GLBs requiring separate decoder libraries are not supported.

In **Controls**, connect a browser-exposed game controller. Left stick (or D-pad) moves, right stick turns/tilts, LB/L1, RT/R2 or left-stick press runs, A/Cross inspects, B/Circle goes back, Y/Triangle opens map, X/Square cycles the camera, Start opens bag, Back opens Character. Generic joystick axes and dead zone are configurable. A controller can navigate overlay buttons with the D-pad. The browser/platform must expose the Gamepad API; not every console browser does. Keyboard, mouse and touch still work.

Hand gesture mode is optional. Enable camera explicitly in **Controls**. The left hand pinches thumb/index to establish a neutral point: move up/down/left/right to steer and farther to run; release to stop. Right hand pinches to establish neutral point, then moves to orbit/tilt the camera. Swap hands if preferred. Frames are processed locally by MediaPipe Hand Landmarker, with a 2-hand CPU inference loop throttled to about 12fps; there is no camera-frame upload or recording. The pinned runtime/WASM and model are downloaded from jsDelivr and Google when opted in, so the user's browser must be able to access those hosts. HTTPS, browser permission and a camera are required. Lost/frozen tracking, modal dialogs and hidden tabs neutralize motion; camera capture is stopped on hide or explicit disable. Browser restrictions, hardware performance and lighting may affect recognition.

Implementation references: [Google MediaPipe Hand Landmarker](https://developers.google.com/edge/mediapipe/solutions/vision/hand_landmarker?tab=Web), [MDN Gamepad API](https://developer.mozilla.org/en-US/docs/Web/API/Gamepad_API).

## Interconnected map filters
All five filter dimensions (category, product type, brand, attribute and tag) are generated from the currently loaded store catalog. Any selection or text search recalculates the options and distinct matching product counts in every other field, together with the map markers, result list and floor counts. The selected field keeps valid alternatives, and an incompatible selection remains clearable at zero matches. Category ancestry, term identities, multiple brand assignments and taxonomy-qualified attributes are retained. The catalog is loaded from WooCommerce on entry and refreshed using the catalog refresh control. This index uses the loaded catalog instead of making a network request on every click. The hosted sample catalog is explicitly marked as a demo.

## Install on WordPress
Upload the plugin ZIP using Plugins → Add New → Upload Plugin; activate with WooCommerce installed. Place `[nexus_mart_3d]` on a page. Optional: `[nexus_mart_3d height="90vh" locale="fa_IR" direction="rtl"]`. Default uses the current WordPress locale and direction. The shortcode uses same-origin REST URLs via WordPress functions, including plain-permalink routing, and a self-contained iframe. Product content continues to be managed in WooCommerce (and the current multilingual plugin language context). The game does not duplicate products.

## Cart and payment architecture
The plugin builds a WooCommerce Store API cart URL, cart URL and checkout URL. The game calls GET cart and authenticated same-origin cookie-backed POST add/update/remove item endpoints with Store API Nonce refresh; it does not transmit payment credentials or create independent orders. Server responses are authoritative for quantity, totals and payment method IDs. Existing enabled gateway labels are read-only metadata; final availability is determined by the store's native checkout and depends on country, shipping, cart items, customer and gateway settings.

Configure payment gateways in **WooCommerce → Settings → Payments**. Enable and configure the merchant's gateway extensions as needed (for example card processors, PayPal or other wallets, local bank gateways, transfers or cash on delivery). The game uses the existing gateway ecosystem, not a bespoke gateway registry or duplicate payment form. Native checkout preserves WooCommerce's order, tax, shipping, coupon and customer flows. Complex products (variable, grouped, subscriptions, bundles and product add-ons flagged by the API) open their native product forms, preserving extension-specific validation. Use the `nexus_mart_3d_requires_product_page` filter to designate any additional extension products. Public cross-origin catalog connections on the hosted Site are read-only: the shopper is directed to product pages. Sample checkout is illustrative, never takes payment and never creates orders.

### Localization and extensions
Automatic locale/direction come from the shortcode. English, Persian and Arabic UI are built-in; other locales can provide translated UI strings by returning an English-keyed dictionary from `nexus_mart_3d_ui_translations`, e.g.
```php
add_filter('nexus_mart_3d_ui_translations', function ($strings, $locale) {
    if ($locale === 'he_IL') { $strings['Map'] = 'מפה'; }
    return $strings;
}, 10, 2);
```
The plugin forwards the current language slug when WPML/Polylang supplies one. Multilingual catalog translation and permalink/currency behavior depend on merchant configuration; verify on staging.
The `nexus_mart_3d_brand_taxonomies` filter lets merchants register custom brand taxonomies. `nexus_mart_3d_requires_product_page` supports third-party product form constraints.

## Verification
The avatar/Input tests instantiate and animate every profile, exercise six gait families, test finite poses and movement/idle transitions, and simulate dual-hand tracking and Gamepad API data. Physical cameras, controllers, console browsers and custom GLB assets were not available for end-to-end hardware tests. The shared managed preview was occupied by another project during this build; the browser QA for v4 is limited.
```sh
node tests/catalog-layout.mjs
node tests/commerce-i18n.mjs
node tests/facets.mjs
node tests/avatars-input.mjs
```
Facet tests compare 2,872 ordered two-filter combinations against an independent count calculation and exercise catalog refresh, hierarchical identities, zero matches and multilingual search. Browser QA verified category-first, brand-first, combined type/tag selection and search. Catalog checks use 327 records and a hierarchy with multiple brands across 8 levels, all 7 demo profiles, empty catalogs and repeated-page protection. Layout/commerce checks validate minimum clearances, Persian/Arabic/Hebrew direction, normalized search, money formatting, correct Store API paths, same-origin restriction, nonce renewal, quantity updates and payment methods. Browser QA covered the store, avatar, wider floor overview, Persian and Arabic settings, product search, map teleport, inspection and demo bag. The preview browser used the software renderer; GPU render differences are possible. PHP CLI and a live WordPress/WooCommerce instance were unavailable in this environment, so server integration and each chosen gateway must be validated on the merchant's staging store before production. No live purchase or order was made.

Actual product photos are fetched from the catalog; automatic geometry is representative rather than individual product scans. Configure CORS for remote images if needed, or use same-origin WordPress media. Three.js core is bundled under MIT. Optional camera tracking and custom GLB loading use version-pinned third-party runtime/model downloads; the ordinary store, built-in character roster and gamepad controls do not need those downloads.
