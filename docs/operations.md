# Operations and delivery guide

## Prerequisites and local setup

Use Node.js 20.9+ and the locked npm dependencies, a compatible MongoDB server, and an environment capable of running Sharp. From the project directory run `npm ci`, copy `.env.example` to `.env.local`, set `MONGODB_URI` to the intended database and `APP_ORIGIN` to the exact public origin, then run `npm run dev`. The sample origin is for local development; production requires HTTPS, no path, and no trailing slash. The Next server reads `.env.local`; the standalone CLI scripts below use shell environment variables and do **not** load that file automatically. Never commit credentials or use a production database for demos or tests.

Create the initial account only after verifying the target database and backing it up if it is not empty. In a shell, set `MONGODB_URI`, `ADMIN_USERNAME`, and `ADMIN_PASSWORD`, then run `npm run db:index -- --apply` and `npm run admin:bootstrap -- --apply`. The password must contain 12–128 UTF-8 bytes; bootstrap creates one administrator and refuses to overwrite one. Remove credentials from the shell environment afterwards. Account recovery is an operator procedure in the README and requires backup and deliberate verification of the target.

## Isolated demo data

The seed never runs on startup. It requires `--apply`, an explicit non-production environment and a simple loopback `mongodb://localhost/...` or `mongodb://127.0.0.1/...` URI with database name `namad_demo` or `namad_demo_<lowercase-alphanumeric>`. Credentials, URI options, SRV, remote hosts and production mode are rejected. The target must contain **no user collections**. The script refuses to overwrite an existing database, does not drop collections and has no reset operation. It creates deterministic identifiers and fictional, visibly marked examples and a generated illustration, not customer data. It does not create administrator credentials. Timestamps reflect creation time. A failure after writing starts may leave partial demo data; inspect the target and create a fresh empty demo database before retrying.

Example PowerShell, using your own local MongoDB service:

```powershell
$env:MONGODB_URI = 'mongodb://127.0.0.1:27017/namad_demo'
npm run demo:seed -- --apply
npm run db:index -- --apply
```

Point `.env.local` at that demo database to view the examples and bootstrap a separate admin as described above. Do not assume a previously used `namad_demo` is disposable: the empty-collection check intentionally fails even if its contents look familiar. A direct CLI seed does not invalidate caches of an already running app; restart it or let documented cache TTLs expire.

## Test matrix

- `npm run lint`, `npm run typecheck`, `npm test`, and `npm run build` run static checks, unit/component tests and production build. MongoDB integration tests are skipped in the unit command when an isolated test URI is absent.
- `npm run test:integration` starts its own loopback `mongod` in a freshly created OS temporary directory and uses a random test database. It exercises database services and a temporary Next HTTP server, including auth, media, publication, search, forms, attachment protection, state changes and mock SMS. `mongod` must be in PATH or `MONGOD_PATH` must name the executable.
- `npm run test:e2e` starts a separate temporary loopback `mongod`, seeds a random local demo database, checks that a second seed is refused, bootstraps disposable credentials, starts a temporary development server and runs Playwright Chromium browser journeys. It exercises public filter/share URL, search, product and portfolio catalogs, gallery, three forms, upload, product create/edit/delete, inbox status, attachment authorization and simulated SMS. It never uses the caller's `MONGODB_URI`, credentials or SMS provider. It tears down only its own child processes and exact temporary MongoDB directory. Stop other Next servers in this checkout to avoid the `.next` development lock. The runner uses development mode because the application's production Origin validation requires HTTPS; test the production deployment separately behind HTTPS.
- Install the matching Playwright browser once with `npx playwright install chromium`. Alternatively set `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` to a compatible locally installed Chromium/Chrome binary; browser compatibility is then your responsibility. On failure, Playwright retains a local trace in ignored `test-results/`; traces may contain test data. These suites require a working local MongoDB executable and browser and do not send real SMS.

## Architecture, data and content

One Next.js App Router application serves the public RTL catalogue, admin pages and route handlers. MUI/Emotion provides the RTL theme; server-side services validate inputs and use Mongoose. MongoDB collections include categories, industries, attributes, products, projects, services, banners, settings, media, messages, private attachments, administrators, hashed sessions and rate-limit records. Public reads filter publication status and category eligibility. SEO overrides are optional and fall back to current content; `APP_ORIGIN` supplies canonical and sharing URLs. A changed slug is not redirected automatically.

Uploaded image originals are discarded after signature and size checks; three resized WebP binaries live in each MongoDB media document. New media is private until published. Form attachments live in a separate private collection and require authenticated download. Keep the database and backups restricted, encrypted where appropriate and retained according to your policy. Public image caches can retain a previously public image for up to 60 seconds. Reference checks are not transactional; do not use direct concurrent database writes to bypass application validation. Search indexes and token backfill, cache tags and their multi-instance caveats are detailed in README.

## SMS and communication

