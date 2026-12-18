# Sophorn Lim — Dynamic Website & Content Manager

Bilingual (English / Khmer) personal website and admin CMS built with **React 19 + Vite + Tailwind CSS v4** on the front end and **Node.js + Express + PostgreSQL (Neon)** on the back end.

The public site (`/`, `/gallery.html`, `/news.html`) is a React single-page app that reads its content from `/api/content?lang=`. The admin panel (`/sophorn`) is a separate React app protected by a session cookie and backed by the `/api/admin/*` API.

## Features

- **Public pages** — `/`, `/gallery.html`, `/news.html` rendered by React from the database
  (English by default, Khmer via `?lang=km` or the language switcher; the choice is
  remembered in an `sl-lang` cookie and `localStorage`). Keeping the original visual
  design and behaviours: page-wide search, coverflow gallery, gallery filter + lightbox,
  achievements "Read more" dialog, reveal animations and mobile navigation.
- **Bilingual content** — every editable text has EN and KM fields. Khmer falls
  back to English when left empty, but the layout/labels are always localized.
- **Admin CMS** (`/sophorn`) —
  - Site settings: SEO & sharing, profile & contact, hero, summary, section
    headings, footer, extra headings (EN/KM).
  - Collections: experiences (with bilingual bullet points), summary facts,
    summary stats, education, certifications, skill groups, skills, languages,
    references, achievements, gallery photos, knowledge signals and categories.
  - Reorder (move up / down), show/hide toggles, instant search, modal editors
    with validation and an image picker.
  - Media library: drag & drop multi-upload, preview, copy URL, delete.
  - Account: change display name/username and password, view session info.
  - Recent activity log and content counts on the dashboard.
  - English / Khmer admin interface (profile menu → language flags) plus dark mode
    and a collapsible sidebar, both remembered in `localStorage`.
- **Security** — bcrypt password hashes, random session tokens stored hashed
  (SHA-256) with `HttpOnly`/`SameSite=Lax` cookies, login rate limiting
  (10 attempts / 15 min), same-origin + `X-Requested-With` checks on all
  state-changing admin requests, Helmet security headers with CSP, strict
  table/column whitelisting for CRUD, validated image uploads only.

## Requirements

- Node.js **20.19+** (or 22.12+) — required by Vite 8
- A PostgreSQL database (hosted Neon by default; any Postgres 14+ works).
  The connection uses TLS verification — set `sslmode=verify-full` in
  `DATABASE_URL` (or `DATABASE_SSL=false` for a local server without TLS).

## Quick start

```bash
npm install
# 1. Create .env (copy .env.example) and fill in DATABASE_URL + ADMIN_* values
# 2. Create tables + seed all content + create the admin account
npm run seed
# 3. Build the React apps
npm run build
# 4. Start the Express server (serves the API, dist/ and asset folders)
npm start
```

Then open:

- Website: <http://localhost:3000/>
- Admin: <http://localhost:3000/sophorn> — sign in with the `ADMIN_USERNAME` /
  `ADMIN_PASSWORD` from `.env` (change the password in **Account** after the
  first sign-in).
- Health check: <http://localhost:3000/api/health>

### Development

Run the API and the Vite dev server in two terminals:

```bash
npm run dev:server   # Express API on http://localhost:3000 (watch mode)
npm run dev          # Vite dev server on http://localhost:5173
```

Open <http://localhost:5173/> for the public site and
<http://localhost:5173/sophorn> for the admin panel. Vite proxies `/api`,
`/uploads`, `/Photos`, `/logo` and `/fonts` to the Express server. If the API
runs on another port, set `VITE_API_TARGET` (defaults to `http://localhost:3000`).

### Scripts

