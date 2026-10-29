# Native mobile scroll ownership — 29 October 2026

PR70 was merged but the physical iPhone still felt wrong. Its mobile easing made a second requestAnimationFrame sequence follow coarse scroll events; photograph movement could continue after touch scrolling stopped. Keeping a large viewport surface alone did not remove that ownership problem. Production also did not version mountain-scroll.js with the stylesheet assets, so old script/style combinations could survive a browser cache.

Mobile/touch now has one scroll owner: native CSS animation-timeline: scroll(root block), feature-detected in CSS. The photograph follows the root scroll timeline directly. JavaScript only maintains navigation/measurements and never animates the mobile photo or schedules catch-up frames. Unsupported browsers get a static photograph. Reduced-motion users get no photographic animation. Mobile content entrances are immediately visible, avoiding extra fade/transform work while scrolling. Touch media includes landscape phones/tablets, with desktop descent unchanged.

Keep the scene at large viewport height and stationary gradients/text. A gentler 1.24 maximum scale reduces zoom and raster pressure. Native CSS and JS receive content hashes together. This applies to all scenic public pages and all languages, with no map-engine or saved-library changes.

Official reference: WebKit, A guide to Scroll-driven Animations with just CSS, https://webkit.org/blog/17101/a-guide-to-scroll-driven-animations-with-just-css/ ; Safari26 support: https://webkit.org/blog/17333/webkit-features-in-safari-26-0/ . Native scroll ownership does not establish a physical iPhone FPS benchmark; viewport and synthetic tests must be distinguished from device confirmation.
