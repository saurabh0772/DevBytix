import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import worker from '../src/worker.mjs';

const data = JSON.parse(fs.readFileSync(new URL('../data/master-sheet.json', import.meta.url), 'utf8'));
const infosysData = JSON.parse(fs.readFileSync(new URL('../data/infosys-sheet.json', import.meta.url), 'utf8'));
const setupSql = fs.readFileSync(new URL('../sql/setup.sql', import.meta.url), 'utf8');

function createD1Adapter(seed = true) {
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec('PRAGMA foreign_keys = ON;');
  if (seed) sqlite.exec(setupSql);
  return {
    sqlite,
    prepare(sql) {
      const stmt = sqlite.prepare(sql);
      let args = [];
      return {
        bind(...values) {
          args = values;
          return this;
        },
        async first() {
          return stmt.get(...args) ?? null;
        },
        async all() {
          return { results: stmt.all(...args) };
        },
        async run() {
          const info = stmt.run(...args);
          return { success: true, meta: { changes: info.changes } };
        }
      };
    }
  };
}

function req(path, method = 'GET', body, cookie, extraHeaders = {}) {
  const headers = { ...extraHeaders };
  if (cookie) headers.Cookie = cookie;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  return new Request(`https://example.com/api/${path}`, {
    method,
    headers,
    ...(body !== undefined ? { body: JSON.stringify(body) } : {})
  });
}

function cookieFrom(res) {
  const raw = res.headers.get('Set-Cookie');
  if (!raw) return null;
  return raw.split(';')[0];
}

test('dataset preserves 566 unique IDs, 31 categories and HTTPS links', () => {
  assert.equal(data.problems.length, 566);
  assert.equal(data.categories.length, 31);
  assert.equal(new Set(data.problems.map(p => p.id)).size, 566);
  for (const p of data.problems) assert.equal(new URL(p.url).protocol, 'https:');
  for (const c of data.categories) assert.equal(data.problems.filter(p => p.category === c.name).length, c.count);
});

test('config, D1 binding gate, and authentication gate', async () => {
  const missingDb = await worker.fetch(req('config'), {});
  assert.equal(missingDb.status, 503);

  const env = { DB: createD1Adapter() };
  const cfgRes = await worker.fetch(req('config'), env);
  assert.equal(cfgRes.status, 200);
  assert.deepEqual(await cfgRes.json(), { googleEnabled: false, resetEnabled: false });

  assert.equal((await worker.fetch(req('catalog'), env)).status, 401);
  assert.equal((await worker.fetch(req('catalog', 'GET', undefined, 'dsa_session=bad-token'), env)).status, 401);

  const csrf = await worker.fetch(req('auth/signin', 'POST', { email: 'a@b.com', password: 'password123' }, null, {
    Origin: 'https://evil.example'
  }), env);
  assert.equal(csrf.status, 403);
});

test('D1 signup, signin, session, and signout flow', async () => {
  const env = { DB: createD1Adapter() };

  const badPass = await worker.fetch(req('auth/signup', 'POST', { email: 'user@example.com', password: 'short' }), env);
  assert.equal(badPass.status, 400);

  const signup = await worker.fetch(req('auth/signup', 'POST', { email: 'User@Example.com', password: 'password123' }), env);
  assert.equal(signup.status, 201);
  const signupBody = await signup.json();
  assert.equal(signupBody.user.email, 'user@example.com');
  const cookie = cookieFrom(signup);
  assert.ok(cookie?.startsWith('dsa_session='));

  const dup = await worker.fetch(req('auth/signup', 'POST', { email: 'user@example.com', password: 'password123' }), env);
  assert.equal(dup.status, 409);

  const sess = await worker.fetch(req('auth/session', 'GET', undefined, cookie), env);
  assert.equal((await sess.json()).user.email, 'user@example.com');

  const wrongPass = await worker.fetch(req('auth/signin', 'POST', { email: 'user@example.com', password: 'wrongpassword' }), env);
  assert.equal(wrongPass.status, 401);

  const signout = await worker.fetch(req('auth/signout', 'POST', {}, cookie), env);
  assert.equal(signout.status, 200);

  const afterSignout = await worker.fetch(req('auth/session', 'GET', undefined, cookie), env);
  assert.equal((await afterSignout.json()).user, null);

  const signin = await worker.fetch(req('auth/signin', 'POST', { email: 'user@example.com', password: 'password123' }), env);
  assert.equal(signin.status, 200);
  assert.ok(cookieFrom(signin)?.startsWith('dsa_session='));
});

