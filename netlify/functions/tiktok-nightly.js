/* ============================================================
   TikTok nightly stats (scheduled; see [functions."tiktok-nightly"]
   in netlify.toml for the time)

   For every TikTok account connected through tiktok-callback:
     1. Trade the refresh token ("membership card") for a fresh access
        token ("day pass") plus a NEW refresh token. TikTok retires the
        old card on use, so the new one is saved to oauth_tokens right
        away, before anything else can fail.
     2. Read account totals (followers, total likes, video count)
        -> Supabase account_stats, one row per day.
     3. Page through every video (20 per call)
        -> Supabase post_stats, one row per video per day.
   "Today" is the New York date. A second run on the same day updates
   that day's rows instead of duplicating them.

   If anything fails, it emails ALERT_EMAIL (Xander only) through Resend,
   because a quiet failure here is how the history gets lost.

   Tokens are never logged.

   Environment variables (Netlify, never in code):
     TIKTOK_CLIENT_KEY, TIKTOK_CLIENT_SECRET   same as tiktok-callback
     SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY   same as the lead pipeline
     RESEND_API_KEY                            same as the lead emails
     ALERT_EMAIL                               where failure alerts go
     EMAIL_FROM                                optional, as in the lead emails
   ============================================================ */

const TT = 'https://open.tiktokapis.com/v2';
const VIDEO_FIELDS = 'id,create_time,title,video_description,share_url,view_count,like_count,comment_count,share_count';
const MAX_PAGES = 30; // 600 videos; a guard against an endless cursor loop
const DEFAULT_FROM = "Tommy's Tunes <website@tommystunes.com>";

const clean = (v) => (v == null ? '' : String(v).trim());
const nyDate = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/New_York' }); // YYYY-MM-DD

/* ---------- Supabase ---------- */

function sbConfig() {
  const url = clean(process.env.SUPABASE_URL).replace(/\/+$/, '').replace(/\/rest\/v1$/, '');
  const key = clean(process.env.SUPABASE_SERVICE_ROLE_KEY);
  if (!url || !key) throw new Error('SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY not set');
  const headers = { apikey: key, 'Content-Type': 'application/json' };
  if (key.startsWith('eyJ')) headers.Authorization = `Bearer ${key}`;
  return { url, headers };
}

