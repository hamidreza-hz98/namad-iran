# Task 23: security, performance and accessibility audit

Audit date: 2026-11-20. Local Windows environment: Node 24.15.0, npm 11.12.1, Next.js 16.4.6, MongoDB 8.0.1. The browser measurements used the in-app Chromium browser against `next start` on loopback, with the browser cache disabled, no network or CPU throttling, the default empty content and no connected database. Values are a single observation on this machine, not field data or a benchmark.

## Security review

- Admin pages and APIs verify the server-side session; mutations and login/logout check the exact configured Origin. Session tokens are random, stored as hashes, expire, and use HTTP-only, same-site cookies. Login has database-backed account and global attempt limits; public forms have global and per-contact limits. Neither limiter is an IP-based edge defense.
- JSON and multipart readers enforce byte caps before parsing. Uploaded images are signature-checked, pixel-limited, decoded and re-encoded as WebP; originals are not served. Attachments require an authorized session and linked message, use generated download names, `attachment`, `no-store`, `nosniff`, same-origin resource policy and a sandbox CSP. PDF parsing rejects the known active-content constructs listed in the attachment service; this is not a general-purpose proof that every possible PDF is harmless.
- Untrusted copy is rendered as React text. External links use URL validation; the only JSON-LD insertion escapes `<`. API exception paths return generic error messages. Credentials are supplied through environment variables; avoid putting them in source control or logs.
- Added response headers for `nosniff`, frame denial, restrictive referrer and permission policies, and a partial CSP limiting framing, objects, base URLs and form destinations. Disabled the Next.js identifying response header. HTTP integration tests also check that the stricter attachment-specific CSP and download controls survive the global headers.
- **Deployment boundaries:** The partial CSP does not restrict script sources and is not a nonce-based XSS defense; introducing a strict CSP requires coordinated Next.js/MUI nonce support and a separate compatibility audit. TLS termination and HSTS belong in the production proxy. Apply trusted edge limits for requests, search, upload size and concurrent decoding; global application limits can be exhausted by an attacker and are not a substitute for per-client WAF controls. Keep MongoDB private and provision least-privilege credentials and backups. The application cannot prevent a direct database administrator from bypassing its validation or cache invalidation.

## Local browser profile

One cache-disabled reload per viewport, with a warm local production server and default demo art. Chromium CDP returned these approximate observations:

| Viewport   | DOMContentLoaded | HTML transfer | JavaScript transfer | CSS transfer | Font transfer |
| ---------- | ---------------: | ------------: | ------------------: | -----------: | ------------: |
| 390 × 844  |           212 ms |       9,307 B |           216,291 B |      7,951 B |      77,596 B |
| 1440 × 900 |           488 ms |       9,307 B |           225,877 B |      7,951 B |      77,596 B |

Transfer totals are the encoded bytes reported for completed same-origin responses observed at sampling time, including response overhead; browser-extension requests are excluded. The desktop run also observed 3,201 B of fetch responses. The differing times are not a valid mobile-versus-desktop performance comparison: both used the same unthrottled computer, and browser extensions and background work may affect the samples. The profile did not measure LCP, CLS, INP, production images, database load, a physical mobile device or a slow connection. Repeat using representative published images and data, real devices or controlled throttling, and field metrics before setting production budgets.

The home page uses server-rendered content and CSS-driven decorative motion; image variants are pre-generated WebP, responsive `srcSet` is used for key views, secondary imagery is lazy-loaded, and image containers reserve space. The public shell and MUI still contribute client JavaScript; 216–226 kB of script transfer in this sample is an optimization opportunity rather than a claim of a minimal bundle. Search suggestions use a debounce and cancellation rather than polling. Cached public reads and targeted invalidation are documented in the README. Horizontal overflow was absent in the tested 320, 390 and 1440 CSS-pixel home viewports.

## Accessibility review

The document declares Persian and RTL; keyboard navigation exposes a skip link, named menu and search controls. Browser testing verified menu opening, Escape and focus restoration. The reduced-motion browser setting disables the package-lid animation. Existing interaction tests exercise catalog/gallery keyboard navigation, Escape, focus restoration, and touch gesture handlers. Added explicit accessible dialog roles and modal states for both navigation drawers and removed references to unmounted controlled elements. The search test and navigation-dialog tests cover these semantics.

Approximate contrast of opaque theme token pairs, calculated from sRGB relative luminance: primary text `#f2f4ed` on `#101819` 16.23:1; secondary text `#c2cec6` on `#101819` 11.09:1; dark text `#18211d` on the gold button `#e5c996` 10.30:1. These checks do not establish contrast for every glass layer, image, interaction state or user-supplied content. Test those combinations and real screen readers, touch gestures and focus order on actual mobile devices with representative data before release. No automated WCAG conformance claim is made.