test('D1 catalog, progress validation, and per-user isolation', async () => {
  const env = { DB: createD1Adapter() };

  const u1 = await worker.fetch(req('auth/signup', 'POST', { email: 'alice@example.com', password: 'password123' }), env);
  const c1 = cookieFrom(u1);
  const u2 = await worker.fetch(req('auth/signup', 'POST', { email: 'bob@example.com', password: 'password123' }), env);
  const c2 = cookieFrom(u2);

  const catRes = await worker.fetch(req('catalog', 'GET', undefined, c1), env);
  assert.equal(catRes.status, 200);
  const cat = await catRes.json();
  assert.equal(cat.categories.length, 31);
  assert.equal(cat.problems.length, 566);

  assert.equal((await worker.fetch(req('progress/DSA-0001', 'PUT', { status: 'invalid', bookmarked: false }, c1), env)).status, 400);
  assert.equal((await worker.fetch(req('progress/DSA-9999', 'PUT', { status: 'Solved', bookmarked: false }, c1), env)).status, 404);

  const saveRes = await worker.fetch(
    req('progress/DSA-0001', 'PUT', { status: 'Solved', bookmarked: true, user_id: 'forged' }, c1),
    env
  );
  assert.equal(saveRes.status, 200);
  assert.deepEqual(await saveRes.json(), { problem_id: 'DSA-0001', status: 'Solved', bookmarked: true });

  const aliceProgress = await (await worker.fetch(req('progress', 'GET', undefined, c1), env)).json();
  assert.deepEqual(aliceProgress, [{ problem_id: 'DSA-0001', status: 'Solved', bookmarked: true }]);

  const bobProgress = await (await worker.fetch(req('progress', 'GET', undefined, c2), env)).json();
  assert.deepEqual(bobProgress, []);
});

test('Google OAuth start and callback creates session in D1', async t => {
  const originalFetch = global.fetch;
  t.after(() => { global.fetch = originalFetch; });
  const env = { DB: createD1Adapter(), GOOGLE_CLIENT_ID: 'gid', GOOGLE_CLIENT_SECRET: 'gsec' };

  const cfg = await worker.fetch(req('config'), env);
  assert.equal((await cfg.json()).googleEnabled, true);

  const start = await worker.fetch(req('auth/google'), env);
  assert.equal(start.status, 302);
  const authLocation = new URL(start.headers.get('Location'));
  assert.equal(authLocation.origin, 'https://accounts.google.com');
  const state = authLocation.searchParams.get('state');
  const stateCookie = cookieFrom(start);
  assert.ok(state && stateCookie?.startsWith('dsa_oauth_state='));

  global.fetch = async url => {
    if (String(url).startsWith('https://oauth2.googleapis.com/token')) {
      return Response.json({ access_token: 'g-access-token' });
    }
    if (String(url).startsWith('https://openidconnect.googleapis.com/v1/userinfo')) {
      return Response.json({ sub: 'google-sub-123', email: 'GUser@Example.com', email_verified: true });
    }
    throw new Error('Unexpected fetch: ' + url);
  };

  const cbReq = new Request(`https://example.com/api/auth/google/callback?code=auth-code&state=${encodeURIComponent(state)}`, {
    headers: { Cookie: stateCookie }
  });
  const cbRes = await worker.fetch(cbReq, env);
  assert.equal(cbRes.status, 302);
  assert.equal(cbRes.headers.get('Location'), 'https://example.com/');

  const cookies = cbRes.headers.getSetCookie();
  const sessionCookie = cookies.find(c => c.startsWith('dsa_session='))?.split(';')[0];
  assert.ok(sessionCookie);

  const sess = await worker.fetch(req('auth/session', 'GET', undefined, sessionCookie), env);
  assert.equal((await sess.json()).user.email, 'guser@example.com');
});

