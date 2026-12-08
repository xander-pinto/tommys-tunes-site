/* ============================================================
   TikTok connect + callback (one function, two jobs)

   This is the "return address" registered in the TikTok developer app
   (Pinto Pipeline, sandbox "tommystunes"):
     https://tommystunes.com/.netlify/functions/tiktok-callback

   1. START: open that URL with nothing after it. The function makes a
      random one-time "state" value, keeps it in a short-lived cookie, and
      sends you to TikTok's "Allow Pinto Pipeline?" screen.
   2. RETURN: after you click Allow, TikTok sends the browser back here
      with ?code=...&state=... The function checks the state matches the
      cookie (so nobody can push their own code into it), swaps the code
      for an access token + refresh token, looks up the account's display
      name, and saves everything to Supabase oauth_tokens
      (~/Desktop/pinto-pipeline/03_oauth_tokens.sql).

   Tokens are never shown on the page or written to the logs.

   While the TikTok app is in Sandbox, only accounts listed as target
   users (just @tommystunes) can get past the Allow screen.

   Environment variables (Netlify, never in code):
     TIKTOK_CLIENT_KEY          sandbox Client key
     TIKTOK_CLIENT_SECRET       sandbox Client secret (mark as secret)
     SUPABASE_URL               already set for the lead pipeline
     SUPABASE_SERVICE_ROLE_KEY  already set for the lead pipeline
   ============================================================ */

const crypto = require('crypto');

const REDIRECT_URI = 'https://tommystunes.com/.netlify/functions/tiktok-callback';
const SCOPES = 'user.info.basic,user.info.stats,video.list';
const STATE_COOKIE = 'tt_oauth_state';
const COOKIE_PATH = '/.netlify/functions/tiktok-callback';

const clean = (v) => (v == null ? '' : String(v).trim());

function page(statusCode, title, message, extraHeaders = {}) {
  const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  return {
    statusCode,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Robots-Tag': 'noindex',
      ...extraHeaders,
    },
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
  const clientKey = clean(process.env.TIKTOK_CLIENT_KEY);
  const clientSecret = clean(process.env.TIKTOK_CLIENT_SECRET);
  if (!clientKey || !clientSecret) {
    console.error('[tiktok] TIKTOK_CLIENT_KEY or TIKTOK_CLIENT_SECRET not set');
    return page(500, 'Not set up yet', 'The TikTok keys are missing from Netlify.');
  }

  const q = event.queryStringParameters || {};

  // TikTok sends ?error=... if the person clicked Cancel or something failed.
  if (q.error) {
    console.warn('[tiktok] authorize returned error:', clean(q.error), clean(q.error_description));
    return page(400, 'TikTok did not connect', `TikTok said: ${clean(q.error_description) || clean(q.error)}`,
      { 'Set-Cookie': clearCookie });
  }

  // 1. START: no code yet, so send the browser to TikTok's Allow screen.
  if (!q.code) {
    const state = crypto.randomBytes(24).toString('hex');
    const auth = new URL('https://www.tiktok.com/v2/auth/authorize/');
    auth.search = new URLSearchParams({
      client_key: clientKey,
      scope: SCOPES,
      response_type: 'code',
      redirect_uri: REDIRECT_URI,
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

  // 2. RETURN: check the state matches what we set at the start.
  const expected = readCookie(event, STATE_COOKIE);
  const got = clean(q.state);
  if (!expected || !got || expected.length !== got.length ||
      !crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(got))) {
    console.warn('[tiktok] state mismatch; ignoring callback');
    return page(400, 'Link expired', 'Start again from the connect link. This one is stale or did not come from here.',
      { 'Set-Cookie': clearCookie });
  }

  try {
    // Swap the one-time code for tokens.
    const tokenRes = await fetch('https://open.tiktokapis.com/v2/oauth/token/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_key: clientKey,
        client_secret: clientSecret,
        code: clean(q.code),
        grant_type: 'authorization_code',
        redirect_uri: REDIRECT_URI,
      }).toString(),
    });
    const tok = await tokenRes.json().catch(() => ({}));
    if (!tokenRes.ok || !tok.access_token || !tok.refresh_token || !tok.open_id) {
      console.error('[tiktok] token exchange failed:', tokenRes.status, clean(tok.error), clean(tok.error_description));
      return page(502, 'TikTok did not connect', 'The code swap failed. Check the function log, then try again.',
        { 'Set-Cookie': clearCookie });
    }

    // Look up the display name (also proves the new token works).
    let displayName = null;
    try {
      const infoRes = await fetch('https://open.tiktokapis.com/v2/user/info/?fields=open_id,display_name', {
        headers: { Authorization: `Bearer ${tok.access_token}` },
      });
      const info = await infoRes.json().catch(() => ({}));
      displayName = clean(info && info.data && info.data.user && info.data.user.display_name) || null;
    } catch (err) {
      console.warn('[tiktok] user info lookup failed:', err.message);
    }

    const now = Date.now();
    await saveTokens({
      provider: 'tiktok',
      account_id: tok.open_id,
      client: 'tommys-tunes',
      display_name: displayName,
      scope: clean(tok.scope) || null,
      access_token: tok.access_token,
      access_expires_at: new Date(now + Number(tok.expires_in || 0) * 1000).toISOString(),
      refresh_token: tok.refresh_token,
      refresh_expires_at: tok.refresh_expires_in
        ? new Date(now + Number(tok.refresh_expires_in) * 1000).toISOString() : null,
      updated_at: new Date(now).toISOString(),
    });

    console.log(`[tiktok] connected ${displayName || 'account'}; scopes: ${clean(tok.scope)}`);
    return page(200, 'TikTok connected',
      `${displayName || 'The account'} is connected. Allowed: ${clean(tok.scope) || 'unknown'}. You can close this tab.`,
      { 'Set-Cookie': clearCookie });
  } catch (err) {
    console.error('[tiktok] callback failed:', err.message);
    return page(500, 'TikTok did not connect', 'Something broke saving the connection. Check the function log.',
      { 'Set-Cookie': clearCookie });
  }
};
