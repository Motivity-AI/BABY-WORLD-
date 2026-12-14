# Baby World — PWA integration

This additive update keeps the existing app and its `babyworld_v1` localStorage key intact.

## Added
- `manifest.webmanifest`: install metadata and app identity.
- `sw.js`: same-origin app-shell caching and offline navigation fallback.
- `icon.svg`: scalable app icon.
- `index.html`: manifest metadata and Service Worker registration.

## Test after deployment
1. Open the GitHub Pages URL over HTTPS while online.
2. Reload once and check the browser's application/service-worker tools.
3. Reopen while offline and verify that the app shell loads.
4. Test installation on Android Chrome and iOS Safari separately.

## Important limits
- Existing records remain in browser localStorage under `babyworld_v1`; they are not encrypted or cloud-synced.
- This change does not add accounts, authentication, multi-parent sync, or server backups.
- The existing weight graph is an illustrative reference, not an official WHO growth chart; it does not calculate LMS z-scores or percentiles.
- External fonts and third-party resources are not cached by the Service Worker.
- The SVG icon is scalable; an iOS-specific PNG touch icon should be added after device testing.
- Service Worker behavior still needs real-browser testing after deployment.