test('infosys dataset integrity: 179 unique IDs (90 Core, 89 Stretch), links & guides', () => {
  assert.equal(infosysData.problems.length, 179);
  assert.equal(infosysData.categories.length, 9);
  assert.equal(new Set(infosysData.problems.map(p => p.id)).size, 179);
  assert.equal(infosysData.problems.filter(p => p.section === 'Core').length, 90);
  assert.equal(infosysData.problems.filter(p => p.section === 'Stretch').length, 89);
  assert.equal(infosysData.problems.filter(p => p.exerciseType === 'Guide + tasks').length, 6);
  for (const p of infosysData.problems) {
    assert.equal(new URL(p.url).protocol, 'https:');
    assert.ok(Array.isArray(p.links) && p.links.length >= 1);
    for (const l of p.links) assert.equal(new URL(l.url).protocol, 'https:');
  }
});

test('Company Wise Preparation APIs, revision marking, isolation, and idempotent SQL re-run', async () => {
  const db = createD1Adapter();
  const env = { DB: db };

  const u1 = await worker.fetch(req('auth/signup', 'POST', { email: 'c1@example.com', password: 'password123' }), env);
  const c1 = cookieFrom(u1);
  const u2 = await worker.fetch(req('auth/signup', 'POST', { email: 'c2@example.com', password: 'password123' }), env);
  const c2 = cookieFrom(u2);

  // Save master-sheet progress first to verify it is preserved
  const masterSave = await worker.fetch(
    req('progress/DSA-0001', 'PUT', { status: 'Solved', bookmarked: true }, c1),
    env
  );
  assert.equal(masterSave.status, 200);

  // List companies
  const listRes = await worker.fetch(req('companies', 'GET', undefined, c1), env);
  assert.equal(listRes.status, 200);
  const listBody = await listRes.json();
  assert.equal(listBody.companies.length, 1);
  assert.equal(listBody.companies[0].slug, 'infosys');
  assert.equal(listBody.companies[0].total_count, 179);
  assert.equal(listBody.companies[0].core_count, 90);
  assert.equal(listBody.companies[0].stretch_count, 89);

  // Unknown company returns 404
  assert.equal((await worker.fetch(req('companies/unknown-co', 'GET', undefined, c1), env)).status, 404);

  // Fetch Infosys sheet
  const infoRes = await worker.fetch(req('companies/infosys', 'GET', undefined, c1), env);
  assert.equal(infoRes.status, 200);
  const infoBody = await infoRes.json();
  assert.equal(infoBody.categories.length, 9);
  assert.equal(infoBody.problems.length, 179);
  assert.ok(Array.isArray(infoBody.problems[0].links) && infoBody.problems[0].links.length >= 1);
  assert.equal(infoBody.problems[0].time_limit_minutes, 20);

  // Validation and 404
  assert.equal((await worker.fetch(req('company-progress/INFOSYS-0001', 'PUT', { status: 'bad', bookmarked: false, revision: false }, c1), env)).status, 400);
  assert.equal((await worker.fetch(req('company-progress/INFOSYS-9999', 'PUT', { status: 'Solved', bookmarked: false, revision: false }, c1), env)).status, 404);

  // Save company progress with revision marking
  const cpRes = await worker.fetch(
    req('company-progress/INFOSYS-0001', 'PUT', { status: 'Solved', bookmarked: true, revision: true }, c1),
    env
  );
  assert.equal(cpRes.status, 200);
  assert.deepEqual(await cpRes.json(), {
    problem_id: 'INFOSYS-0001',
    status: 'Solved',
    bookmarked: true,
    revision: true
  });

  // Verify summary stats update for user 1, and user 2 stays isolated
  const listAfter = await (await worker.fetch(req('companies', 'GET', undefined, c1), env)).json();
  assert.equal(listAfter.companies[0].stats.solved, 1);
  assert.equal(listAfter.companies[0].stats.coreSolved, 1);
  assert.equal(listAfter.companies[0].stats.revision, 1);

  const u2Comp = await (await worker.fetch(req('company-progress', 'GET', undefined, c2), env)).json();
  assert.deepEqual(u2Comp, []);

  // Re-run setupSql to confirm idempotency & preservation of both master and company progress
  db.sqlite.exec(setupSql);
  const masterAfter = await (await worker.fetch(req('progress', 'GET', undefined, c1), env)).json();
  assert.deepEqual(masterAfter, [{ problem_id: 'DSA-0001', status: 'Solved', bookmarked: true }]);
  const compAfter = await (await worker.fetch(req('company-progress', 'GET', undefined, c1), env)).json();
  assert.equal(compAfter.length, 1);
  assert.equal(compAfter[0].problem_id, 'INFOSYS-0001');
  assert.equal(compAfter[0].revision, true);
});
