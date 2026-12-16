import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import worker from '../src/worker.mjs';

const data = JSON.parse(fs.readFileSync(new URL('../data/master-sheet.json', import.meta.url), 'utf8'));
const infosysData = JSON.parse(fs.readFileSync(new URL('../data/infosys-sheet.json', import.meta.url), 'utf8'));
const cfData = JSON.parse(fs.readFileSync(new URL('../data/codeforces-sheet-data.json', import.meta.url), 'utf8'));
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
  assert.deepEqual(await cfgRes.json(), { googleEnabled: false, resetEnabled: false, otpEmailConfigured: false });

  assert.equal((await worker.fetch(req('catalog'), env)).status, 401);
  assert.equal((await worker.fetch(req('catalog', 'GET', undefined, 'dsa_session=bad-token'), env)).status, 401);
  assert.equal((await worker.fetch(req('companies/infosys'), env)).status, 401);
  assert.equal((await worker.fetch(req('cp/codeforces/newbie-to-expert'), env)).status, 401);

  const exploreRes = await worker.fetch(req('explore'), env);
  assert.equal(exploreRes.status, 200);
  const explore = await exploreRes.json();
  assert.equal(explore.totalProblems, 566);
  assert.equal(explore.categories.length, 31);
  assert.equal(explore.companies.length, 1);
  assert.equal(explore.cpPlatforms.length, 1);
  assert.equal(explore.problems, undefined);

  const csrf = await worker.fetch(req('auth/signin', 'POST', { email: 'a@b.com', password: 'password123' }, null, {
    Origin: 'https://evil.example'
  }), env);
  assert.equal(csrf.status, 403);
});

test('D1 signup, signin (username or email), session, and signout flow', async () => {
  const env = { DB: createD1Adapter() };

  const missingUsername = await worker.fetch(req('auth/signup', 'POST', { email: 'user@example.com', password: 'password123' }), env);
  assert.equal(missingUsername.status, 400);

  const badUsername = await worker.fetch(req('auth/signup', 'POST', { username: 'a@b', email: 'user@example.com', password: 'password123' }), env);
  assert.equal(badUsername.status, 400);

  const badPass = await worker.fetch(req('auth/signup', 'POST', { username: 'user_one', email: 'user@example.com', password: 'short' }), env);
  assert.equal(badPass.status, 400);

  const signup = await worker.fetch(req('auth/signup', 'POST', { username: 'User_One', email: 'User@Example.com', password: 'password123' }), env);
  assert.equal(signup.status, 201);
  const signupBody = await signup.json();
  assert.equal(signupBody.user.email, 'user@example.com');
  assert.equal(signupBody.user.username, 'user_one');
  const cookie = cookieFrom(signup);
  assert.ok(cookie?.startsWith('dsa_session='));

  const dupEmail = await worker.fetch(req('auth/signup', 'POST', { username: 'other_user', email: 'user@example.com', password: 'password123' }), env);
  assert.equal(dupEmail.status, 409);

  const dupUser = await worker.fetch(req('auth/signup', 'POST', { username: 'user_one', email: 'other@example.com', password: 'password123' }), env);
  assert.equal(dupUser.status, 409);

  const sess = await worker.fetch(req('auth/session', 'GET', undefined, cookie), env);
  const sessJson = await sess.json();
  assert.equal(sessJson.user.email, 'user@example.com');
  assert.equal(sessJson.user.username, 'user_one');

  const wrongPass = await worker.fetch(req('auth/signin', 'POST', { identifier: 'user_one', password: 'wrongpassword' }), env);
  assert.equal(wrongPass.status, 401);

  const signout = await worker.fetch(req('auth/signout', 'POST', {}, cookie), env);
  assert.equal(signout.status, 200);

  const afterSignout = await worker.fetch(req('auth/session', 'GET', undefined, cookie), env);
  assert.equal((await afterSignout.json()).user, null);

  const signinByUsername = await worker.fetch(req('auth/signin', 'POST', { identifier: 'User_One', password: 'password123' }), env);
  assert.equal(signinByUsername.status, 200);
  assert.ok(cookieFrom(signinByUsername)?.startsWith('dsa_session='));

  const signinByEmail = await worker.fetch(req('auth/signin', 'POST', { identifier: 'user@example.com', password: 'password123' }), env);
  assert.equal(signinByEmail.status, 200);
  assert.ok(cookieFrom(signinByEmail)?.startsWith('dsa_session='));
});