| Script | Purpose |
| --- | --- |
| `npm run dev` | Start the Vite dev server (React public site + admin, hot reload). |
| `npm run dev:server` | Start Express with Node's watch mode (restarts on server changes). |
| `npm run build` | Build both React apps into `dist/` (`index.html`, `admin.html`, hashed assets). |
| `npm start` | Start Express; serves the API, the built front end from `dist/` and static assets. |
| `npm run seed` | Apply `server/schema.sql`, seed content **if empty**, ensure the admin account exists. |
| `npm run seed:force` | Apply schema and replace **all** site content with the bundled seed (admin account is kept). |
| `node server/seed.js --reset-admin` | Also reset the admin username/password from `.env`. |

## Environment variables (`.env`)

| Variable | Description |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string, e.g. `postgresql://user:pass@host/db?sslmode=verify-full`. |
| `DATABASE_SSL` | `true` (default) for hosted databases with verified TLS; `false` for local Postgres without TLS. |
| `PORT` | HTTP port (default `3000`). |
| `NODE_ENV` | Leave unset for local development; set to `production` in the shell/host environment when deploying (not in `.env` — `NODE_ENV=development` in `.env` would make `vite build` emit a development React bundle). |
| `COOKIE_SECURE` | Set to `true` when the site is served over HTTPS (automatically on when `NODE_ENV=production`). |
| `ADMIN_USERNAME` / `ADMIN_PASSWORD` | Initial admin account used by the seed script (password must be ≥ 8 characters). |
| `SESSION_DAYS` | Admin session lifetime in days (default `7`, max `30`). |
| `VITE_API_TARGET` | Optional dev-only proxy target for `/api` (default `http://localhost:3000`). |

`.env` is git-ignored and must never be committed.

### Vercel image uploads

Vercel deployments store uploaded media in Vercel Blob so images persist across
deployments. In the Vercel project, create a **public** Blob store and connect it
to the Production environment with a `BLOB_READ_WRITE_TOKEN`, then redeploy.
Local deployments continue to save uploads in `public/uploads`.

## Admin guide

1. **Site settings** — text that frames the pages: page titles, meta
   descriptions, Open Graph image, canonical site URL, contact details, hero
   copy, section intros, footer text and extra headings. Save per tab; changes
   appear on the public site after a reload.
2. **Content collections** — add, edit, reorder (↑/↓) and show/hide items. The
   eye button hides an item from the public site without deleting it. Deleting
   an item is permanent (a confirmation dialog is shown).
3. **Experiences** — each role has bilingual title, organisation, date range and
   an ordered list of bilingual bullet points.
4. **Skills** — grouped by skill group; reorder skills inside a group and manage
   groups from **Skill groups**.
5. **Gallery** — each photo has a thumbnail (required), optional full-size
   image, alt text and caption (EN/KM), optional "Date taken" (drives the year
   filter chips and date caption; undated photos get the "Undated" chip), and
   "Include in home page coverflow".
6. **Knowledge signals / categories** — signals belong to a category slug;
   categories in use cannot be deleted until their signals are moved/deleted.
   The category slug is auto-generated from the English label for new items and
   can be edited.
7. **Media library** — upload JPG, PNG, WebP, GIF or AVIF images up to 15 MB
   each; files are stored in `public/uploads/` and served from `/uploads/...`.
   Use **Choose image** in any image field to pick from the library or upload a
   new file. Uploads require a writable local disk and are disabled on Vercel
   (see **Deploying** below).
8. **Account** — update the display name/username or change the password
   (changing the password signs out other sessions).

### Admin routes

The admin app uses hash routing (`/sophorn#/dashboard`):
`dashboard`, `settings` (with per-tab URLs such as `#/settings/seo`),
`experiences`, `summary-facts`, `summary-stats`, `education`, `certifications`,
`skill-groups`, `skills`, `languages`, `references`, `achievements`,
`gallery-photos`, `signals`, `signal-categories`, `media`, `account`.

### Before going live

- Set **Site settings → SEO & sharing → Canonical site URL** to the real
  `https://` domain (the placeholder is `https://example.com`). Canonical/OG
  URLs and `/sitemap.xml` use this value — `/sitemap.xml` returns 404 until it is set.
