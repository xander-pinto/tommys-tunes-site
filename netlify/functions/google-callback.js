/* ============================================================
   Google connect + callback (one function, two jobs)

   Same pattern as tiktok-callback.js. Registered in Google Cloud
   (project pinto-517119, OAuth client "pinto-pipeline-web") as the
   redirect URI:
     https://tommystunes.com/.netlify/functions/google-callback

   1. START: open that URL with nothing after it. Sets a one-time state
      cookie and sends you to Google's "Allow access?" screen, asking
      for read-only Search Console + Analytics, Business Profile (its only
      scope is business.manage; the job just reads), plus your email so
      the saved row says whose login it is.
   2. RETURN: Google sends the browser back with ?code=...&state=...
      The state is checked against the cookie, the code is swapped for
      tokens, and the refresh token is saved to Supabase oauth_tokens
      (provider 'google'). google-nightly.js uses it every night.

   Why not a service account: Search Console and GA4 both refused to
   add one (Dec 8-9, 2026), so the job logs in as the owner instead.

   Tokens are never shown on the page or written to the logs.

   Environment variables (Netlify, never in code):
     GOOGLE_CLIENT_ID           OAuth client ID (plain)
     GOOGLE_CLIENT_SECRET       OAuth client secret (secret, Production)
     SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
   ============================================================ */

const crypto = require('crypto');

const REDIRECT_URI = 'https://tommystunes.com/.netlify/functions/google-callback';
const SCOPES = [
  'openid',
  'email',
  'https://www.googleapis.com/auth/webmasters.readonly',
  'https://www.googleapis.com/auth/analytics.readonly',
  // Business Profile has no read-only scope; the nightly job only reads.
  'https://www.googleapis.com/auth/business.manage',
].join(' ');
const STATE_COOKIE = 'g_oauth_state';
const COOKIE_PATH = '/.netlify/functions/google-callback';

const clean = (v) => (v == null ? '' : String(v).trim());

function page(statusCode, title, message, extraHeaders = {}) {
  const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  return {
    statusCode,
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex', ...extraHeaders },
    body: `<!doctype html><meta charset="utf-8"><meta name="robots" content="noindex">
<title>${esc(title)}</title>
<body style="font-family:system-ui,sans-serif;max-width:32rem;margin:4rem auto;padding:0 1rem;line-height:1.5">
<h1 style="font-size:1.4rem">${esc(title)}</h1><p>${esc(message)}</p></body>`,
  };
}

function readCookie(event, name) {
  const header = (event.headers && (event.headers.cookie || event.headers.Cookie)) || '';
  const match = header.split(';').map((c) => c.trim()).find((c) => c.startsWith(name + '='));
  return match ? decodeURIComponent(match.slice(name.length + 1)) : '';
}

const clearCookie = `${STATE_COOKIE}=; Path=${COOKIE_PATH}; Max-Age=0; HttpOnly; Secure; SameSite=Lax`;

async function saveTokens(row) {
  const url = clean(process.env.SUPABASE_URL).replace(/\/+$/, '').replace(/\/rest\/v1$/, '');
  const key = clean(process.env.SUPABASE_SERVICE_ROLE_KEY);
  if (!url || !key) throw new Error('SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY not set');
  const res = await fetch(`${url}/rest/v1/oauth_tokens?on_conflict=provider,account_id`, {
    method: 'POST',
    headers: {
      apikey: key,
      ...(key.startsWith('eyJ') ? { Authorization: `Bearer ${key}` } : {}),
      'Content-Type': 'application/json',
      Prefer: 'resolution=merge-duplicates,return=minimal',
    },
    body: JSON.stringify(row),
  });
  if (!res.ok) throw new Error(`supabase ${res.status}: ${(await res.text()).slice(0, 300)}`);
}

