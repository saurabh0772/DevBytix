# DSA Compass · DSA Mastery 566

A responsive, full-stack practice roadmap with 566 curated questions, 31 topics, five learning levels, authentication, difficulty/topic/status filters, search, bookmarks and cross-device progress.

## Architecture
- Frontend: HTML, CSS, JavaScript (`public/`), served via **Cloudflare Pages**. No third-party auth SDK required.
- Backend: Cloudflare Pages Advanced Mode Worker (`src/worker.mjs` → `public/_worker.js`), same origin `/api/*`; handles authentication, reads catalog and writes user progress.
- Database: **Cloudflare D1 (SQLite)**. `sql/setup.sql` creates user, session, password-reset, catalog and progress tables, and seeds all 31 categories and 566 questions.
- Authentication: PBKDF2-SHA256 password hashing (Web Crypto API) with `HttpOnly`, `SameSite=Lax` session cookies stored as SHA-256 hashes in D1 (`dsa_sessions`). Optional Google OAuth (`GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET`) and Resend password reset (`RESEND_API_KEY` / `RESET_FROM_EMAIL`) are automatically shown in the UI when configured.
- Cloudflare serves static assets, Pages Worker API, and D1 database from a single Cloudflare Pages deployment (`https://devbytix.pages.dev`).

## 1. Local setup & run
In terminal (Node 22+):

```bash
npm install
npm test
npm run dev
```

`npm run dev` builds platform logos and `public/_worker.js` (`scripts/build.mjs`), initializes the local D1 database (`sql/setup.sql`), and starts `wrangler pages dev` at `http://localhost:8788`.

If you want to enable optional Google OAuth or password reset emails locally, copy `.dev.vars.example` to `.dev.vars` and fill in the values (do not commit `.dev.vars`):

```bash
cp .dev.vars.example .dev.vars
```

## 2. Create and seed remote Cloudflare D1 database
1. Log in to Wrangler and create the D1 database:

```bash
npx wrangler login
npx wrangler d1 create dsa-compass
```

2. Copy the `database_id` printed by `wrangler d1 create dsa-compass` into `wrangler.jsonc` under `d1_databases[0].database_id`.
3. Apply `sql/setup.sql` to your remote D1 database (safe to rerun; preserves user accounts and progress):

```bash
npm run db:init:remote
```

## 3. Deploy to Cloudflare Pages
```bash
npx wrangler pages project create devbytix --production-branch=main
npm run deploy
```

Wrangler will deploy both the static frontend and `public/_worker.js` with the `DB` D1 binding to `https://devbytix.pages.dev`.

## 4. Optional: Google OAuth & Password Reset
- **Google OAuth**: Create a Web Application OAuth client in Google Cloud Console with authorized redirect URI `https://devbytix.pages.dev/api/auth/google/callback` (and `http://localhost:8788/api/auth/google/callback` for local dev). Set secrets:
  ```bash
  npx wrangler pages secret put GOOGLE_CLIENT_ID --project-name=devbytix
  npx wrangler pages secret put GOOGLE_CLIENT_SECRET --project-name=devbytix
  ```
- **Password reset emails (Resend)**: Set secrets:
  ```bash
  npx wrangler pages secret put RESEND_API_KEY --project-name=devbytix
  npx wrangler pages secret put RESET_FROM_EMAIL --project-name=devbytix
  ```

## Features / usage
- Email/password sign up, sign in, sign out (plus optional Google OAuth & password reset).
- Home → DSA Mastery 566 → 31 expandable topic groups & nested patterns.
- **Company Wise Preparation**: Dedicated company-specific tracks (starting with **Infosys SP/DSE** — 179 problems split into **Core (90)** and **Stretch (89)**) with topic/subtopic grouping, multiple platform links, estimated solving time, guide vs coding problem distinction, revision marking, and separate Core/Stretch/Overall progress bars.
- Add more companies by placing a JSON sheet in `data/` and adding it to `COMPANY_FILES` in `scripts/generate-sql.mjs`, then running `node scripts/generate-sql.mjs` and `npm run db:init:remote`.
- Filter by topic, difficulty, platform, status, search title/pattern/platform/objective.
- Mark Not started / Attempted / Solved, mark for revision, and bookmark questions. Progress syncs to Cloudflare D1 across devices. Dark theme preference stored locally.

## Project layout
```
public/                   frontend assets (Cloudflare Pages)
src/worker.mjs            Pages Worker API + D1 auth/storage
scripts/build.mjs         builds platform logos + public/_worker.js
scripts/generate-sql.mjs  generates idempotent sql/setup.sql from data/*.json
sql/setup.sql             Cloudflare D1 (SQLite) schema + seed
data/master-sheet.json    master 566-problem dataset
data/infosys-sheet.json   Infosys Core & Stretch dataset
tests/api.test.mjs        Node + SQLite API/dataset tests
wrangler.jsonc            Cloudflare Pages + D1 config
```