test('legacy dsa_users table without username column auto-migrates and allows signup/signin', async () => {
  const db = createD1Adapter(false);
  db.sqlite.exec(`
    create table dsa_users (
      id text primary key,
      email text unique not null,
      password_hash text,
      google_sub text unique,
      created_at text not null default (datetime('now'))
    );
    create table dsa_sessions (
      token_hash text primary key,
      user_id text not null references dsa_users(id) on delete cascade,
      expires_at text not null,
      created_at text not null default (datetime('now'))
    );
  `);
  const env = { DB: db };
  const signup = await worker.fetch(req('auth/signup', 'POST', { username: 'migrated_u', email: 'mig@example.com', password: 'password123' }), env);
  assert.equal(signup.status, 201);
  const signin = await worker.fetch(req('auth/signin', 'POST', { identifier: 'migrated_u', password: 'password123' }), env);
  assert.equal(signin.status, 200);
  assert.equal((await signin.json()).user.username, 'migrated_u');
});

test('D1 catalog, progress validation, and per-user isolation', async () => {
  const env = { DB: createD1Adapter() };

  const u1 = await worker.fetch(req('auth/signup', 'POST', { username: 'alice_dev', email: 'alice@example.com', password: 'password123' }), env);
  const c1 = cookieFrom(u1);
  const u2 = await worker.fetch(req('auth/signup', 'POST', { username: 'bob_dev', email: 'bob@example.com', password: 'password123' }), env);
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

  const u1 = await worker.fetch(req('auth/signup', 'POST', { username: 'comp_u1', email: 'c1@example.com', password: 'password123' }), env);
  const c1 = cookieFrom(u1);
  const u2 = await worker.fetch(req('auth/signup', 'POST', { username: 'comp_u2', email: 'c2@example.com', password: 'password123' }), env);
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

test('codeforces dataset integrity: 300 main + 61 reserve unique IDs, 9 rating bands, HTTPS links', () => {
  assert.equal(cfData.problems.length, 300);
  assert.equal(cfData.reserveProblems.length, 61);
  assert.equal(cfData.categories.length, 9);
  const all = [...cfData.problems, ...cfData.reserveProblems];
  assert.equal(new Set(all.map(p => p.id)).size, 361);
  assert.equal(cfData.problems.filter(p => p.section === 'Pupil').length, 80);
  assert.equal(cfData.problems.filter(p => p.section === 'Specialist').length, 100);
  assert.equal(cfData.problems.filter(p => p.section === 'Expert').length, 120);
  for (const p of all) {
    assert.equal(new URL(p.url).protocol, 'https:');
    assert.ok(Array.isArray(p.links) && p.links.length >= 1);
    for (const l of p.links) assert.equal(new URL(l.url).protocol, 'https:');
  }
});

test('Competitive Programming Codeforces NewBie to Expert Sheet APIs, progress & isolation', async () => {
  const db = createD1Adapter();
  const env = { DB: db };

  const u1 = await worker.fetch(req('auth/signup', 'POST', { username: 'cp_u1', email: 'cp1@example.com', password: 'password123' }), env);
  const c1 = cookieFrom(u1);
  const u2 = await worker.fetch(req('auth/signup', 'POST', { username: 'cp_u2', email: 'cp2@example.com', password: 'password123' }), env);
  const c2 = cookieFrom(u2);

  // List CP platforms & sheets
  const listRes = await worker.fetch(req('cp', 'GET', undefined, c1), env);
  assert.equal(listRes.status, 200);
  const listBody = await listRes.json();
  assert.equal(listBody.platforms.length, 1);
  assert.equal(listBody.platforms[0].slug, 'codeforces');
  assert.equal(listBody.platforms[0].name, 'Codeforces');
  assert.equal(listBody.platforms[0].sheets.length, 1);
  assert.equal(listBody.platforms[0].sheets[0].slug, 'newbie-to-expert');
  assert.equal(listBody.platforms[0].sheets[0].name, 'NewBie to Expert Sheet');
  assert.equal(listBody.platforms[0].sheets[0].total_count, 300);
  assert.equal(listBody.platforms[0].sheets[0].reserve_count, 61);

  // Unknown platform or sheet returns 404
  assert.equal((await worker.fetch(req('cp/unknown/newbie-to-expert', 'GET', undefined, c1), env)).status, 404);
  assert.equal((await worker.fetch(req('cp/codeforces/unknown', 'GET', undefined, c1), env)).status, 404);

  // Fetch NewBie to Expert Sheet
  const sheetRes = await worker.fetch(req('cp/codeforces/newbie-to-expert', 'GET', undefined, c1), env);
  assert.equal(sheetRes.status, 200);
  const sheetBody = await sheetRes.json();
  assert.equal(sheetBody.categories.length, 9);
  assert.equal(sheetBody.sections.length, 4);
  assert.equal(sheetBody.problems.length, 361);
  assert.equal(sheetBody.problems[0].id, 'CF-230A');
  assert.equal(sheetBody.problems[0].rating, 1000);

  // Validation and 404
  assert.equal((await worker.fetch(req('cp-progress/CF-230A', 'PUT', { status: 'bad', bookmarked: false, revision: false }, c1), env)).status, 400);
  assert.equal((await worker.fetch(req('cp-progress/CF-999999Z', 'PUT', { status: 'Solved', bookmarked: false, revision: false }, c1), env)).status, 404);

  // Save main problem and reserve problem progress
  const p1Res = await worker.fetch(
    req('cp-progress/CF-230A', 'PUT', { status: 'Solved', bookmarked: true, revision: true }, c1),
    env
  );
  assert.equal(p1Res.status, 200);
  assert.deepEqual(await p1Res.json(), {
    problem_id: 'CF-230A',
    status: 'Solved',
    bookmarked: true,
    revision: true
  });

  const reserveId = cfData.reserveProblems[0].id;
  const p2Res = await worker.fetch(
    req(`cp-progress/${reserveId}`, 'PUT', { status: 'Solved', bookmarked: false, revision: false }, c1),
    env
  );
  assert.equal(p2Res.status, 200);

  // Verify summary stats exclude reserve from main solved count while tracking reserveSolved
  const listAfter = await (await worker.fetch(req('cp', 'GET', undefined, c1), env)).json();
  const st = listAfter.platforms[0].sheets[0].stats;
  assert.equal(st.solved, 1);
  assert.equal(st.pupilSolved, 1);
  assert.equal(st.reserveSolved, 1);
  assert.equal(st.revision, 1);
  assert.equal(st.bookmarked, 1);

  // User isolation & idempotent SQL re-run
  assert.deepEqual(await (await worker.fetch(req('cp-progress', 'GET', undefined, c2), env)).json(), []);
  db.sqlite.exec(setupSql);
  const cpAfter = await (await worker.fetch(req('cp-progress', 'GET', undefined, c1), env)).json();
  assert.equal(cpAfter.length, 2);
  assert.equal(cpAfter[0].problem_id, 'CF-230A');
  assert.equal(cpAfter[0].revision, true);
});

test('Social following/followers, username search, public user profile, history (solved only) & heatmap', async () => {
  const env = { DB: createD1Adapter() };

  // Unauthenticated social endpoints return 401
  assert.equal((await worker.fetch(req('social'), env)).status, 401);
  assert.equal((await worker.fetch(req('users/search?q=ali'), env)).status, 401);

  const u1 = await worker.fetch(req('auth/signup', 'POST', { username: 'alice_cp', email: 'alice@example.com', password: 'password123' }), env);
  const c1 = cookieFrom(u1);
  const u2 = await worker.fetch(req('auth/signup', 'POST', { username: 'bob_dsa', email: 'bob@example.com', password: 'password123' }), env);
  const c2 = cookieFrom(u2);

  // Alice solves 1 DSA problem, 1 Infosys problem, 1 Codeforces problem, and marks 1 DSA problem as Attempted
  await worker.fetch(req('progress/DSA-0001', 'PUT', { status: 'Solved', bookmarked: false }, c1), env);
  await worker.fetch(req('progress/DSA-0002', 'PUT', { status: 'Attempted', bookmarked: true }, c1), env);
  await worker.fetch(req('company-progress/INFOSYS-0001', 'PUT', { status: 'Solved', bookmarked: false, revision: false }, c1), env);
  await worker.fetch(req('cp-progress/CF-230A', 'PUT', { status: 'Solved', bookmarked: false, revision: false }, c1), env);

  // Social summary for Alice: history has ONLY 3 Solved problems (Attempted DSA-0002 excluded)
  const socialRes = await worker.fetch(req('social', 'GET', undefined, c1), env);
  assert.equal(socialRes.status, 200);
  const social = await socialRes.json();
  assert.equal(social.history.length, 3);
  assert.ok(!social.history.some(h => h.problem_id === 'DSA-0002'));
  const todayKey = new Date().toISOString().slice(0, 10);
  assert.equal(social.heatmap[todayKey], 3);

  // Bob searches for Alice by username (no email leak)
  const searchRes = await worker.fetch(req('users/search?q=alice', 'GET', undefined, c2), env);
  assert.equal(searchRes.status, 200);
  const searchBody = await searchRes.json();
  assert.equal(searchBody.users.length, 1);
  assert.equal(searchBody.users[0].username, 'alice_cp');
  assert.equal(searchBody.users[0].solvedCount, 3);
  assert.equal(searchBody.users[0].isFollowing, false);
  assert.equal(searchBody.users[0].email, undefined);

  // Cannot follow self; unknown user returns 404
  assert.equal((await worker.fetch(req('users/bob_dsa/follow', 'POST', undefined, c2), env)).status, 400);
  assert.equal((await worker.fetch(req('users/nonexistent/follow', 'POST', undefined, c2), env)).status, 404);

  // Bob follows Alice
  const followRes = await worker.fetch(req('users/alice_cp/follow', 'POST', undefined, c2), env);
  assert.equal(followRes.status, 200);
  assert.deepEqual(await followRes.json(), { username: 'alice_cp', following: true, followersCount: 1 });

  // Bob views Alice's public profile: sees stats, heatmap, last submitted problems, followers/following, and no email
  const profRes = await worker.fetch(req('users/alice_cp', 'GET', undefined, c2), env);
  assert.equal(profRes.status, 200);
  const prof = await profRes.json();
  assert.equal(prof.user.username, 'alice_cp');
  assert.equal(prof.user.email, undefined);
  assert.equal(prof.user.isFollowing, true);
  assert.equal(prof.user.followersCount, 1);
  assert.equal(prof.stats.combinedSolved, 3);
  assert.equal(prof.stats.dsa.solved, 1);
  assert.equal(prof.stats.company.solved, 1);
  assert.equal(prof.stats.cp.solved, 1);
  assert.equal(prof.history.length, 3);
  assert.equal(prof.heatmap[todayKey], 3);
  assert.equal(prof.followers.length, 1);
  assert.equal(prof.followers[0].username, 'bob_dsa');

  // Alice's social endpoint shows Bob in followers; Bob's shows Alice in following
  const aliceSocial = await (await worker.fetch(req('social', 'GET', undefined, c1), env)).json();
  assert.equal(aliceSocial.followersCount, 1);
  assert.equal(aliceSocial.followers[0].username, 'bob_dsa');
  const bobSocial = await (await worker.fetch(req('social', 'GET', undefined, c2), env)).json();
  assert.equal(bobSocial.followingCount, 1);
  assert.equal(bobSocial.following[0].username, 'alice_cp');

  // Bob unfollows Alice
  const unfollowRes = await worker.fetch(req('users/alice_cp/follow', 'DELETE', undefined, c2), env);
  assert.equal(unfollowRes.status, 200);
  assert.deepEqual(await unfollowRes.json(), { username: 'alice_cp', following: false, followersCount: 0 });
});

test('Leaderboard ranks users by solved count & current streak and profile endpoints expose streak stats', async () => {
  const env = { DB: createD1Adapter() };

  const uAlice = await worker.fetch(req('auth/signup', 'POST', { username: 'alice_rank', email: 'alice_r@example.com', password: 'password123' }), env);
  const cAlice = cookieFrom(uAlice);
  const uBob = await worker.fetch(req('auth/signup', 'POST', { username: 'bob_rank', email: 'bob_r@example.com', password: 'password123' }), env);
  const cBob = cookieFrom(uBob);
  const uCara = await worker.fetch(req('auth/signup', 'POST', { username: 'cara_rank', email: 'cara_r@example.com', password: 'password123' }), env);

  const dayOffsetIso = deltaDays => {
    const d = new Date(Date.now() + deltaDays * 86400000);
    return d.toISOString();
  };

  // Alice solves 2 problems today (DSA-0001, DSA-0002) -> solvedCount=2, currentStreak=1
  await worker.fetch(req('progress/DSA-0001', 'PUT', { status: 'Solved', bookmarked: false }, cAlice), env);
  await worker.fetch(req('progress/DSA-0002', 'PUT', { status: 'Solved', bookmarked: false }, cAlice), env);

  // Bob solves 2 primary problems (DSA-0001 yesterday, INFOSYS-0001 2 days ago) + 1 CP reserve problem 3 days ago -> solvedCount=2, currentStreak=3
  const bobRow = env.DB.sqlite.prepare('SELECT id FROM dsa_users WHERE username = ?').get('bob_rank');
  const resProb = env.DB.sqlite.prepare('SELECT id FROM dsa_cp_problems WHERE is_reserve = 1 LIMIT 1').get();
  assert.ok(resProb?.id);
  env.DB.sqlite.prepare('INSERT INTO dsa_progress (user_id, problem_id, status, bookmarked, updated_at) VALUES (?, ?, ?, ?, ?)')
    .run(bobRow.id, 'DSA-0001', 'Solved', 0, dayOffsetIso(-1));
  env.DB.sqlite.prepare('INSERT INTO dsa_company_progress (user_id, problem_id, status, bookmarked, revision, updated_at) VALUES (?, ?, ?, ?, ?, ?)')
    .run(bobRow.id, 'INFOSYS-0001', 'Solved', 0, 0, dayOffsetIso(-2));
  env.DB.sqlite.prepare('INSERT INTO dsa_cp_progress (user_id, problem_id, status, bookmarked, revision, updated_at) VALUES (?, ?, ?, ?, ?, ?)')
    .run(bobRow.id, resProb.id, 'Solved', 0, 0, dayOffsetIso(-3));

  // Cara has 0 solved, old broken streak not present -> 0 solved, 0 streak
  assert.equal(uCara.status, 201);

  // Check Alice /api/social exposes streak
  const aliceSocial = await (await worker.fetch(req('social', 'GET', undefined, cAlice), env)).json();
  assert.equal(aliceSocial.streak.currentStreak, 1);
  assert.equal(aliceSocial.streak.maxStreak, 1);
  assert.equal(aliceSocial.streak.activeDays, 1);
  assert.equal(aliceSocial.streak.solvedToday, 2);
  assert.equal(aliceSocial.streak.streakStatus, 'active_today');

  // Check Bob /api/users/bob_rank exposes streak
  const bobProf = await (await worker.fetch(req('users/bob_rank', 'GET', undefined, cAlice), env)).json();
  assert.equal(bobProf.streak.currentStreak, 3);
  assert.equal(bobProf.streak.maxStreak, 3);
  assert.equal(bobProf.streak.activeDays, 3);
  assert.equal(bobProf.streak.solvedToday, 0);
  assert.equal(bobProf.streak.streakStatus, 'at_risk');

  // Guest leaderboard check: default sort (solvedCount DESC, currentStreak DESC) -> Bob (#1: 2 solved, 3d streak) before Alice (#2: 2 solved, 1d streak) before Cara (#3: 0 solved, 0d)
  const guestLbRes = await worker.fetch(req('leaderboard'), env);
  assert.equal(guestLbRes.status, 200);
  const guestLb = await guestLbRes.json();
  assert.equal(guestLb.summary.totalUsers, 3);
  assert.equal(guestLb.summary.activeStreaks, 2);
  assert.equal(guestLb.summary.solvedTodayUsers, 1);
  assert.equal(guestLb.myEntry, null);
  assert.deepEqual(guestLb.users.map(u => u.username), ['bob_rank', 'alice_rank', 'cara_rank']);
  assert.equal(guestLb.users[0].rank, 1);
  assert.equal(guestLb.users[0].solvedCount, 2);
  assert.equal(guestLb.users[0].currentStreak, 3);
  assert.equal(guestLb.users[0].email, undefined);

  // Alice solves 1 more problem (total 3) and views signed-in leaderboard sorted by currentStreak -> Bob (#1 with 3d) before Alice (#2 with 1d)
  await worker.fetch(req('progress/DSA-0003', 'PUT', { status: 'Solved', bookmarked: false }, cAlice), env);
  const signedSolvedLb = await (await worker.fetch(req('leaderboard?sort=solved', 'GET', undefined, cAlice), env)).json();
  assert.deepEqual(signedSolvedLb.users.map(u => u.username), ['alice_rank', 'bob_rank', 'cara_rank']);
  assert.equal(signedSolvedLb.myEntry.username, 'alice_rank');
  assert.equal(signedSolvedLb.myEntry.rank, 1);
  assert.equal(signedSolvedLb.myEntry.isSelf, true);

  const signedStreakLb = await (await worker.fetch(req('leaderboard?sort=streak', 'GET', undefined, cBob), env)).json();
  assert.deepEqual(signedStreakLb.users.map(u => u.username), ['bob_rank', 'alice_rank', 'cara_rank']);
  assert.equal(signedStreakLb.myEntry.username, 'bob_rank');
  assert.equal(signedStreakLb.myEntry.rank, 1);
});

test('Forgot password Gmail OTP flow and profile change-password flow', async t => {
  const originalFetch = global.fetch;
  t.after(() => { global.fetch = originalFetch; });

  const db = createD1Adapter();
  const unconfiguredEnv = { DB: db };
  const unconfiguredRes = await worker.fetch(req('auth/forgot/send-otp', 'POST', { identifier: 'user@gmail.com' }), unconfiguredEnv);
  assert.equal(unconfiguredRes.status, 503);

  let sentPayload = null;
  global.fetch = async (url, init) => {
    sentPayload = { url: String(url), body: JSON.parse(init.body) };
    return new Response(JSON.stringify({ id: 'email_123' }), { status: 200 });
  };

  const env = { DB: db, RESEND_API_KEY: 're_test', RESET_FROM_EMAIL: 'DevBytix <no-reply@devbytix.app>' };
  const signup = await worker.fetch(req('auth/signup', 'POST', { username: 'otp_user', email: 'otpuser@gmail.com', password: 'oldPassword1' }), env);
  assert.equal(signup.status, 201);
  const oldCookie = cookieFrom(signup);

  // Send OTP via registered Gmail
  const sendRes = await worker.fetch(req('auth/forgot/send-otp', 'POST', { identifier: 'otpuser@gmail.com' }), env);
  assert.equal(sendRes.status, 200);
  assert.equal(sentPayload?.url, 'https://api.resend.com/emails');
  assert.deepEqual(sentPayload?.body?.to, ['otpuser@gmail.com']);
  const otpMatch = sentPayload.body.text.match(/\b(\d{6})\b/);
  assert.ok(otpMatch);
  const otp = otpMatch[1];

  // Ensure OTP is hashed in D1 (not plaintext)
  const otpDbRow = db.sqlite.prepare('SELECT otp_hash FROM dsa_password_otps LIMIT 1').get();
  assert.ok(otpDbRow?.otp_hash);
  assert.notEqual(otpDbRow.otp_hash, otp);

  // Wrong OTP rejected and verified OTP yields resetToken
  const wrongOtp = otp === '000000' ? '111111' : '000000';
  const badVerify = await worker.fetch(req('auth/forgot/verify-otp', 'POST', { identifier: 'otpuser@gmail.com', otp: wrongOtp }), env);
  assert.equal(badVerify.status, 400);

  const okVerify = await worker.fetch(req('auth/forgot/verify-otp', 'POST', { identifier: 'otpuser@gmail.com', otp }), env);
  assert.equal(okVerify.status, 200);
  const verifyBody = await okVerify.json();
  assert.equal(verifyBody.ok, true);
  assert.ok(verifyBody.resetToken);

  // Cannot reuse OTP after verification
  const reuseVerify = await worker.fetch(req('auth/forgot/verify-otp', 'POST', { identifier: 'otpuser@gmail.com', otp }), env);
  assert.equal(reuseVerify.status, 400);

  // Reset password using resetToken -> invalidates old session, signs in user
  const resetRes = await worker.fetch(req('auth/forgot/reset-password', 'POST', { resetToken: verifyBody.resetToken, password: 'newPassword2' }), env);
  assert.equal(resetRes.status, 200);
  const afterResetCookie = cookieFrom(resetRes);
  assert.ok(afterResetCookie?.startsWith('dsa_session='));

  // Old session invalidated, old password rejected, new password works
  assert.equal((await (await worker.fetch(req('auth/session', 'GET', undefined, oldCookie), env)).json()).user, null);
  assert.equal((await worker.fetch(req('auth/signin', 'POST', { identifier: 'otp_user', password: 'oldPassword1' }), env)).status, 401);
  assert.equal((await worker.fetch(req('auth/signin', 'POST', { identifier: 'otp_user', password: 'newPassword2' }), env)).status, 200);

  // Profile Change Password: requires auth, verifies currentPassword, rotates session
  assert.equal((await worker.fetch(req('auth/change-password', 'POST', { currentPassword: 'newPassword2', newPassword: 'thirdPassword3' }), env)).status, 401);
  assert.equal((await worker.fetch(req('auth/change-password', 'POST', { currentPassword: 'wrongPassword', newPassword: 'thirdPassword3' }, afterResetCookie), env)).status, 401);
  assert.equal((await worker.fetch(req('auth/change-password', 'POST', { currentPassword: 'newPassword2', newPassword: 'newPassword2' }, afterResetCookie), env)).status, 400);

  const cpwRes = await worker.fetch(req('auth/change-password', 'POST', { currentPassword: 'newPassword2', newPassword: 'thirdPassword3' }, afterResetCookie), env);
  assert.equal(cpwRes.status, 200);
  const cpwCookie = cookieFrom(cpwRes);
  assert.ok(cpwCookie?.startsWith('dsa_session='));
  assert.equal((await (await worker.fetch(req('auth/session', 'GET', undefined, afterResetCookie), env)).json()).user, null);
  assert.equal((await (await worker.fetch(req('auth/session', 'GET', undefined, cpwCookie), env)).json()).user.username, 'otp_user');
  assert.equal((await worker.fetch(req('auth/signin', 'POST', { identifier: 'otpuser@gmail.com', password: 'thirdPassword3' }), env)).status, 200);
});