exports.handler = async (event) => {
  const clientId = clean(process.env.GOOGLE_CLIENT_ID);
  const clientSecret = clean(process.env.GOOGLE_CLIENT_SECRET);
  if (!clientId || !clientSecret) {
    console.error('[google] GOOGLE_CLIENT_ID or GOOGLE_CLIENT_SECRET not set');
    return page(500, 'Not set up yet', 'The Google keys are missing from Netlify.');
  }

  const q = event.queryStringParameters || {};

  if (q.error) {
    console.warn('[google] authorize returned error:', clean(q.error));
    return page(400, 'Google did not connect', `Google said: ${clean(q.error)}`, { 'Set-Cookie': clearCookie });
  }

  // 1. START
  if (!q.code) {
    const state = crypto.randomBytes(24).toString('hex');
    const auth = new URL('https://accounts.google.com/o/oauth2/v2/auth');
    auth.search = new URLSearchParams({
      client_id: clientId,
      redirect_uri: REDIRECT_URI,
      response_type: 'code',
      scope: SCOPES,
      access_type: 'offline', // ask for a refresh token
      prompt: 'consent',      // always return one, even on a reconnect
      include_granted_scopes: 'true',
      state,
    }).toString();
    return {
      statusCode: 302,
      headers: {
        Location: auth.toString(),
        'Cache-Control': 'no-store',
        'Set-Cookie': `${STATE_COOKIE}=${state}; Path=${COOKIE_PATH}; Max-Age=600; HttpOnly; Secure; SameSite=Lax`,
      },
      body: '',
    };
  }

  // 2. RETURN
  const expected = readCookie(event, STATE_COOKIE);
  const got = clean(q.state);
  if (!expected || !got || expected.length !== got.length ||
      !crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(got))) {
    console.warn('[google] state mismatch; ignoring callback');
    return page(400, 'Link expired', 'Start again from the connect link. This one is stale or did not come from here.',
      { 'Set-Cookie': clearCookie });
  }

  try {
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        code: clean(q.code),
        grant_type: 'authorization_code',
        redirect_uri: REDIRECT_URI,
      }).toString(),
    });
    const tok = await tokenRes.json().catch(() => ({}));
    if (!tokenRes.ok || !tok.access_token) {
      console.error('[google] token exchange failed:', tokenRes.status, clean(tok.error), clean(tok.error_description));
      return page(502, 'Google did not connect', 'The code swap failed. Check the function log, then try again.',
        { 'Set-Cookie': clearCookie });
    }
    if (!tok.refresh_token) {
      console.error('[google] no refresh token returned');
      return page(502, 'Google did not connect',
        'Google did not hand out a long-lived pass. Remove "pinto-pipeline" at myaccount.google.com/permissions, then start again.',
        { 'Set-Cookie': clearCookie });
    }

    const infoRes = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
      headers: { Authorization: `Bearer ${tok.access_token}` },
    });
    const info = await infoRes.json().catch(() => ({}));
    if (!info.sub) throw new Error(`userinfo failed (${infoRes.status})`);

    const now = Date.now();
    await saveTokens({
      provider: 'google',
      account_id: info.sub,
      client: 'tommys-tunes',
      display_name: clean(info.email) || null,
      scope: clean(tok.scope) || null,
      access_token: tok.access_token,
      access_expires_at: new Date(now + Number(tok.expires_in || 0) * 1000).toISOString(),
      refresh_token: tok.refresh_token,
      refresh_expires_at: null, // Google refresh tokens don't expire on a timer
      updated_at: new Date(now).toISOString(),
    });

    const granted = clean(tok.scope);
    const missing = ['webmasters.readonly', 'analytics.readonly', 'business.manage'].filter((s) => !granted.includes(s));
    console.log(`[google] connected ${clean(info.email)}; missing scopes: ${missing.join(',') || 'none'}`);
    return page(200, missing.length ? 'Connected, but something is missing' : 'Google connected',
      missing.length
        ? `Saved, but these were not allowed: ${missing.join(', ')}. Start again and tick every box on Google's screen.`
        : `${clean(info.email)} is connected for Search Console, Analytics and Business Profile. You can close this tab.`,
      { 'Set-Cookie': clearCookie });
  } catch (err) {
    console.error('[google] callback failed:', err.message);
    return page(500, 'Google did not connect', 'Something broke saving the connection. Check the function log.',
      { 'Set-Cookie': clearCookie });
  }
};