async function sb(path, { method = 'GET', body, prefer } = {}) {
  const { url, headers } = sbConfig();
  const res = await fetch(`${url}/rest/v1/${path}`, {
    method,
    headers: prefer ? { ...headers, Prefer: prefer } : headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`supabase ${method} ${path.split('?')[0]} ${res.status}: ${text.slice(0, 300)}`);
  return text ? JSON.parse(text) : null;
}

/* ---------- TikTok ---------- */

async function refresh(account) {
  const res = await fetch(`${TT}/oauth/token/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_key: clean(process.env.TIKTOK_CLIENT_KEY),
      client_secret: clean(process.env.TIKTOK_CLIENT_SECRET),
      grant_type: 'refresh_token',
      refresh_token: account.refresh_token,
    }).toString(),
  });
  const tok = await res.json().catch(() => ({}));
  if (!res.ok || !tok.access_token || !tok.refresh_token) {
    throw new Error(`token refresh failed (${res.status}): ${clean(tok.error)} ${clean(tok.error_description)}`.trim());
  }
  const now = Date.now();
  // Save the new card first. If this save fails, the alert says so loudly.
  await sb(`oauth_tokens?provider=eq.tiktok&account_id=eq.${encodeURIComponent(account.account_id)}`, {
    method: 'PATCH',
    prefer: 'return=minimal',
    body: {
      access_token: tok.access_token,
      access_expires_at: new Date(now + Number(tok.expires_in || 0) * 1000).toISOString(),
      refresh_token: tok.refresh_token,
      refresh_expires_at: tok.refresh_expires_in
        ? new Date(now + Number(tok.refresh_expires_in) * 1000).toISOString() : null,
      scope: clean(tok.scope) || account.scope,
      updated_at: new Date(now).toISOString(),
    },
  });
  return tok.access_token;
}

async function tiktok(path, accessToken, body) {
  const res = await fetch(`${TT}${path}`, {
    method: body ? 'POST' : 'GET',
    headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  const code = json && json.error && json.error.code;
  if (!res.ok || (code && code !== 'ok')) {
    throw new Error(`tiktok ${path.split('?')[0]} ${res.status}: ${clean(code)} ${clean(json.error && json.error.message)}`.trim());
  }
  return json.data || {};
}

async function collect(account, accessToken, day) {
  const info = await tiktok('/user/info/?fields=open_id,follower_count,following_count,likes_count,video_count', accessToken);
  const u = info.user || {};
  await sb('account_stats?on_conflict=platform,account_id,snapshot_date', {
    method: 'POST',
    prefer: 'resolution=merge-duplicates,return=minimal',
    body: [{
      client: account.client || 'tommys-tunes',
      platform: 'tiktok',
      account_id: account.account_id,
      snapshot_date: day,
      followers: u.follower_count ?? null,
      following: u.following_count ?? null,
      total_likes: u.likes_count ?? null,
      video_count: u.video_count ?? null,
    }],
  });

  const rows = [];
  let cursor;
  for (let page = 0; page < MAX_PAGES; page++) {
    const data = await tiktok(`/video/list/?fields=${VIDEO_FIELDS}`, accessToken,
      cursor ? { max_count: 20, cursor } : { max_count: 20 });
    for (const v of data.videos || []) {
      rows.push({
        client: account.client || 'tommys-tunes',
        platform: 'tiktok',
        post_id: String(v.id),
        posted_at: v.create_time ? new Date(v.create_time * 1000).toISOString() : null,
        caption: clean(v.video_description || v.title) || null,
        url: clean(v.share_url) || null,
        snapshot_date: day,
        views: v.view_count ?? null,
        likes: v.like_count ?? null,
        comments: v.comment_count ?? null,
        shares: v.share_count ?? null,
      });
    }
    if (!data.has_more || !data.cursor) break;
    cursor = data.cursor;
  }

  if (rows.length) {
    await sb('post_stats?on_conflict=platform,post_id,snapshot_date', {
      method: 'POST',
      prefer: 'resolution=merge-duplicates,return=minimal',
      body: rows,
    });
  }
  return { followers: u.follower_count, videos: rows.length };
}

/* ---------- alert ---------- */

async function alert(subject, lines) {
  const key = clean(process.env.RESEND_API_KEY);
  const to = clean(process.env.ALERT_EMAIL);
  if (!key || !to) { console.warn('[tiktok-nightly] no RESEND_API_KEY/ALERT_EMAIL; alert not sent'); return; }
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: clean(process.env.EMAIL_FROM) || DEFAULT_FROM,
        to: to.split(',').map((s) => s.trim()).filter(Boolean),
        subject,
        text: lines.join('\n') +
          '\n\nCheck: netlify logs --function tiktok-nightly' +
          '\nIf the error mentions the refresh token, reconnect at' +
          '\nhttps://tommystunes.com/.netlify/functions/tiktok-callback',
      }),
    });
    if (!res.ok) console.error('[tiktok-nightly] alert failed: Resend', res.status, await res.text());
  } catch (err) {
    console.error('[tiktok-nightly] alert failed:', err.message);
  }
}

/* ---------- run ---------- */

exports.handler = async () => {
  const day = nyDate();
  const problems = [];
  let accounts = [];

  try {
    accounts = await sb('oauth_tokens?provider=eq.tiktok&select=account_id,client,display_name,scope,refresh_token');
    if (!accounts.length) problems.push('No TikTok account is connected (oauth_tokens has no tiktok row).');
  } catch (err) {
    problems.push(`Could not read oauth_tokens: ${err.message}`);
  }

  for (const account of accounts) {
    const name = account.display_name || account.account_id;
    try {
      const accessToken = await refresh(account);
      const r = await collect(account, accessToken, day);
      console.log(`[tiktok-nightly] ${name}: ${r.videos} videos, ${r.followers} followers saved for ${day}`);
    } catch (err) {
      console.error(`[tiktok-nightly] ${name} failed:`, err.message);
      problems.push(`${name}: ${err.message}`);
    }
  }

  if (problems.length) {
    await alert(`TikTok nightly stats failed (${day})`, problems);
    return { statusCode: 500 };
  }
  return { statusCode: 200 };
};