`SMS_PROVIDER=disabled` is the default. `SMS_PROVIDER=mock` with `SMS_ADMIN_PHONE` simulates success locally and sends no SMS. A Kavenegar adapter is included. Live sending requires explicit authorization and `SMS_PROVIDER=kavenegar`, `SMS_ENABLE_LIVE=1`, `SMS_ADMIN_PHONE`, `SMS_KAVENEGAR_API_KEY`, and `SMS_KAVENEGAR_SENDER` in server-only environment configuration. It uses an eight-second timeout; failures and uncertain results are not automatically retried. The provider API places the key in the request URL: redact outbound URL logs and traces, and never expose the key. Provider-side idempotency is not claimed. The adapter has mocked HTTP tests but has not been verified against a live account. A mock `sent` state is not proof of handset delivery. Public contact details should be filled only with channels the company actually monitors; review file-sharing permissions and customer logo consent before publication.

The adapter targets the provider's documented `sms/send` API. Consult [Kavenegar's official SDK](https://github.com/kavenegar/kavenegar-node) and [request reference](https://www.postman.com/kavenegarrestapi/kavenegar-s-public-workspace/request/u4mi275/send) for account and sender requirements. The tests never call the real endpoint; successful provider acceptance is not delivery confirmation.

## Backup, deployment and rollback

Back up the **entire** intended database, including media binaries, attachments, settings, indexes and authentication collections, using MongoDB's supported backup tools and a verified target. Encrypt and access-control backups. Regularly restore to an isolated database and verify image variants, messages and private attachment access. A restore can overwrite or conflict with existing data depending on options: inspect the destination and backup first; never restore or drop over an unverified production target.

For deployment, review the target and environment, install from the lockfile, run the test suite and `npm run build`, verify database indexes after a backup, then run the built server behind HTTPS with the exact `APP_ORIGIN`. Enforce proxy request/body/concurrency and rate limits, appropriate database isolation and HTTPS/HSTS. Configure shared Next cache and invalidation for multiple instances. Apply configuration and secrets outside the source tree. No production deployment or real SMS is performed by these instructions.

Keep the previous application artifact, configuration and a verified pre-change backup. For rollback, stop routing to the failed version and restore the previous compatible application artifact and configuration. A schema/index or data rollback requires a separately reviewed plan and, if necessary, a tested restore to an isolated target first; do not blindly restore an old database over new customer submissions. Record migration version, timing and operator actions.

## Troubleshooting and acceptance

- Database unavailable: check the URI, network and credentials without exposing secrets; admin operations fail closed. Public static content may fall back to defaults.
- Login/form returns 403: check exact browser Origin and `APP_ORIGIN` and proxy forwarding; production requires HTTPS. Rate-limit 429 needs time or a trusted edge mitigation, not spoofed IP headers.
- A published product is missing: ensure its category and chosen media are public; check filters, indexes and cache propagation. Direct MongoDB edits do not trigger tag invalidation. A changed slug causes the old URL to return 404.
- Image upload fails: use static JPEG/PNG/WebP within documented size/pixel limits; media begins private. Form attachments accept only the documented files and may reject active or encrypted PDFs.
- No real SMS is sent by default: mock is simulation only; inspect inbox state and the provider requirements above.
- Browser test startup failure: verify `mongod`, the Playwright browser binary and that no other Next dev process holds the checkout lock; tests never target a remote database.

Before handoff, verify real company copy and rights, every public/admin flow on mobile and desktop, keyboard/focus/RTL, reduced motion, representative image quality and loading, SEO, form privacy, backup restoration, edge controls and actual notification setup. Re-run the tests on a clean checkout and a production-like HTTPS staging deployment. The project is catalogue-only: there is no checkout or payment. See `docs/audits/task-23.md` for measured local performance and residual security/accessibility limitations.

### Manual acceptance checklist

- [ ] Confirm company name, descriptions, services, addresses and contact channels with the client; verify logo, customer and image publication rights.
- [ ] Test home, category and industry browsing, filtering, search, product and project details, image zoom and both catalog types at mobile and desktop sizes.
- [ ] Test the keyboard, focus return, RTL dialogs, text enlargement, reduced motion and no-result or missing-image states with representative content.
- [ ] Verify administrator login/logout, media conversion and publication, content lifecycle, homepage settings, banners and static/dynamic SEO. Confirm old and unpublished URLs behave as documented.
- [ ] On an isolated staging system submit all three forms, including a test attachment, and verify authorized and anonymous access, inbox states and notification configuration. Use mock mode unless real sending has been explicitly authorized.
- [ ] Verify canonical URLs, sitemap, TLS, proxy limits, shared-cache behavior, backup and restore, rollback plan and monitoring. Test with representative data and on physical devices before launch.

## Home video

The settings screen accepts one authenticated administrator upload, MP4 or WebM, up to 24 MiB. FFmpeg converts the first 30 seconds to H.264/AAC fragmented MP4 at a maximum of 1280×720; output is bounded to 8 MiB and stored in MongoDB. Upload replaces the previous video and resets it to private; explicit publication makes it available on the homepage and range-capable public endpoint. The server needs the platform-compatible `ffmpeg-static` binary installed by `npm ci`; supported deployment platforms must be verified, and the package includes FFmpeg GPL licensing obligations. An upload uses server CPU and memory; use a trusted reverse proxy to limit request size and concurrent uploads. The in-process encoder lock is per process, not distributed. Videos are not retained as originals. There is no separate caption-track upload: use a captioned video and accompanying accessible text where needed. Re-run `npm run db:index -- --apply` for the video collection before production.
