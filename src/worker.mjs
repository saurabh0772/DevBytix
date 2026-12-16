const STATUSES = new Set(['Not started', 'Attempted', 'Solved']);
const SESSION_COOKIE = 'dsa_session';
const OAUTH_COOKIE = 'dsa_oauth_state';
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 30;
const RESET_TTL_MS = 1000 * 60 * 60;
const OTP_TTL_MS = 1000 * 60 * 10;
const OTP_MAX_ATTEMPTS = 5;
const PBKDF2_ITERATIONS = 100000;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY'
};

const json = (data, status = 200, extraHeaders = {}) =>
  new Response(JSON.stringify(data), { status, headers: { ...HEADERS, ...extraHeaders } });

const error = (message, status, extraHeaders = {}) => json({ error: message }, status, extraHeaders);

const textEnc = new TextEncoder();

function toHex(bytes) {
  return Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
}

function fromHex(hex) {
  if (!/^[0-9a-f]+$/i.test(hex) || hex.length % 2 !== 0) return null;
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  return out;
}

function randomToken(bytes = 32) {
  const buf = crypto.getRandomValues(new Uint8Array(bytes));
  return btoa(String.fromCharCode(...buf)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function sha256Hex(value) {
  const digest = await crypto.subtle.digest('SHA-256', textEnc.encode(value));
  return toHex(new Uint8Array(digest));
}

function timingSafeEqualStr(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function generateSixDigitOtp() {
  const arr = new Uint32Array(1);
  crypto.getRandomValues(arr);
  return String(arr[0] % 1000000).padStart(6, '0');
}

function isOtpEmailConfigured(env) {
  const fromEmail = env.RESET_FROM_EMAIL || env.MAIL_FROM_EMAIL;
  const hasResend = Boolean(env.RESEND_API_KEY && fromEmail);
  const hasBrevo = Boolean(env.BREVO_API_KEY && fromEmail);
  const hasGmailApi = Boolean(env.GMAIL_CLIENT_ID && env.GMAIL_CLIENT_SECRET && env.GMAIL_REFRESH_TOKEN && env.GMAIL_SENDER_EMAIL);
  const hasWebhook = Boolean(env.OTP_EMAIL_WEBHOOK_URL);
  return hasResend || hasBrevo || hasGmailApi || hasWebhook;
}

function parseSender(rawFrom) {
  const m = String(rawFrom || '').match(/^\s*(.*?)\s*<([^>]+)>\s*$/);
  if (m) return { name: m[1].trim() || 'DevBytix', email: m[2].trim() };
  return { name: 'DevBytix', email: String(rawFrom || '').trim() };
}

function toBase64UrlUtf8(str) {
  const bytes = textEnc.encode(str);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function sendOtpEmail(env, toEmail, otp) {
  const subject = 'DevBytix Password Reset OTP';
  const text = `Your DevBytix password reset OTP is: ${otp}\n\nThis code expires in 10 minutes. Do not share this code with anyone.\nIf you did not request a password reset, you can ignore this email.\n`;
  const html = `<div style="font-family:Inter,Arial,sans-serif;max-width:480px;margin:0 auto;padding:24px;background:#1a1a1a;color:#eff1f6;border-radius:10px"><h2 style="margin:0 0 8px;color:#ffa116">DevBytix</h2><p style="margin:0 0 16px;color:#9ea3b0">Use the verification code below to reset your password:</p><div style="font-size:28px;font-weight:700;letter-spacing:6px;padding:14px 18px;background:#282828;border:1px solid #3a3a3c;border-radius:8px;text-align:center;color:#ffffff">${otp}</div><p style="margin:16px 0 0;font-size:13px;color:#9ea3b0">This code expires in 10 minutes. If you did not request this, ignore this email.</p></div>`;
  const fromRaw = env.RESET_FROM_EMAIL || env.MAIL_FROM_EMAIL;

  if (env.GMAIL_CLIENT_ID && env.GMAIL_CLIENT_SECRET && env.GMAIL_REFRESH_TOKEN && env.GMAIL_SENDER_EMAIL) {
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: env.GMAIL_CLIENT_ID,
        client_secret: env.GMAIL_CLIENT_SECRET,
        refresh_token: env.GMAIL_REFRESH_TOKEN,
        grant_type: 'refresh_token'
      })
    });
    const tokenData = await tokenRes.json().catch(() => null);
    if (!tokenRes.ok || !tokenData?.access_token) return false;
    const rawMime = [
      `From: DevBytix <${env.GMAIL_SENDER_EMAIL}>`,
      `To: ${toEmail}`,
      `Subject: ${subject}`,
      'MIME-Version: 1.0',
      'Content-Type: text/plain; charset=UTF-8',
      '',
      text
    ].join('\r\n');
    const gmailRes = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
      method: 'POST',
      headers: { Authorization: `Bearer ${tokenData.access_token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ raw: toBase64UrlUtf8(rawMime) })
    });
    return gmailRes.ok;
  }

  if (env.BREVO_API_KEY && fromRaw) {
    const sender = parseSender(fromRaw);
    const res = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: { 'api-key': env.BREVO_API_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sender,
        to: [{ email: toEmail }],
        subject,
        textContent: text,
        htmlContent: html
      })
    });
    return res.ok;
  }

  if (env.RESEND_API_KEY && fromRaw) {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: fromRaw, to: [toEmail], subject, text, html })
    });
    return res.ok;
  }

  if (env.OTP_EMAIL_WEBHOOK_URL) {
    const res = await fetch(env.OTP_EMAIL_WEBHOOK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        to: toEmail,
        otp,
        subject,
        text,
        html,
        ...(env.OTP_EMAIL_WEBHOOK_SECRET ? { secret: env.OTP_EMAIL_WEBHOOK_SECRET } : {})
      })
    });
    return res.ok;
  }

  return false;
}

async function derivePbkdf2(password, salt, iterations) {
  const key = await crypto.subtle.importKey('raw', textEnc.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations, hash: 'SHA-256' }, key, 256);
  return new Uint8Array(bits);
}

async function hashPassword(password) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const derived = await derivePbkdf2(password, salt, PBKDF2_ITERATIONS);
  return `pbkdf2$${PBKDF2_ITERATIONS}$${toHex(salt)}$${toHex(derived)}`;
}

async function verifyPassword(password, stored) {
  const parts = String(stored || '').split('$');
  if (parts.length !== 4 || parts[0] !== 'pbkdf2') return false;
  const iterations = Number(parts[1]);
  const salt = fromHex(parts[2]);
  const expected = fromHex(parts[3]);
  if (!Number.isInteger(iterations) || iterations < 10000 || iterations > 100000 || !salt || !expected) return false;
  const actual = await derivePbkdf2(password, salt, iterations);
  if (actual.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < actual.length; i++) diff |= actual[i] ^ expected[i];
  return diff === 0;
}

function parseCookies(request) {
  const out = {};
  const raw = request.headers.get('Cookie');
  if (!raw) return out;
  for (const part of raw.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const name = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (name) {
      try { out[name] = decodeURIComponent(val); } catch { out[name] = val; }
    }
  }
  return out;
}

function makeCookie(name, value, url, maxAge) {
  const parts = [`${name}=${encodeURIComponent(value)}`, 'Path=/', 'HttpOnly', 'SameSite=Lax', `Max-Age=${maxAge}`];
  if (url.protocol === 'https:') parts.push('Secure');
  return parts.join('; ');
}

const USERNAME_RE = /^[a-z0-9_.-]{3,30}$/;
const checkedUserSchemas = new WeakSet();

async function ensureUserSchema(db) {
  if (checkedUserSchemas.has(db)) return;
  const info = await db.prepare('PRAGMA table_info(dsa_users)').all();
  const hasUsername = (info.results || []).some(col => col.name === 'username');
  if (!hasUsername) {
    await db.prepare('ALTER TABLE dsa_users ADD COLUMN username text').run();
    await db.prepare('CREATE UNIQUE INDEX IF NOT EXISTS idx_dsa_users_username ON dsa_users(username)').run();
  }
  await db.prepare(
    `CREATE TABLE IF NOT EXISTS dsa_follows (
       follower_id text not null references dsa_users(id) on delete cascade,
       following_id text not null references dsa_users(id) on delete cascade,
       created_at text not null default (datetime('now')),
       primary key(follower_id, following_id),
       check(follower_id != following_id)
     )`
  ).run();
  await db.prepare('CREATE INDEX IF NOT EXISTS idx_dsa_follows_following ON dsa_follows(following_id)').run();
  await db.prepare(
    `CREATE TABLE IF NOT EXISTS dsa_password_otps (
       id text primary key,
       user_id text not null references dsa_users(id) on delete cascade,
       email text not null,
       otp_hash text not null,
       attempts integer not null default 0,
       verified integer not null default 0,
       reset_token_hash text,
       expires_at text not null,
       created_at text not null default (datetime('now'))
     )`
  ).run();
  await db.prepare('CREATE INDEX IF NOT EXISTS idx_dsa_password_otps_user ON dsa_password_otps(user_id)').run();
  checkedUserSchemas.add(db);
}

const DSA_LEVELS = ['Foundation', 'Easy', 'Intermediate', 'Advanced', 'Expert'];

function utcDayKey(date = new Date()) {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function shiftUtcDayKey(dayKey, deltaDays) {
  const [y, m, d] = dayKey.split('-').map(Number);
  return utcDayKey(new Date(Date.UTC(y, m - 1, d + deltaDays)));
}

function computeStreakStats(dayMap = {}, now = new Date()) {
  const activeKeys = Object.entries(dayMap)
    .filter(([k, v]) => /^\d{4}-\d{2}-\d{2}$/.test(k) && Number(v) > 0)
    .map(([k]) => k)
    .sort();

  let maxStreak = 0;
  let run = 0;
  let prevKey = null;
  for (const key of activeKeys) {
    if (prevKey && key === shiftUtcDayKey(prevKey, 1)) run += 1;
    else run = 1;
    if (run > maxStreak) maxStreak = run;
    prevKey = key;
  }

  const todayKey = utcDayKey(now);
  const yesterdayKey = shiftUtcDayKey(todayKey, -1);
  const solvedToday = Number(dayMap[todayKey] || 0);

  let currentStreak = 0;
  let cursor = solvedToday > 0 ? todayKey : (Number(dayMap[yesterdayKey] || 0) > 0 ? yesterdayKey : null);
  while (cursor && Number(dayMap[cursor] || 0) > 0) {
    currentStreak += 1;
    cursor = shiftUtcDayKey(cursor, -1);
  }

  return {
    currentStreak,
    maxStreak,
    activeDays: activeKeys.length,
    solvedToday,
    lastActiveDay: activeKeys.length ? activeKeys[activeKeys.length - 1] : null,
    streakStatus: solvedToday > 0 ? 'active_today' : (currentStreak > 0 ? 'at_risk' : 'inactive')
  };
}

async function getUserActivity(db, targetUserId) {
  const [dsaRes, compRes, cpRes] = await Promise.all([
    db.prepare(
      `SELECT pr.problem_id, pr.updated_at AS solved_at, p.title, p.url, p.level, p.pattern,
              cat.name AS category_name
       FROM dsa_progress pr
       JOIN dsa_problems p ON p.id = pr.problem_id
       JOIN dsa_categories cat ON cat.id = p.category_id
       WHERE pr.user_id = ? AND pr.status = 'Solved'
       ORDER BY pr.updated_at DESC LIMIT 1000`
    ).bind(targetUserId).all(),
    db.prepare(
      `SELECT pr.problem_id, pr.updated_at AS solved_at, p.title, p.url, p.level, p.difficulty,
              p.pattern, p.section, c.name AS company_name, cat.name AS category_name
       FROM dsa_company_progress pr
       JOIN dsa_company_problems p ON p.id = pr.problem_id
       JOIN dsa_companies c ON c.slug = p.company_slug
       JOIN dsa_company_categories cat ON cat.company_slug = p.company_slug AND cat.id = p.category_id
       WHERE pr.user_id = ? AND pr.status = 'Solved'
       ORDER BY pr.updated_at DESC LIMIT 2000`
    ).bind(targetUserId).all(),
    db.prepare(
      `SELECT pr.problem_id, pr.updated_at AS solved_at, p.title, p.url, p.level, p.difficulty,
              p.pattern, p.rating, p.codeforces_id, p.is_reserve, pl.name AS platform_name,
              cat.name AS category_name
       FROM dsa_cp_progress pr
       JOIN dsa_cp_problems p ON p.id = pr.problem_id
       JOIN dsa_cp_sheets sh ON sh.id = p.sheet_id
       JOIN dsa_cp_platforms pl ON pl.slug = sh.platform_slug
       JOIN dsa_cp_categories cat ON cat.sheet_id = p.sheet_id AND cat.id = p.category_id
       WHERE pr.user_id = ? AND pr.status = 'Solved'
       ORDER BY pr.updated_at DESC LIMIT 2000`
    ).bind(targetUserId).all()
  ]);

  const dsaRows = dsaRes.results || [];
  const compRows = compRes.results || [];
  const cpRows = cpRes.results || [];

  const heatmap = {};
  const addDay = iso => {
    const day = String(iso || '').slice(0, 10);
    if (/^\d{4}-\d{2}-\d{2}$/.test(day)) heatmap[day] = (heatmap[day] || 0) + 1;
  };

  const history = [];
  for (const r of dsaRows) {
    addDay(r.solved_at);
    history.push({
      problem_id: r.problem_id,
      title: r.title,
      url: r.url,
      track: 'DSA Master Sheet',
      category_name: r.category_name,
      pattern: r.pattern,
      level: r.level,
      difficulty: r.level,
      solved_at: r.solved_at
    });
  }
  for (const r of compRows) {
    addDay(r.solved_at);
    history.push({
      problem_id: r.problem_id,
      title: r.title,
      url: r.url,
      track: `${r.company_name} · ${r.section}`,
      category_name: r.category_name,
      pattern: r.pattern,
      level: r.level,
      difficulty: r.difficulty || r.level,
      solved_at: r.solved_at
    });
  }
  for (const r of cpRows) {
    addDay(r.solved_at);
    history.push({
      problem_id: r.problem_id,
      title: r.codeforces_id ? `${r.title} (CF ${r.codeforces_id})` : r.title,
      url: r.url,
      track: `${r.platform_name} · ${r.rating}`,
      category_name: r.category_name,
      pattern: r.pattern,
      level: r.level,
      difficulty: r.difficulty || r.level,
      solved_at: r.solved_at
    });
  }

  history.sort((a, b) => String(b.solved_at || '').localeCompare(String(a.solved_at || '')));

  const cpMainSolved = cpRows.filter(r => !r.is_reserve).length;
  return {
    heatmap,
    streak: computeStreakStats(heatmap),
    history: history.slice(0, 60),
    counts: {
      dsaSolved: dsaRows.length,
      companySolved: compRows.length,
      cpSolved: cpMainSolved,
      cpTotalSolved: cpRows.length,
      combinedSolved: dsaRows.length + compRows.length + cpMainSolved
    },
    dsaSolvedByLevel: DSA_LEVELS.reduce((acc, lv) => {
      acc[lv] = dsaRows.filter(r => r.level === lv).length;
      return acc;
    }, {})
  };
}

async function getFollowLists(db, targetUserId, viewerUserId) {
  const [followersRes, followingRes] = await Promise.all([
    db.prepare(
      `SELECT u.id, u.username,
              (SELECT COUNT(*) FROM dsa_progress dp WHERE dp.user_id = u.id AND dp.status = 'Solved') +
              (SELECT COUNT(*) FROM dsa_company_progress dcp WHERE dcp.user_id = u.id AND dcp.status = 'Solved') +
              (SELECT COUNT(*) FROM dsa_cp_progress dcpp JOIN dsa_cp_problems p ON p.id = dcpp.problem_id WHERE dcpp.user_id = u.id AND dcpp.status = 'Solved' AND p.is_reserve = 0) AS solved_count,
              EXISTS(SELECT 1 FROM dsa_follows vf WHERE vf.follower_id = ? AND vf.following_id = u.id) AS is_following
       FROM dsa_follows f
       JOIN dsa_users u ON u.id = f.follower_id
       WHERE f.following_id = ?
       ORDER BY f.created_at DESC LIMIT 200`
    ).bind(viewerUserId, targetUserId).all(),
    db.prepare(
      `SELECT u.id, u.username,
              (SELECT COUNT(*) FROM dsa_progress dp WHERE dp.user_id = u.id AND dp.status = 'Solved') +
              (SELECT COUNT(*) FROM dsa_company_progress dcp WHERE dcp.user_id = u.id AND dcp.status = 'Solved') +
              (SELECT COUNT(*) FROM dsa_cp_progress dcpp JOIN dsa_cp_problems p ON p.id = dcpp.problem_id WHERE dcpp.user_id = u.id AND dcpp.status = 'Solved' AND p.is_reserve = 0) AS solved_count,
              EXISTS(SELECT 1 FROM dsa_follows vf WHERE vf.follower_id = ? AND vf.following_id = u.id) AS is_following
       FROM dsa_follows f
       JOIN dsa_users u ON u.id = f.following_id
       WHERE f.follower_id = ?
       ORDER BY f.created_at DESC LIMIT 200`
    ).bind(viewerUserId, targetUserId).all()
  ]);

  const mapRow = r => ({
    id: r.id,
    username: r.username || null,
    solvedCount: Number(r.solved_count || 0),
    isFollowing: Boolean(r.is_following),
    isSelf: r.id === viewerUserId
  });
  return {
    followers: (followersRes.results || []).map(mapRow),
    following: (followingRes.results || []).map(mapRow)
  };
}

function normalizeUsername(raw) {
  if (typeof raw !== 'string') return null;
  const username = raw.trim().toLowerCase();
  if (!USERNAME_RE.test(username)) return null;
  return username;
}

function normalizeEmail(raw) {
  if (typeof raw !== 'string') return null;
  const email = raw.trim().toLowerCase();
  if (!email || email.length > 254 || !EMAIL_RE.test(email)) return null;
  return email;
}

function validPassword(raw) {
  return typeof raw === 'string' && raw.length >= 8 && raw.length <= 128;
}

async function findUserByIdentifier(db, rawIdentifier) {
  const identifier = typeof rawIdentifier === 'string' ? rawIdentifier.trim().toLowerCase() : '';
  if (!identifier) return null;
  const isEmail = identifier.includes('@');
  const normalized = isEmail ? normalizeEmail(identifier) : normalizeUsername(identifier);
  if (!normalized) return null;
  return db.prepare(
    isEmail
      ? 'SELECT id, email, username, password_hash FROM dsa_users WHERE email = ? LIMIT 1'
      : 'SELECT id, email, username, password_hash FROM dsa_users WHERE username = ? LIMIT 1'
  ).bind(normalized).first();
}

const safeJson = (raw, fallback) => {
  try { return JSON.parse(raw); } catch { return fallback; }
};

function buildCpPlatforms(platRows, sheetRows, secRows, statsBySheet = new Map()) {
  const sectionsBySheet = new Map();
  for (const s of secRows || []) {
    if (!sectionsBySheet.has(s.sheet_id)) sectionsBySheet.set(s.sheet_id, []);
    sectionsBySheet.get(s.sheet_id).push({ ...s, is_reserve: Boolean(s.is_reserve) });
  }
  const sheetsByPlatform = new Map();
  for (const sh of sheetRows || []) {
    const st = statsBySheet.get(sh.id) || {};
    const item = {
      ...sh,
      sections: sectionsBySheet.get(sh.id) || [],
      stats: {
        solved: Number(st.solved_count || 0),
        attempted: Number(st.attempted_count || 0),
        pupilSolved: Number(st.pupil_solved || 0),
        specialistSolved: Number(st.specialist_solved || 0),
        expertSolved: Number(st.expert_solved || 0),
        reserveSolved: Number(st.reserve_solved || 0),
        bookmarked: Number(st.bookmarked_count || 0),
        revision: Number(st.revision_count || 0)
      }
    };
    if (!sheetsByPlatform.has(sh.platform_slug)) sheetsByPlatform.set(sh.platform_slug, []);
    sheetsByPlatform.get(sh.platform_slug).push(item);
  }
  return (platRows || []).map(p => ({ ...p, sheets: sheetsByPlatform.get(p.slug) || [] }));
}

async function readJson(request) {
  try { return await request.json(); } catch { return null; }
}

function sameOriginCheck(request, url) {
  if (request.method === 'GET' || request.method === 'HEAD') return true;
  const origin = request.headers.get('Origin');
  if (!origin) return true;
  try { return new URL(origin).origin === url.origin; } catch { return false; }
}

function extractToken(request) {
  const bearer = request.headers.get('Authorization')?.match(/^Bearer (\S+)$/i)?.[1];
  if (bearer) return bearer;
  return parseCookies(request)[SESSION_COOKIE] || null;
}

async function createSession(db, userId) {
  const token = randomToken(32);
  const tokenHash = await sha256Hex(token);
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS).toISOString();
  await db.prepare('INSERT INTO dsa_sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)')
    .bind(tokenHash, userId, expiresAt)
    .run();
  return token;
}

async function authenticate(request, db) {
  await ensureUserSchema(db);
  const token = extractToken(request);
  if (!token) return { status: 'missing', user: null, token: null };
  const tokenHash = await sha256Hex(token);
  const now = new Date().toISOString();
  const row = await db.prepare(
    'SELECT u.id, u.email, u.username FROM dsa_sessions s JOIN dsa_users u ON u.id = s.user_id WHERE s.token_hash = ? AND s.expires_at > ? LIMIT 1'
  ).bind(tokenHash, now).first();
  if (!row) return { status: 'invalid', user: null, token };
  return { status: 'ok', user: { id: row.id, email: row.email, username: row.username || null }, token };
}

async function handleGoogleStart(env, url) {
  if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) return error('Google sign-in is not configured.', 503);
  const state = randomToken(16);
  const authUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  authUrl.searchParams.set('client_id', env.GOOGLE_CLIENT_ID);
  authUrl.searchParams.set('redirect_uri', `${url.origin}/api/auth/google/callback`);
  authUrl.searchParams.set('response_type', 'code');
  authUrl.searchParams.set('scope', 'openid email profile');
  authUrl.searchParams.set('state', state);
  authUrl.searchParams.set('prompt', 'select_account');
  return new Response(null, {
    status: 302,
    headers: { Location: authUrl.href, 'Set-Cookie': makeCookie(OAUTH_COOKIE, state, url, 600), 'Cache-Control': 'no-store' }
  });
}

function oauthRedirectError(url, message) {
  const dest = new URL('/', url.origin);
  dest.searchParams.set('auth_error', message);
  return new Response(null, {
    status: 302,
    headers: { Location: dest.href, 'Set-Cookie': makeCookie(OAUTH_COOKIE, '', url, 0), 'Cache-Control': 'no-store' }
  });
}

async function handleGoogleCallback(request, env, url) {
  if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) return error('Google sign-in is not configured.', 503);
  const oauthErr = url.searchParams.get('error');
  if (oauthErr) {
    return oauthRedirectError(url, oauthErr === 'access_denied' ? 'Google sign-in was cancelled.' : 'Google authentication failed.');
  }
  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');
  const expectedState = parseCookies(request)[OAUTH_COOKIE];
  if (!code || !state || !expectedState || state !== expectedState) {
    return oauthRedirectError(url, 'Google sign-in could not be verified. Please try again.');
  }
  const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      client_id: env.GOOGLE_CLIENT_ID,
      client_secret: env.GOOGLE_CLIENT_SECRET,
      redirect_uri: `${url.origin}/api/auth/google/callback`,
      grant_type: 'authorization_code'
    })
  });
  if (!tokenRes.ok) return oauthRedirectError(url, 'Google authentication failed.');
  const tokens = await tokenRes.json();
  if (!tokens?.access_token) return oauthRedirectError(url, 'Google authentication failed.');
  const userRes = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
    headers: { Authorization: `Bearer ${tokens.access_token}` }
  });
  if (!userRes.ok) return oauthRedirectError(url, 'Could not retrieve Google profile.');
  const profile = await userRes.json();
  const email = normalizeEmail(profile.email);
  if (!profile.sub || !email || !profile.email_verified) {
    return oauthRedirectError(url, 'Google account must have a verified email address.');
  }

  let user = await env.DB.prepare('SELECT id, email, google_sub FROM dsa_users WHERE google_sub = ? OR email = ? LIMIT 1')
    .bind(profile.sub, email).first();
  if (!user) {
    const id = crypto.randomUUID();
    await env.DB.prepare('INSERT INTO dsa_users (id, email, google_sub) VALUES (?, ?, ?)').bind(id, email, profile.sub).run();
    user = { id, email };
  } else if (!user.google_sub) {
    await env.DB.prepare('UPDATE dsa_users SET google_sub = ? WHERE id = ?').bind(profile.sub, user.id).run();
  }

  const sessionToken = await createSession(env.DB, user.id);
  const headers = new Headers({ Location: `${url.origin}/`, 'Cache-Control': 'no-store' });
  headers.append('Set-Cookie', makeCookie(OAUTH_COOKIE, '', url, 0));
  headers.append('Set-Cookie', makeCookie(SESSION_COOKIE, sessionToken, url, SESSION_TTL_MS / 1000));
  return new Response(null, { status: 302, headers });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;
    if (!path.startsWith('/api/')) return env.ASSETS.fetch(request);
    if (!env.DB) return error('Server setup incomplete. Configure the Cloudflare D1 binding (DB).', 503);
    if (!sameOriginCheck(request, url)) return error('Cross-origin request blocked.', 403);

    try {
      if (path === '/api/config' && request.method === 'GET') {
        return json({
          googleEnabled: Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET),
          resetEnabled: isOtpEmailConfigured(env),
          otpEmailConfigured: isOtpEmailConfigured(env)
        });
      }

      if (path === '/api/explore' && request.method === 'GET') {
        const [catsRes, compRes, compSecRes, platRes, sheetRes, cpSecRes] = await Promise.all([
          env.DB.prepare('SELECT id, name, problem_count FROM dsa_categories ORDER BY id ASC LIMIT 100').all(),
          env.DB.prepare(
            `SELECT slug, name, sheet_id, sheet_name, description, total_count, core_count, stretch_count,
                    coding_count, guide_count, sort_order
             FROM dsa_companies ORDER BY sort_order ASC LIMIT 100`
          ).all(),
          env.DB.prepare(
            `SELECT company_slug, id, name, sort_order, problem_count
             FROM dsa_company_sections ORDER BY sort_order ASC LIMIT 200`
          ).all(),
          env.DB.prepare('SELECT slug, name, description, sort_order FROM dsa_cp_platforms ORDER BY sort_order ASC LIMIT 50').all(),
          env.DB.prepare(
            `SELECT id, platform_slug, slug, name, subtitle, description, total_count, reserve_count, candidate_count, sort_order
             FROM dsa_cp_sheets ORDER BY sort_order ASC LIMIT 100`
          ).all(),
          env.DB.prepare(
            `SELECT sheet_id, id, name, sort_order, problem_count, track, description, target_rating, is_reserve
             FROM dsa_cp_sections ORDER BY sort_order ASC LIMIT 200`
          ).all()
        ]);
        const categories = catsRes.results || [];
        const totalProblems = categories.reduce((sum, c) => sum + Number(c.problem_count || 0), 0);
        const compSectionsBySlug = new Map();
        for (const s of compSecRes.results || []) {
          if (!compSectionsBySlug.has(s.company_slug)) compSectionsBySlug.set(s.company_slug, []);
          compSectionsBySlug.get(s.company_slug).push(s);
        }
        const companies = (compRes.results || []).map(c => ({
          ...c,
          sections: compSectionsBySlug.get(c.slug) || [],
          stats: { solved: 0, attempted: 0, coreSolved: 0, stretchSolved: 0, bookmarked: 0, revision: 0 }
        }));
        const cpPlatforms = buildCpPlatforms(platRes.results, sheetRes.results, cpSecRes.results);
        return json({ categories, totalProblems, companies, cpPlatforms });
      }

      if (path === '/api/leaderboard' && request.method === 'GET') {
        await ensureUserSchema(env.DB);
        const auth = await authenticate(request, env.DB);
        const viewerId = auth.user?.id || null;
        const sortParam = url.searchParams.get('sort') || 'solved';

        const [usersRes, dsaAggRes, compAggRes, cpAggRes, followsRes] = await Promise.all([
          env.DB.prepare('SELECT id, username, email, created_at FROM dsa_users LIMIT 5000').all(),
          env.DB.prepare(
            `SELECT user_id, substr(updated_at, 1, 10) AS day, COUNT(*) AS cnt
             FROM dsa_progress WHERE status = 'Solved'
             GROUP BY user_id, day LIMIT 50000`
          ).all(),
          env.DB.prepare(
            `SELECT user_id, substr(updated_at, 1, 10) AS day, COUNT(*) AS cnt
             FROM dsa_company_progress WHERE status = 'Solved'
             GROUP BY user_id, day LIMIT 50000`
          ).all(),
          env.DB.prepare(
            `SELECT pr.user_id, substr(pr.updated_at, 1, 10) AS day,
                    SUM(CASE WHEN p.is_reserve = 0 THEN 1 ELSE 0 END) AS main_cnt,
                    COUNT(*) AS all_cnt
             FROM dsa_cp_progress pr
             JOIN dsa_cp_problems p ON p.id = pr.problem_id
             WHERE pr.status = 'Solved'
             GROUP BY pr.user_id, day LIMIT 50000`
          ).all(),
          viewerId
            ? env.DB.prepare('SELECT following_id FROM dsa_follows WHERE follower_id = ? LIMIT 5000').bind(viewerId).all()
            : Promise.resolve({ results: [] })
        ]);

        const followingSet = new Set((followsRes.results || []).map(r => r.following_id));
        const byUser = new Map();
        const ensureUserStats = uid => {
          let st = byUser.get(uid);
          if (!st) {
            st = { dsaSolved: 0, companySolved: 0, cpSolved: 0, dayMap: {} };
            byUser.set(uid, st);
          }
          return st;
        };
        const addDayCount = (st, day, cnt) => {
          if (/^\d{4}-\d{2}-\d{2}$/.test(day || '') && Number(cnt) > 0) {
            st.dayMap[day] = (st.dayMap[day] || 0) + Number(cnt);
          }
        };

        for (const r of dsaAggRes.results || []) {
          const st = ensureUserStats(r.user_id);
          const cnt = Number(r.cnt || 0);
          st.dsaSolved += cnt;
          addDayCount(st, r.day, cnt);
        }
        for (const r of compAggRes.results || []) {
          const st = ensureUserStats(r.user_id);
          const cnt = Number(r.cnt || 0);
          st.companySolved += cnt;
          addDayCount(st, r.day, cnt);
        }
        for (const r of cpAggRes.results || []) {
          const st = ensureUserStats(r.user_id);
          st.cpSolved += Number(r.main_cnt || 0);
          addDayCount(st, r.day, Number(r.all_cnt || 0));
        }

        const now = new Date();
        const entries = (usersRes.results || []).map(u => {
          const st = byUser.get(u.id) || { dsaSolved: 0, companySolved: 0, cpSolved: 0, dayMap: {} };
          const streak = computeStreakStats(st.dayMap, now);
          const solvedCount = st.dsaSolved + st.companySolved + st.cpSolved;
          const displayName = u.username || (u.email ? String(u.email).split('@')[0] : 'learner');
          return {
            id: u.id,
            username: u.username || null,
            displayName,
            solvedCount,
            dsaSolved: st.dsaSolved,
            companySolved: st.companySolved,
            cpSolved: st.cpSolved,
            currentStreak: streak.currentStreak,
            maxStreak: streak.maxStreak,
            activeDays: streak.activeDays,
            solvedToday: streak.solvedToday,
            lastActiveDay: streak.lastActiveDay,
            streakStatus: streak.streakStatus,
            isFollowing: viewerId ? followingSet.has(u.id) : false,
            isSelf: viewerId ? u.id === viewerId : false
          };
        });

        entries.sort((a, b) => {
          if (sortParam === 'streak') {
            return (b.currentStreak - a.currentStreak)
              || (b.solvedCount - a.solvedCount)
              || (b.maxStreak - a.maxStreak)
              || (b.activeDays - a.activeDays)
              || a.displayName.localeCompare(b.displayName);
          }
          if (sortParam === 'max_streak') {
            return (b.maxStreak - a.maxStreak)
              || (b.currentStreak - a.currentStreak)
              || (b.solvedCount - a.solvedCount)
              || (b.activeDays - a.activeDays)
              || a.displayName.localeCompare(b.displayName);
          }
          return (b.solvedCount - a.solvedCount)
            || (b.currentStreak - a.currentStreak)
            || (b.maxStreak - a.maxStreak)
            || (b.activeDays - a.activeDays)
            || a.displayName.localeCompare(b.displayName);
        });

        const ranked = entries.map((entry, idx) => ({ rank: idx + 1, ...entry }));
        const myEntry = viewerId ? (ranked.find(e => e.isSelf) || null) : null;
        return json({
          sort: ['streak', 'max_streak'].includes(sortParam) ? sortParam : 'solved',
          summary: {
            totalUsers: ranked.length,
            activeStreaks: ranked.filter(e => e.currentStreak > 0).length,
            solvedTodayUsers: ranked.filter(e => e.solvedToday > 0).length
          },
          myEntry,
          users: ranked
        });
      }

      if (path === '/api/auth/session' && request.method === 'GET') {
        const auth = await authenticate(request, env.DB);
        return json({ user: auth.user });
      }

      if (path === '/api/auth/signup' && request.method === 'POST') {
        await ensureUserSchema(env.DB);
        const b = await readJson(request);
        const username = normalizeUsername(b?.username);
        if (!username) return error('Username must be 3 to 30 characters (letters, numbers, _, ., -).', 400);
        const email = normalizeEmail(b?.email);
        if (!email) return error('Enter a valid email address.', 400);
        if (!validPassword(b?.password)) return error('Password must be 8 to 128 characters.', 400);
        const existing = await env.DB.prepare('SELECT id, email, username FROM dsa_users WHERE username = ? OR email = ? LIMIT 1')
          .bind(username, email).first();
        if (existing) {
          if (existing.username === username) return error('This username is already taken.', 409);
          return error('An account with this email already exists.', 409);
        }
        const id = crypto.randomUUID();
        const passwordHash = await hashPassword(b.password);
        try {
          await env.DB.prepare('INSERT INTO dsa_users (id, username, email, password_hash) VALUES (?, ?, ?, ?)')
            .bind(id, username, email, passwordHash).run();
        } catch (err) {
          if (String(err?.message).includes('UNIQUE')) {
            return error(String(err?.message).includes('username') ? 'This username is already taken.' : 'An account with this email already exists.', 409);
          }
          throw err;
        }
        const token = await createSession(env.DB, id);
        return json({ user: { id, email, username } }, 201, { 'Set-Cookie': makeCookie(SESSION_COOKIE, token, url, SESSION_TTL_MS / 1000) });
      }

      if (path === '/api/auth/signin' && request.method === 'POST') {
        await ensureUserSchema(env.DB);
        const b = await readJson(request);
        const rawIdentifier = typeof b?.identifier === 'string'
          ? b.identifier
          : (typeof b?.email === 'string' ? b.email : b?.username);
        const identifier = typeof rawIdentifier === 'string' ? rawIdentifier.trim().toLowerCase() : '';
        if (!identifier || typeof b?.password !== 'string') return error('Invalid username/email or password.', 401);
        const isEmail = identifier.includes('@');
        const normalized = isEmail ? normalizeEmail(identifier) : normalizeUsername(identifier);
        if (!normalized) return error('Invalid username/email or password.', 401);
        const user = await env.DB.prepare(
          isEmail
            ? 'SELECT id, email, username, password_hash FROM dsa_users WHERE email = ? LIMIT 1'
            : 'SELECT id, email, username, password_hash FROM dsa_users WHERE username = ? LIMIT 1'
        ).bind(normalized).first();
        if (!user?.password_hash || !(await verifyPassword(b.password, user.password_hash))) {
          return error('Invalid username/email or password.', 401);
        }
        const token = await createSession(env.DB, user.id);
        return json({ user: { id: user.id, email: user.email, username: user.username || null } }, 200, {
          'Set-Cookie': makeCookie(SESSION_COOKIE, token, url, SESSION_TTL_MS / 1000)
        });
      }

      if (path === '/api/auth/signout' && request.method === 'POST') {
        const token = extractToken(request);
        if (token) {
          await env.DB.prepare('DELETE FROM dsa_sessions WHERE token_hash = ?').bind(await sha256Hex(token)).run();
        }
        return json({ ok: true }, 200, { 'Set-Cookie': makeCookie(SESSION_COOKIE, '', url, 0) });
      }

      if (path === '/api/auth/google' && request.method === 'GET') return handleGoogleStart(env, url);
      if (path === '/api/auth/google/callback' && request.method === 'GET') return handleGoogleCallback(request, env, url);

      if (path === '/api/auth/reset' && request.method === 'POST') {
        if (!env.RESEND_API_KEY || !env.RESET_FROM_EMAIL) return error('Password reset email is not configured.', 503);
        const b = await readJson(request);
        const email = normalizeEmail(b?.email);
        if (!email) return error('Enter a valid email address.', 400);
        const user = await env.DB.prepare('SELECT id, email FROM dsa_users WHERE email = ? LIMIT 1').bind(email).first();
        if (user) {
          const resetToken = randomToken(32);
          const tokenHash = await sha256Hex(resetToken);
          const expiresAt = new Date(Date.now() + RESET_TTL_MS).toISOString();
          await env.DB.prepare('INSERT INTO dsa_password_resets (token_hash, user_id, expires_at) VALUES (?, ?, ?)')
            .bind(tokenHash, user.id, expiresAt).run();
          const resetLink = `${url.origin}/?reset_token=${encodeURIComponent(resetToken)}`;
          const mailRes = await fetch('https://api.resend.com/emails', {
            method: 'POST',
            headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({
              from: env.RESET_FROM_EMAIL,
              to: [user.email],
              subject: 'Reset your DevBytix password',
              text: `Use this link within 1 hour to set a new password:\n\n${resetLink}\n`
            })
          });
          if (!mailRes.ok) return error('Could not send reset email. Try again.', 502);
        }
        return json({ ok: true });
      }

      if (path === '/api/auth/forgot/send-otp' && request.method === 'POST') {
        await ensureUserSchema(env.DB);
        if (!isOtpEmailConfigured(env)) {
          return error('Email OTP delivery is not configured on the server yet. Set Brevo, Resend, Gmail API, or OTP webhook secrets in Cloudflare Pages.', 503);
        }
        const b = await readJson(request);
        const rawIdentifier = typeof b?.identifier === 'string' ? b.identifier : b?.email;
        const trimmed = typeof rawIdentifier === 'string' ? rawIdentifier.trim().toLowerCase() : '';
        if (!trimmed) return error('Enter your Gmail / email address or username.', 400);
        const isEmail = trimmed.includes('@');
        if (isEmail && !normalizeEmail(trimmed)) return error('Enter a valid email address.', 400);
        if (!isEmail && !normalizeUsername(trimmed)) return error('Enter a valid username or email address.', 400);

        const user = await findUserByIdentifier(env.DB, trimmed);
        if (user) {
          const now = new Date().toISOString();
          await env.DB.prepare('DELETE FROM dsa_password_otps WHERE user_id = ? OR expires_at <= ?').bind(user.id, now).run();
          const otp = generateSixDigitOtp();
          const otpId = crypto.randomUUID();
          const otpHash = await sha256Hex(`${user.id}:${otp}:${user.email}`);
          const expiresAt = new Date(Date.now() + OTP_TTL_MS).toISOString();
          await env.DB.prepare(
            'INSERT INTO dsa_password_otps (id, user_id, email, otp_hash, attempts, verified, expires_at) VALUES (?, ?, ?, ?, 0, 0, ?)'
          ).bind(otpId, user.id, user.email, otpHash, expiresAt).run();
          const sent = await sendOtpEmail(env, user.email, otp).catch(() => false);
          if (!sent) {
            await env.DB.prepare('DELETE FROM dsa_password_otps WHERE id = ?').bind(otpId).run();
            return error('Could not send OTP email. Please check email sender configuration and try again.', 502);
          }
        }
        return json({ ok: true, message: 'If an account matches, a 6-digit OTP has been sent to the registered email.' });
      }

      if (path === '/api/auth/forgot/verify-otp' && request.method === 'POST') {
        await ensureUserSchema(env.DB);
        const b = await readJson(request);
        const rawIdentifier = typeof b?.identifier === 'string' ? b.identifier : b?.email;
        const otp = String(b?.otp || '').trim();
        if (!/^\d{6}$/.test(otp)) return error('Enter the 6-digit OTP sent to your email.', 400);
        const user = await findUserByIdentifier(env.DB, rawIdentifier);
        if (!user) return error('Invalid or expired OTP.', 400);

        const now = new Date().toISOString();
        const row = await env.DB.prepare(
          `SELECT id, email, otp_hash, attempts FROM dsa_password_otps
           WHERE user_id = ? AND verified = 0 AND expires_at > ?
           ORDER BY created_at DESC LIMIT 1`
        ).bind(user.id, now).first();
        if (!row) return error('Invalid or expired OTP. Please request a new one.', 400);
        if (Number(row.attempts) >= OTP_MAX_ATTEMPTS) {
          return error('Too many incorrect OTP attempts. Please request a new OTP.', 429);
        }

        const candidateHash = await sha256Hex(`${user.id}:${otp}:${row.email}`);
        if (!timingSafeEqualStr(candidateHash, row.otp_hash)) {
          await env.DB.prepare('UPDATE dsa_password_otps SET attempts = attempts + 1 WHERE id = ?').bind(row.id).run();
          const remaining = OTP_MAX_ATTEMPTS - (Number(row.attempts) + 1);
          return error(remaining > 0 ? `Incorrect OTP. ${remaining} attempt${remaining === 1 ? '' : 's'} left.` : 'Too many incorrect OTP attempts. Please request a new OTP.', 400);
        }

        const resetToken = randomToken(32);
        const resetTokenHash = await sha256Hex(resetToken);
        const resetExpiresAt = new Date(Date.now() + OTP_TTL_MS).toISOString();
        await env.DB.prepare(
          'UPDATE dsa_password_otps SET verified = 1, reset_token_hash = ?, expires_at = ? WHERE id = ?'
        ).bind(resetTokenHash, resetExpiresAt, row.id).run();
        return json({ ok: true, resetToken });
      }

      if (path === '/api/auth/forgot/reset-password' && request.method === 'POST') {
        await ensureUserSchema(env.DB);
        const b = await readJson(request);
        if (typeof b?.resetToken !== 'string' || b.resetToken.length < 16) {
          return error('OTP verification token is missing or invalid.', 401);
        }
        if (!validPassword(b?.password)) return error('Password must be 8 to 128 characters.', 400);

        const resetTokenHash = await sha256Hex(b.resetToken);
        const now = new Date().toISOString();
        const row = await env.DB.prepare(
          `SELECT o.id AS otp_id, u.id, u.email, u.username
           FROM dsa_password_otps o
           JOIN dsa_users u ON u.id = o.user_id
           WHERE o.reset_token_hash = ? AND o.verified = 1 AND o.expires_at > ?
           LIMIT 1`
        ).bind(resetTokenHash, now).first();
        if (!row) return error('OTP session expired. Please verify a new OTP.', 401);

        const passwordHash = await hashPassword(b.password);
        await env.DB.prepare('DELETE FROM dsa_password_otps WHERE user_id = ?').bind(row.id).run();
        await env.DB.prepare('UPDATE dsa_users SET password_hash = ? WHERE id = ?').bind(passwordHash, row.id).run();
        await env.DB.prepare('DELETE FROM dsa_sessions WHERE user_id = ?').bind(row.id).run();
        const sessionToken = await createSession(env.DB, row.id);
        return json({ user: { id: row.id, email: row.email, username: row.username || null } }, 200, {
          'Set-Cookie': makeCookie(SESSION_COOKIE, sessionToken, url, SESSION_TTL_MS / 1000)
        });
      }

      if (path === '/api/auth/change-password' && request.method === 'POST') {
        await ensureUserSchema(env.DB);
        const auth = await authenticate(request, env.DB);
        if (!auth.user) return error('Sign in required.', 401);
        const b = await readJson(request);
        if (typeof b?.currentPassword !== 'string' || !b.currentPassword) {
          return error('Enter your current password.', 400);
        }
        if (!validPassword(b?.newPassword)) {
          return error('New password must be 8 to 128 characters.', 400);
        }
        const userRow = await env.DB.prepare('SELECT id, email, username, password_hash FROM dsa_users WHERE id = ? LIMIT 1')
          .bind(auth.user.id).first();
        if (!userRow?.password_hash) {
          return error('This account does not have a password set yet. Use Forgot password on sign in.', 400);
        }
        if (!(await verifyPassword(b.currentPassword, userRow.password_hash))) {
          return error('Current password is incorrect.', 401);
        }
        if (b.newPassword === b.currentPassword) {
          return error('New password must be different from your current password.', 400);
        }
        const passwordHash = await hashPassword(b.newPassword);
        await env.DB.prepare('UPDATE dsa_users SET password_hash = ? WHERE id = ?').bind(passwordHash, userRow.id).run();
        await env.DB.prepare('DELETE FROM dsa_sessions WHERE user_id = ?').bind(userRow.id).run();
        const sessionToken = await createSession(env.DB, userRow.id);
        return json({
          ok: true,
          message: 'Password updated successfully.',
          user: { id: userRow.id, email: userRow.email, username: userRow.username || null }
        }, 200, {
          'Set-Cookie': makeCookie(SESSION_COOKIE, sessionToken, url, SESSION_TTL_MS / 1000)
        });
      }

      if (path === '/api/auth/update-password' && request.method === 'POST') {
        const b = await readJson(request);
        if (!validPassword(b?.password)) return error('Password must be 8 to 128 characters.', 400);
        let user = null;
        if (typeof b?.token === 'string' && b.token) {
          const tokenHash = await sha256Hex(b.token);
          const now = new Date().toISOString();
          const resetRow = await env.DB.prepare(
            'SELECT u.id, u.email, u.username FROM dsa_password_resets r JOIN dsa_users u ON u.id = r.user_id WHERE r.token_hash = ? AND r.expires_at > ? LIMIT 1'
          ).bind(tokenHash, now).first();
          if (!resetRow) return error('Reset link is invalid or expired.', 401);
          await env.DB.prepare('DELETE FROM dsa_password_resets WHERE token_hash = ?').bind(tokenHash).run();
          user = resetRow;
        } else {
          const auth = await authenticate(request, env.DB);
          if (!auth.user) return error('Sign in required.', 401);
          if (typeof b?.currentPassword !== 'string' || !b.currentPassword) {
            return error('Enter your current password.', 400);
          }
          const userRow = await env.DB.prepare('SELECT id, email, username, password_hash FROM dsa_users WHERE id = ? LIMIT 1')
            .bind(auth.user.id).first();
          if (!userRow?.password_hash || !(await verifyPassword(b.currentPassword, userRow.password_hash))) {
            return error('Current password is incorrect.', 401);
          }
          user = userRow;
        }
        const passwordHash = await hashPassword(b.password);
        await env.DB.prepare('UPDATE dsa_users SET password_hash = ? WHERE id = ?').bind(passwordHash, user.id).run();
        await env.DB.prepare('DELETE FROM dsa_sessions WHERE user_id = ?').bind(user.id).run();
        const sessionToken = await createSession(env.DB, user.id);
        return json({ user: { id: user.id, email: user.email, username: user.username || null } }, 200, {
          'Set-Cookie': makeCookie(SESSION_COOKIE, sessionToken, url, SESSION_TTL_MS / 1000)
        });
      }

      const auth = await authenticate(request, env.DB);
      if (auth.status === 'missing') return error('Sign in required.', 401);
      if (auth.status === 'invalid' || !auth.user) return error('Session expired or invalid.', 401);

      if (path === '/api/catalog' && request.method === 'GET') {
        const [cats, problems] = await Promise.all([
          env.DB.prepare('SELECT id, name, prerequisites, problem_count FROM dsa_categories ORDER BY id ASC LIMIT 100').all(),
          env.DB.prepare(
            'SELECT id, sort_order, topic_order, category_id, pattern, title, level, track, platform, url, link_type, link_note FROM dsa_problems ORDER BY sort_order ASC LIMIT 1000'
          ).all()
        ]);
        const categories = cats.results || [];
        const rows = problems.results || [];
        if (rows.length !== 566 || categories.length !== 31) {
          return error('Sheet seed incomplete. Run sql/setup.sql against your D1 database.', 503);
        }
        return json({ categories, problems: rows });
      }

      if (path === '/api/progress' && request.method === 'GET') {
        const res = await env.DB.prepare('SELECT problem_id, status, bookmarked FROM dsa_progress WHERE user_id = ? LIMIT 1000')
          .bind(auth.user.id).all();
        const rows = (res.results || []).map(r => ({
          problem_id: r.problem_id,
          status: r.status,
          bookmarked: Boolean(r.bookmarked)
        }));
        return json(rows);
      }

      const match = path.match(/^\/api\/progress\/(DSA-\d{4})$/);
      if (match && request.method === 'PUT') {
        const b = await readJson(request);
        if (!b || !STATUSES.has(b.status) || typeof b.bookmarked !== 'boolean') {
          return error('Invalid progress values.', 400);
        }
        const problem = await env.DB.prepare('SELECT id FROM dsa_problems WHERE id = ? LIMIT 1').bind(match[1]).first();
        if (!problem) return error('Problem not found.', 404);
        const now = new Date().toISOString();
        const saved = await env.DB.prepare(
          `INSERT INTO dsa_progress (user_id, problem_id, status, bookmarked, updated_at)
           VALUES (?, ?, ?, ?, ?)
           ON CONFLICT(user_id, problem_id) DO UPDATE SET
             status = excluded.status,
             bookmarked = excluded.bookmarked,
             updated_at = CASE
               WHEN excluded.status = 'Solved' AND dsa_progress.status = 'Solved' THEN dsa_progress.updated_at
               ELSE excluded.updated_at
             END
           RETURNING problem_id, status, bookmarked`
        ).bind(auth.user.id, match[1], b.status, b.bookmarked ? 1 : 0, now).first();
        return json({
          problem_id: saved.problem_id,
          status: saved.status,
          bookmarked: Boolean(saved.bookmarked)
        });
      }

      if (path === '/api/companies' && request.method === 'GET') {
        const [compRes, secRes, statRes] = await Promise.all([
          env.DB.prepare(
            `SELECT slug, name, sheet_id, sheet_name, description, level_definition, link_verification,
                    total_count, core_count, stretch_count, coding_count, guide_count, sort_order
             FROM dsa_companies ORDER BY sort_order ASC LIMIT 100`
          ).all(),
          env.DB.prepare(
            `SELECT company_slug, id, name, sort_order, problem_count, track, description
             FROM dsa_company_sections ORDER BY sort_order ASC LIMIT 200`
          ).all(),
          env.DB.prepare(
            `SELECT p.company_slug,
                    COUNT(CASE WHEN pr.status = 'Solved' THEN 1 END) AS solved_count,
                    COUNT(CASE WHEN pr.status = 'Attempted' THEN 1 END) AS attempted_count,
                    COUNT(CASE WHEN pr.status = 'Solved' AND p.section = 'Core' THEN 1 END) AS core_solved,
                    COUNT(CASE WHEN pr.status = 'Solved' AND p.section = 'Stretch' THEN 1 END) AS stretch_solved,
                    COUNT(CASE WHEN pr.bookmarked = 1 THEN 1 END) AS bookmarked_count,
                    COUNT(CASE WHEN pr.revision = 1 THEN 1 END) AS revision_count
             FROM dsa_company_progress pr
             JOIN dsa_company_problems p ON p.id = pr.problem_id
             WHERE pr.user_id = ?
             GROUP BY p.company_slug`
          ).bind(auth.user.id).all()
        ]);
        const sectionsBySlug = new Map();
        for (const s of secRes.results || []) {
          if (!sectionsBySlug.has(s.company_slug)) sectionsBySlug.set(s.company_slug, []);
          sectionsBySlug.get(s.company_slug).push(s);
        }
        const statsBySlug = new Map((statRes.results || []).map(r => [r.company_slug, r]));
        const companies = (compRes.results || []).map(c => {
          const st = statsBySlug.get(c.slug) || {};
          return {
            ...c,
            sections: sectionsBySlug.get(c.slug) || [],
            stats: {
              solved: Number(st.solved_count || 0),
              attempted: Number(st.attempted_count || 0),
              coreSolved: Number(st.core_solved || 0),
              stretchSolved: Number(st.stretch_solved || 0),
              bookmarked: Number(st.bookmarked_count || 0),
              revision: Number(st.revision_count || 0)
            }
          };
        });
        return json({ companies });
      }

      const compMatch = path.match(/^\/api\/companies\/([a-z0-9-]+)$/);
      if (compMatch && request.method === 'GET') {
        const slug = compMatch[1];
        const comp = await env.DB.prepare(
          `SELECT slug, name, sheet_id, sheet_name, description, level_definition, link_verification,
                  total_count, core_count, stretch_count, coding_count, guide_count, oa_references_json
           FROM dsa_companies WHERE slug = ? LIMIT 1`
        ).bind(slug).first();
        if (!comp) return error('Company sheet not found.', 404);
        const [secRes, catRes, probRes, progRes] = await Promise.all([
          env.DB.prepare(
            `SELECT id, name, sort_order, problem_count, track, description
             FROM dsa_company_sections WHERE company_slug = ? ORDER BY sort_order ASC`
          ).bind(slug).all(),
          env.DB.prepare(
            `SELECT id, name, prerequisites, problem_count, core_count, stretch_count
             FROM dsa_company_categories WHERE company_slug = ? ORDER BY id ASC`
          ).bind(slug).all(),
          env.DB.prepare(
            `SELECT id, company_slug, sheet_id, sort_order, topic_order, section, section_order,
                    category_id, pattern, title, level, difficulty, track, platform, url, fallback_url,
                    links_json, link_type, link_note, learning_objective, time_limit_minutes,
                    study_day, scheduled_date, exercise_type
             FROM dsa_company_problems WHERE company_slug = ? ORDER BY sort_order ASC LIMIT 2000`
          ).bind(slug).all(),
          env.DB.prepare(
            `SELECT pr.problem_id, pr.status, pr.bookmarked, pr.revision
             FROM dsa_company_progress pr
             JOIN dsa_company_problems p ON p.id = pr.problem_id
             WHERE pr.user_id = ? AND p.company_slug = ? LIMIT 2000`
          ).bind(auth.user.id, slug).all()
        ]);
        const { oa_references_json, ...compRest } = comp;
        const company = { ...compRest, oa_references: safeJson(oa_references_json, []) };
        const problems = (probRes.results || []).map(({ links_json, ...p }) => ({
          ...p,
          links: safeJson(links_json, [])
        }));
        const progress = (progRes.results || []).map(r => ({
          problem_id: r.problem_id,
          status: r.status,
          bookmarked: Boolean(r.bookmarked),
          revision: Boolean(r.revision)
        }));
        return json({
          company,
          sections: secRes.results || [],
          categories: catRes.results || [],
          problems,
          progress
        });
      }

      if (path === '/api/company-progress' && request.method === 'GET') {
        const res = await env.DB.prepare(
          `SELECT pr.problem_id, pr.status, pr.bookmarked, pr.revision,
                  p.company_slug, c.name AS company_name, p.section, p.category_id,
                  cat.name AS category_name, p.pattern, p.title, p.level, p.difficulty,
                  p.platform, p.url, p.links_json, p.link_type, p.link_note,
                  p.learning_objective, p.time_limit_minutes, p.exercise_type
           FROM dsa_company_progress pr
           JOIN dsa_company_problems p ON p.id = pr.problem_id
           JOIN dsa_companies c ON c.slug = p.company_slug
           JOIN dsa_company_categories cat ON cat.company_slug = p.company_slug AND cat.id = p.category_id
           WHERE pr.user_id = ? AND (pr.bookmarked = 1 OR pr.revision = 1 OR pr.status != 'Not started')
           ORDER BY p.company_slug ASC, p.sort_order ASC LIMIT 2000`
        ).bind(auth.user.id).all();
        const rows = (res.results || []).map(({ links_json, bookmarked, revision, ...r }) => {
          let links = [];
          try { links = JSON.parse(links_json); } catch {}
          return { ...r, links, bookmarked: Boolean(bookmarked), revision: Boolean(revision) };
        });
        return json(rows);
      }

      const compProgMatch = path.match(/^\/api\/company-progress\/([A-Z0-9]+-\d+)$/);
      if (compProgMatch && request.method === 'PUT') {
        const b = await readJson(request);
        const rev = b?.revision === undefined ? false : b.revision;
        if (!b || !STATUSES.has(b.status) || typeof b.bookmarked !== 'boolean' || typeof rev !== 'boolean') {
          return error('Invalid progress values.', 400);
        }
        const problem = await env.DB.prepare('SELECT id FROM dsa_company_problems WHERE id = ? LIMIT 1')
          .bind(compProgMatch[1]).first();
        if (!problem) return error('Problem not found.', 404);
        const now = new Date().toISOString();
        const saved = await env.DB.prepare(
          `INSERT INTO dsa_company_progress (user_id, problem_id, status, bookmarked, revision, updated_at)
           VALUES (?, ?, ?, ?, ?, ?)
           ON CONFLICT(user_id, problem_id) DO UPDATE SET
             status = excluded.status,
             bookmarked = excluded.bookmarked,
             revision = excluded.revision,
             updated_at = CASE
               WHEN excluded.status = 'Solved' AND dsa_company_progress.status = 'Solved' THEN dsa_company_progress.updated_at
               ELSE excluded.updated_at
             END
           RETURNING problem_id, status, bookmarked, revision`
        ).bind(auth.user.id, compProgMatch[1], b.status, b.bookmarked ? 1 : 0, rev ? 1 : 0, now).first();
        return json({
          problem_id: saved.problem_id,
          status: saved.status,
          bookmarked: Boolean(saved.bookmarked),
          revision: Boolean(saved.revision)
        });
      }

      if (path === '/api/cp' && request.method === 'GET') {
        const [platRes, sheetRes, secRes, statRes] = await Promise.all([
          env.DB.prepare('SELECT slug, name, description, sort_order FROM dsa_cp_platforms ORDER BY sort_order ASC LIMIT 50').all(),
          env.DB.prepare(
            `SELECT id, platform_slug, slug, name, subtitle, description, level_definition, link_verification,
                    total_count, reserve_count, candidate_count, sort_order
             FROM dsa_cp_sheets ORDER BY sort_order ASC LIMIT 100`
          ).all(),
          env.DB.prepare(
            `SELECT sheet_id, id, name, sort_order, problem_count, track, description, target_rating, is_reserve
             FROM dsa_cp_sections ORDER BY sort_order ASC LIMIT 200`
          ).all(),
          env.DB.prepare(
            `SELECT p.sheet_id,
                    COUNT(CASE WHEN pr.status = 'Solved' AND p.is_reserve = 0 THEN 1 END) AS solved_count,
                    COUNT(CASE WHEN pr.status = 'Attempted' AND p.is_reserve = 0 THEN 1 END) AS attempted_count,
                    COUNT(CASE WHEN pr.status = 'Solved' AND p.section = 'Pupil' THEN 1 END) AS pupil_solved,
                    COUNT(CASE WHEN pr.status = 'Solved' AND p.section = 'Specialist' THEN 1 END) AS specialist_solved,
                    COUNT(CASE WHEN pr.status = 'Solved' AND p.section = 'Expert' THEN 1 END) AS expert_solved,
                    COUNT(CASE WHEN pr.status = 'Solved' AND p.is_reserve = 1 THEN 1 END) AS reserve_solved,
                    COUNT(CASE WHEN pr.bookmarked = 1 THEN 1 END) AS bookmarked_count,
                    COUNT(CASE WHEN pr.revision = 1 THEN 1 END) AS revision_count
             FROM dsa_cp_progress pr
             JOIN dsa_cp_problems p ON p.id = pr.problem_id
             WHERE pr.user_id = ?
             GROUP BY p.sheet_id`
          ).bind(auth.user.id).all()
        ]);
        const statsBySheet = new Map((statRes.results || []).map(r => [r.sheet_id, r]));
        const platforms = buildCpPlatforms(platRes.results, sheetRes.results, secRes.results, statsBySheet);
        return json({ platforms });
      }

      const cpSheetMatch = path.match(/^\/api\/cp\/([a-z0-9-]+)\/([a-z0-9-]+)$/);
      if (cpSheetMatch && request.method === 'GET') {
        const [, platformSlug, sheetSlug] = cpSheetMatch;
        const [platform, sheet] = await Promise.all([
          env.DB.prepare('SELECT slug, name, description FROM dsa_cp_platforms WHERE slug = ? LIMIT 1').bind(platformSlug).first(),
          env.DB.prepare(
            `SELECT id, platform_slug, slug, name, subtitle, description, level_definition, link_verification,
                    total_count, reserve_count, candidate_count, sources_json, display_hints_json
             FROM dsa_cp_sheets WHERE platform_slug = ? AND slug = ? LIMIT 1`
          ).bind(platformSlug, sheetSlug).first()
        ]);
        if (!platform || !sheet) return error('Competitive programming sheet not found.', 404);
        const [secRes, catRes, probRes, progRes] = await Promise.all([
          env.DB.prepare(
            `SELECT id, name, sort_order, problem_count, track, description, target_rating, is_reserve
             FROM dsa_cp_sections WHERE sheet_id = ? ORDER BY sort_order ASC`
          ).bind(sheet.id).all(),
          env.DB.prepare(
            `SELECT id, name, rating, prerequisites, problem_count, reserve_count
             FROM dsa_cp_categories WHERE sheet_id = ? ORDER BY rating ASC, id ASC`
          ).bind(sheet.id).all(),
          env.DB.prepare(
            `SELECT id, sheet_id, sort_order, topic_order, section, section_order, category_id,
                    pattern, title, level, difficulty, track, platform, url, links_json, link_type,
                    link_note, learning_objective, time_limit_minutes, rating, codeforces_id,
                    contest_id, problem_index, practice_mode, hide_pattern_by_default,
                    selection_role, is_reserve
             FROM dsa_cp_problems WHERE sheet_id = ? ORDER BY sort_order ASC LIMIT 2000`
          ).bind(sheet.id).all(),
          env.DB.prepare(
            `SELECT pr.problem_id, pr.status, pr.bookmarked, pr.revision
             FROM dsa_cp_progress pr
             JOIN dsa_cp_problems p ON p.id = pr.problem_id
             WHERE pr.user_id = ? AND p.sheet_id = ? LIMIT 2000`
          ).bind(auth.user.id, sheet.id).all()
        ]);
        const { sources_json, display_hints_json, ...sheetRest } = sheet;
        return json({
          platform,
          sheet: {
            ...sheetRest,
            sources: safeJson(sources_json, []),
            display_hints: safeJson(display_hints_json, {})
          },
          sections: (secRes.results || []).map(s => ({ ...s, is_reserve: Boolean(s.is_reserve) })),
          categories: catRes.results || [],
          problems: (probRes.results || []).map(({ links_json, hide_pattern_by_default, is_reserve, ...p }) => ({
            ...p,
            links: safeJson(links_json, []),
            hide_pattern_by_default: Boolean(hide_pattern_by_default),
            is_reserve: Boolean(is_reserve)
          })),
          progress: (progRes.results || []).map(r => ({
            problem_id: r.problem_id,
            status: r.status,
            bookmarked: Boolean(r.bookmarked),
            revision: Boolean(r.revision)
          }))
        });
      }

      if (path === '/api/cp-progress' && request.method === 'GET') {
        const res = await env.DB.prepare(
          `SELECT pr.problem_id, pr.status, pr.bookmarked, pr.revision,
                  p.sheet_id, sh.platform_slug, pl.name AS platform_name, sh.slug AS sheet_slug,
                  sh.name AS sheet_name, p.section, p.category_id, cat.name AS category_name,
                  p.pattern, p.title, p.level, p.difficulty, p.platform, p.url, p.links_json,
                  p.link_type, p.link_note, p.learning_objective, p.time_limit_minutes,
                  p.rating, p.codeforces_id, p.practice_mode, p.is_reserve
           FROM dsa_cp_progress pr
           JOIN dsa_cp_problems p ON p.id = pr.problem_id
           JOIN dsa_cp_sheets sh ON sh.id = p.sheet_id
           JOIN dsa_cp_platforms pl ON pl.slug = sh.platform_slug
           JOIN dsa_cp_categories cat ON cat.sheet_id = p.sheet_id AND cat.id = p.category_id
           WHERE pr.user_id = ? AND (pr.bookmarked = 1 OR pr.revision = 1 OR pr.status != 'Not started')
           ORDER BY p.sheet_id ASC, p.sort_order ASC LIMIT 2000`
        ).bind(auth.user.id).all();
        const rows = (res.results || []).map(({ links_json, bookmarked, revision, is_reserve, ...r }) => ({
          ...r,
          links: safeJson(links_json, []),
          bookmarked: Boolean(bookmarked),
          revision: Boolean(revision),
          is_reserve: Boolean(is_reserve)
        }));
        return json(rows);
      }

      const cpProgMatch = path.match(/^\/api\/cp-progress\/([A-Z0-9]+-[A-Za-z0-9]+)$/);
      if (cpProgMatch && request.method === 'PUT') {
        const b = await readJson(request);
        const rev = b?.revision === undefined ? false : b.revision;
        if (!b || !STATUSES.has(b.status) || typeof b.bookmarked !== 'boolean' || typeof rev !== 'boolean') {
          return error('Invalid progress values.', 400);
        }
        const problem = await env.DB.prepare('SELECT id FROM dsa_cp_problems WHERE id = ? LIMIT 1')
          .bind(cpProgMatch[1]).first();
        if (!problem) return error('Problem not found.', 404);
        const now = new Date().toISOString();
        const saved = await env.DB.prepare(
          `INSERT INTO dsa_cp_progress (user_id, problem_id, status, bookmarked, revision, updated_at)
           VALUES (?, ?, ?, ?, ?, ?)
           ON CONFLICT(user_id, problem_id) DO UPDATE SET
             status = excluded.status,
             bookmarked = excluded.bookmarked,
             revision = excluded.revision,
             updated_at = CASE
               WHEN excluded.status = 'Solved' AND dsa_cp_progress.status = 'Solved' THEN dsa_cp_progress.updated_at
               ELSE excluded.updated_at
             END
           RETURNING problem_id, status, bookmarked, revision`
        ).bind(auth.user.id, cpProgMatch[1], b.status, b.bookmarked ? 1 : 0, rev ? 1 : 0, now).first();
        return json({
          problem_id: saved.problem_id,
          status: saved.status,
          bookmarked: Boolean(saved.bookmarked),
          revision: Boolean(saved.revision)
        });
      }

      if (path === '/api/social' && request.method === 'GET') {
        const [activity, follows] = await Promise.all([
          getUserActivity(env.DB, auth.user.id),
          getFollowLists(env.DB, auth.user.id, auth.user.id)
        ]);
        return json({
          followersCount: follows.followers.length,
          followingCount: follows.following.length,
          followers: follows.followers,
          following: follows.following,
          heatmap: activity.heatmap,
          streak: activity.streak,
          history: activity.history
        });
      }

      if (path === '/api/users/search' && request.method === 'GET') {
        const rawQ = (url.searchParams.get('q') || '').trim().toLowerCase();
        const escaped = rawQ.replace(/[\\%_]/g, '\\$&');
        const rows = rawQ
          ? (await env.DB.prepare(
              `SELECT u.id, u.username,
                      (SELECT COUNT(*) FROM dsa_progress dp WHERE dp.user_id = u.id AND dp.status = 'Solved') +
                      (SELECT COUNT(*) FROM dsa_company_progress dcp WHERE dcp.user_id = u.id AND dcp.status = 'Solved') +
                      (SELECT COUNT(*) FROM dsa_cp_progress dcpp JOIN dsa_cp_problems p ON p.id = dcpp.problem_id WHERE dcpp.user_id = u.id AND dcpp.status = 'Solved' AND p.is_reserve = 0) AS solved_count,
                      (SELECT COUNT(*) FROM dsa_follows f1 WHERE f1.following_id = u.id) AS followers_count,
                      (SELECT COUNT(*) FROM dsa_follows f2 WHERE f2.follower_id = u.id) AS following_count,
                      EXISTS(SELECT 1 FROM dsa_follows vf WHERE vf.follower_id = ? AND vf.following_id = u.id) AS is_following
               FROM dsa_users u
               WHERE u.username IS NOT NULL AND u.username LIKE ? ESCAPE '\\'
               ORDER BY CASE WHEN u.username = ? THEN 0 WHEN u.username LIKE ? ESCAPE '\\' THEN 1 ELSE 2 END, u.username ASC
               LIMIT 15`
            ).bind(auth.user.id, `%${escaped}%`, rawQ, `${escaped}%`).all()).results || []
          : (await env.DB.prepare(
              `SELECT u.id, u.username,
                      (SELECT COUNT(*) FROM dsa_progress dp WHERE dp.user_id = u.id AND dp.status = 'Solved') +
                      (SELECT COUNT(*) FROM dsa_company_progress dcp WHERE dcp.user_id = u.id AND dcp.status = 'Solved') +
                      (SELECT COUNT(*) FROM dsa_cp_progress dcpp JOIN dsa_cp_problems p ON p.id = dcpp.problem_id WHERE dcpp.user_id = u.id AND dcpp.status = 'Solved' AND p.is_reserve = 0) AS solved_count,
                      (SELECT COUNT(*) FROM dsa_follows f1 WHERE f1.following_id = u.id) AS followers_count,
                      (SELECT COUNT(*) FROM dsa_follows f2 WHERE f2.follower_id = u.id) AS following_count,
                      EXISTS(SELECT 1 FROM dsa_follows vf WHERE vf.follower_id = ? AND vf.following_id = u.id) AS is_following
               FROM dsa_users u
               WHERE u.username IS NOT NULL AND u.id != ?
               ORDER BY solved_count DESC, u.username ASC
               LIMIT 12`
            ).bind(auth.user.id, auth.user.id).all()).results || [];

        return json({
          users: rows.map(r => ({
            id: r.id,
            username: r.username,
            solvedCount: Number(r.solved_count || 0),
            followersCount: Number(r.followers_count || 0),
            followingCount: Number(r.following_count || 0),
            isFollowing: Boolean(r.is_following),
            isSelf: r.id === auth.user.id
          }))
        });
      }

      const userMatch = path.match(/^\/api\/users\/([a-zA-Z0-9_.-]+)$/);
      if (userMatch && request.method === 'GET') {
        const uname = normalizeUsername(userMatch[1]);
        if (!uname || uname === 'search') return error('User not found.', 404);
        const target = await env.DB.prepare('SELECT id, username, created_at FROM dsa_users WHERE username = ? LIMIT 1')
          .bind(uname).first();
        if (!target) return error('User not found.', 404);

        const [activity, follows, followCheck, dsaTotRes, levelTotRes, compTotRes, cpTotRes] = await Promise.all([
          getUserActivity(env.DB, target.id),
          getFollowLists(env.DB, target.id, auth.user.id),
          env.DB.prepare('SELECT 1 AS ok FROM dsa_follows WHERE follower_id = ? AND following_id = ? LIMIT 1')
            .bind(auth.user.id, target.id).first(),
          env.DB.prepare('SELECT COUNT(*) AS cnt FROM dsa_problems').first(),
          env.DB.prepare('SELECT level, COUNT(*) AS cnt FROM dsa_problems GROUP BY level').all(),
          env.DB.prepare('SELECT COALESCE(SUM(total_count), 0) AS cnt FROM dsa_companies').first(),
          env.DB.prepare('SELECT COALESCE(SUM(total_count), 0) AS cnt FROM dsa_cp_sheets').first()
        ]);

        const levelTotalsMap = new Map((levelTotRes.results || []).map(r => [r.level, Number(r.cnt || 0)]));
        const dsaTotal = Number(dsaTotRes?.cnt || 566);
        const companyTotal = Number(compTotRes?.cnt || 0);
        const cpTotal = Number(cpTotRes?.cnt || 0);

        return json({
          user: {
            id: target.id,
            username: target.username,
            created_at: target.created_at,
            isSelf: target.id === auth.user.id,
            isFollowing: Boolean(followCheck),
            followersCount: follows.followers.length,
            followingCount: follows.following.length
          },
          stats: {
            combinedSolved: activity.counts.combinedSolved,
            combinedTotal: dsaTotal + companyTotal + cpTotal,
            dsa: {
              solved: activity.counts.dsaSolved,
              total: dsaTotal,
              byLevel: DSA_LEVELS.map(lv => ({
                level: lv,
                solved: activity.dsaSolvedByLevel[lv] || 0,
                total: levelTotalsMap.get(lv) || 0
              }))
            },
            company: { solved: activity.counts.companySolved, total: companyTotal },
            cp: { solved: activity.counts.cpSolved, total: cpTotal }
          },
          heatmap: activity.heatmap,
          streak: activity.streak,
          history: activity.history,
          followers: follows.followers,
          following: follows.following
        });
      }

      const followMatch = path.match(/^\/api\/users\/([a-zA-Z0-9_.-]+)\/follow$/);
      if (followMatch && (request.method === 'POST' || request.method === 'DELETE')) {
        const uname = normalizeUsername(followMatch[1]);
        if (!uname) return error('User not found.', 404);
        const target = await env.DB.prepare('SELECT id, username FROM dsa_users WHERE username = ? LIMIT 1')
          .bind(uname).first();
        if (!target) return error('User not found.', 404);
        if (target.id === auth.user.id) return error('You cannot follow yourself.', 400);

        if (request.method === 'POST') {
          await env.DB.prepare('INSERT INTO dsa_follows (follower_id, following_id) VALUES (?, ?) ON CONFLICT DO NOTHING')
            .bind(auth.user.id, target.id).run();
        } else {
          await env.DB.prepare('DELETE FROM dsa_follows WHERE follower_id = ? AND following_id = ?')
            .bind(auth.user.id, target.id).run();
        }
        const cntRow = await env.DB.prepare('SELECT COUNT(*) AS cnt FROM dsa_follows WHERE following_id = ?')
          .bind(target.id).first();
        return json({
          username: target.username,
          following: request.method === 'POST',
          followersCount: Number(cntRow?.cnt || 0)
        });
      }

      return error('Not found.', 404);
    } catch (e) {
      console.error('API request failed', path, e?.message || e);
      return error('Server unavailable. Try again.', 502);
    }
  }
};