- Set `NODE_ENV=production` and serve behind HTTPS (the admin session cookie is
  `Secure` in production).
- Run `npm run build` after every frontend change before restarting the server;
  `dist/` is generated and git-ignored.
- On a self-hosted server, `public/uploads/` must be writable and persistent (or
  adapt `server/routes/admin.js` media storage to an object store). Uploaded
  files are excluded from git by `.gitignore`.

## Deploying (GitHub + Vercel + Neon)

The database lives on Neon, so the site can run on Vercel with no database
migration. The repository ships `vercel.json`, `api/index.js` (the serverless
entry that exports the Express app from `server/app.js`) and a Vite build hook
that copies `public/logo`, `public/fonts` and `public/Photos` into `dist/` so
Vercel's CDN can serve them. Local usage (`npm start` / `npm run dev`) is
unchanged.

### 1. Push to GitHub

`.gitignore` already excludes `.env`, `node_modules/`, `dist/` and runtime
uploads, so secrets stay local.

```bash
git init -b main
git add .
git commit -m "Initial commit"
git remote add origin https://github.com/<your-user>/<your-repo>.git
git push -u origin main
```

### 2. Import the repository on Vercel

1. In Vercel choose **Add New → Project** and import the GitHub repository.
2. Framework preset: **Vite** (also pinned in `vercel.json`). Build command
   `npm run build`, output directory `dist`.
3. Add these **Environment Variables** (Production and Preview):

   | Variable | Value |
   | --- | --- |
   | `DATABASE_URL` | Neon **pooled** connection string (host contains `-pooler`), e.g. `postgresql://user:pass@ep-xxx-pooler.region.aws.neon.tech/neondb?sslmode=require` |
   | `DATABASE_SSL` | `true` |
   | `COOKIE_SECURE` | `true` |
   | `SESSION_DAYS` | optional, default `7` |

   Do not set `PORT` and do not put `NODE_ENV=development` anywhere. Vercel runs
   `npm run build` itself.
4. Deploy. The site is available at `https://<project>.vercel.app`. After
   attaching a custom domain (Vercel → Settings → Domains), update **Site
   settings → SEO & sharing → Canonical site URL** in the admin panel.

Run schema/seed commands (`npm run seed`) locally only — never on Vercel.

### How routing works on Vercel

- `dist/` (`index.html`, `admin.html`, hashed assets, logo, fonts, photos) is
  served from the CDN. `vercel.json` rewrites `/gallery`, `/gallery.html`,
  `/news`, `/news.html` and unknown paths to `/index.html`, `/sophorn` and
  `/sophorn/` to `/admin.html`, and redirects `/admin` → `/sophorn` (302).
- `/api/*`, `/robots.txt` and `/sitemap.xml` are rewritten to the `api/index.js`
  serverless function (same Express app as local).
- Security headers (CSP, HSTS, etc.) and cache rules are set in `vercel.json`
  for static responses; Express/Helmet handles them for function responses.

### Vercel limitations

- **Media uploads are local-only.** Vercel functions have a read-only,
  ephemeral filesystem and a ~4.5 MB request body limit, so
  `POST /api/admin/media/upload` returns HTTP 503 on Vercel. Upload images while
  running the server locally, or use external image URLs in content fields
  (full `https://...` URLs are accepted). Locally uploaded files live in
  `public/uploads/` on that machine and are not served by Vercel. To enable
  cloud uploads later, wire the upload endpoint to Vercel Blob, Cloudinary or
  S3.
- Login rate limiting uses an in-memory store per serverless instance, so limits
  are approximate across instances (fine for a single-admin site).

## Project structure

