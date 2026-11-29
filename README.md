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
- Home → DSA Mastery 566 → 31 expandable topic groups.
- Filter by topic, difficulty (Foundation, Easy, Intermediate, Advanced, Expert), status, search title/pattern/platform. Default question order groups by difficulty; Learning order preserves the source sheet's exact sequence.
- Click title or ↗ to open the source question in a new tab. Platform logo is bundled where Simple Icons offers one; otherwise the app uses the domain favicon with text fallback.
- Mark Not started / Attempted / Solved and bookmark questions. Saved problems and per-topic progress sync to Cloudflare D1 across devices with the same account. Dark theme preference stored locally.
- Original sheet URLs and link notes are preserved: some are practice variants or explanations, not exact judge problems. Difficulty is curated and not the judge's official rating. The existing links have not all been revalidated live.

## Project layout
```
public/                 frontend assets
src/worker.mjs          Cloudflare Worker API + D1 auth/storage
scripts/build.mjs       builds platform logos
sql/setup.sql           Cloudflare D1 (SQLite) schema + seed
data/master-sheet.json  original dataset
tests/api.test.mjs      Node + SQLite API/dataset tests
wrangler.jsonc          Cloudflare Worker + D1 config
```
