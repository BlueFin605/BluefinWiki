# Frontend — BlueFinWiki

What this is: the Angular SPA — editor, page tree, boards, admin panels, auth UI. Served via `ng serve` locally (through Aspire) and as a CloudFront + S3 static site in production.

Built with: Angular 21 (standalone components, Angular Material, Angular CDK), CodeMirror for the Markdown editor, `amazon-cognito-identity-js` for auth, Jest for unit tests.

Note: `frontend/README.md` is the unedited Angular CLI boilerplate readme — it's accurate for basic `ng` commands but doesn't describe this app; treat this SYSDOC and the source as authoritative instead.

## Where things are

- `src/app/core/` — app-wide singletons (auth, HTTP, guards, etc.). `core/realtime/` is the WebSocket client plus the `PageUpserts` stream that boards, tree rows and breadcrumbs patch from; `core/api/invalidation.ts` documents the invalidation tags. Message contract: root `../SYSDOC.md` "Realtime updates".
- `src/app/features/` — one folder per feature area: `admin`, `ai`, `attachments`, `board`, `editor`, `page-types`, `pages`, `search`, `settings`, `tags`, `callback`, `errors`, `not-found`
- Navigation — there is no account menu and no `/more` page. `features/pages/side-nav.ts` sits under the page tree in the side panel and holds Admin (admins only), Settings, the email, the version and the only Sign out. Below 1024px the menu button opens that panel.
- `/settings` (`features/settings/`) is for everyone signed in and holds their own account and the version; `/profile` redirects to it. `/admin` (`features/admin/admin-page.ts`) is for admins and leads to the `/admin/...` screens. Both are full pages outside the tree, with a back control.
- `src/app/core/updates/` — looks for a new version on opening, on returning to the app and every four hours, and offers it (`update-bar.ts`, above the app in `app.html`). It never reloads unless asked.
- `src/app/shared/` — shared components/pipes/directives
- `src/app/testing/` — test utilities
- `src/environments/` — environment config (dev/production), populated by `scripts/build-env.mjs`
- `ngsw-config.json` — Angular service worker config (production builds only)

## Running / using this area

- Dev server: normally started by Aspire (see `../aspire/SYSDOC.md`), not run standalone. If needed directly: `npm start` (wraps `ng serve`, respects `$PORT`, defaults to 5173).
- Unit tests: `npm test` (Jest). `npm run test:watch` for watch mode.
- Type-check only: `npm run type-check`.
- Production build: `npm run build:prod` (runs `scripts/build-env.mjs` first to inject environment values, then `ng build --configuration production`).
- Version: `build-env.mjs` takes `NG_APP_BUILD_VERSION` (`#<run> (<commit>)`, shown without the `#`) and stamps the build date.
- Jest finds no tests when the checkout sits under a folder whose name starts with a dot; pass `--testMatch "**/src/**/*.spec.ts" "**/scripts/**/*.spec.mjs"` there.
- `ng build --configuration service-worker-test` builds the local-sign-in app with a service worker, for the updates browser test.
- E2E coverage for this app lives in `../e2e/`, not here — see `e2e/SYSDOC.md`.