```
index.html                 Public SPA entry (Vite)
admin.html                 Admin SPA entry (Vite, served at /sophorn)
vite.config.js             Vite config: React, Tailwind CSS, dev rewrites + API proxy, static asset copy
vercel.json                Vercel config: SPA/API rewrites, redirects, headers, cache rules
api/
  index.js                 Vercel serverless entry: exports the Express app from server/app.js
src/                       React front end
  main.jsx                 Public entry: mounts <App /> and imports styles.css
  App.jsx                  Public app: language state, content fetch, routes
  styles.css               Tailwind CSS v4 import + public design system
  components/              SiteHeader, SiteFooter, Coverflow, PhotoPop, Typography
  pages/                   Home, Gallery, News
  lib/                     content.js, motion.js, seo.js (content helpers, motion, meta/JSON-LD)
  i18n/km.js               Public site Khmer UI dictionary
  shared/format.js         Date / bytes formatting shared by both apps
  admin/                   Admin CMS app (entry: admin.html → admin/main.jsx)
    App.jsx                Auth state machine (boot → login → shell)
    Shell.jsx              Sidebar, topbar, profile menu and hash router
    main.jsx               Entry: theme preferences, admin styles, React root
    components/            SchemaForm, MediaPicker, Modal, Confirm, Toast, ProfileMenu, Icon, ui
    pages/                 Login, Dashboard, Settings, Collection, Experiences, Skills, Media, Account, NotFound
    services/api.js        fetch wrapper for /api/admin
    config/schema.js       Resource + settings form definitions
    i18n/                  index.js (EN/KM lookup + switcher) + km.js (dictionary)
    styles/                admin.css, admin-views.css
public/                    Static files (served by Express locally, copied to dist/ at build for Vercel)
  logo/                    Logo image (served at /logo/...)
  fonts/                   Khmer font files (served at /fonts/...)
  Photos/                  Gallery + section images (served at /Photos/...)
  uploads/                 Runtime media uploads, local only (git-ignored except .gitkeep)
server/                    Express API
  app.js                   Express app: security headers, SEO helpers, API routes, dist/ + asset mounts
  index.js                 Local server entry: listens on PORT, logs URLs, graceful shutdown
  db.js                    pg pool (TLS) + query helper
  schema.sql               Tables, constraints, indexes, updated_at triggers
  seed.js                  Schema apply + idempotent/force seed + admin bootstrap
  data/seed-content.json   Bundled site content (EN + KM)
  lib/
    auth.js                Sessions, cookies, requireAuth / requireAjax
    content.js             getContent(lang) DB loader + EN→KM fallback
    util.js                Helpers: asyncHandler, HttpError, toId, logActivity
  routes/
    public.js              /api/health, /api/content
    auth.js                /api/admin login/logout/me/account
    admin.js               /api/admin CRUD, reorder, settings, media, dashboard
dist/                      Production build output (generated by `npm run build`, git-ignored)
```

> The legacy vanilla admin/public sources, original static pages, old section
> photo copies, one-off logo/portrait scripts and unused stock clips were moved
> out of the project to `..\Sophorn Lim-archive\`. Nothing in the running app
> depends on that folder.

## Notes

- The public app fetches `/api/content?lang=en|km` on load (`Cache-Control: no-store`
  for content), so content edits appear on the next reload without rebuilding.
  Frontend code or style changes require `npm run build` (or the Vite dev server).
- Express only serves an allow-list of static mounts (`/assets` from `dist/`,
  `/logo`, `/fonts`, `/Photos`, `/uploads`). Public page routes (`/`, `/index.html`,
  `/gallery`, `/gallery.html`, `/news`, `/news.html`) return the built
  `dist/index.html`, and `/sophorn` returns `dist/admin.html`; `/admin` redirects
  to `/sophorn`. On Vercel the equivalent routing lives in `vercel.json`.
- Tailwind scans only the public app files (`src/App.jsx`, `src/main.jsx`,
  `src/components`, `src/pages`, `src/lib`) via `@source` in `src/styles.css`.
  Admin styles are plain CSS imported by `src/admin/main.jsx`.
- Khmer text in the PowerShell console may show as `?`; files are UTF-8 — use a
  UTF-8 capable viewer/editor.
- Run the site behind a reverse proxy that sets `X-Forwarded-For`; `trust proxy`
  is enabled so login rate limiting keys on the real client IP.
