/* ============================================================
   Google nightly stats: Search Console + GA4 -> Supabase
   (scheduled; see [functions."google-nightly"] in netlify.toml)

   Logs in with the owner's saved Google pass (refresh token in Supabase
   oauth_tokens, provider 'google', saved by google-callback.js), then:
     1. Search Console daily totals     -> search_daily
     2. Search Console phrase x page    -> search_queries
     3. GA4 sessions/users by channel   -> web_daily
   Each night it re-pulls the last 7 days, because Google keeps
   finalising recent days; same-day rows are updated, never duplicated.
   The one-time history backfill uses the same code:
   ~/Desktop/pinto-pipeline/backfill_google.js

   (A service account was tried first, Dec 8-9 2026; Search Console and
   GA4 both refused to add it.)

   If anything fails it emails ALERT_EMAIL (Xander only) via Resend.

   Environment variables (Netlify, never in code):
     GOOGLE_CLIENT_ID          OAuth client ID (plain)
     GOOGLE_CLIENT_SECRET      OAuth client secret (secret, Production)
     SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, RESEND_API_KEY,
     ALERT_EMAIL, EMAIL_FROM   same as the other jobs
   ============================================================ */

const CLIENT = 'tommys-tunes';
const GSC_SITE = 'https://tommystunes.com/';
const GA4_PROPERTY = '551372735';
const NIGHTLY_DAYS = 7;
const DEFAULT_FROM = "Tommy's Tunes <website@tommystunes.com>";
const RECONNECT = 'https://tommystunes.com/.netlify/functions/google-callback';

const clean = (v) => (v == null ? '' : String(v).trim());
const isoDay = (d) => d.toISOString().slice(0, 10);
const daysAgo = (n) => isoDay(new Date(Date.now() - n * 86400000));

/* ---------- Google login (owner's refresh token) ---------- */

function sbAuth() {
  const url = clean(process.env.SUPABASE_URL).replace(/\/+$/, '').replace(/\/rest\/v1$/, '');
  const key = clean(process.env.SUPABASE_SERVICE_ROLE_KEY);
  if (!url || !key) throw new Error('SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY not set');
  const headers = { apikey: key, 'Content-Type': 'application/json' };
  if (key.startsWith('eyJ')) headers.Authorization = `Bearer ${key}`;
  return { url, headers };
}

async function googleToken() {
  const clientId = clean(process.env.GOOGLE_CLIENT_ID);
  const clientSecret = clean(process.env.GOOGLE_CLIENT_SECRET);
  if (!clientId || !clientSecret) throw new Error('GOOGLE_CLIENT_ID or GOOGLE_CLIENT_SECRET not set');

  const { url, headers } = sbAuth();
  const read = await fetch(`${url}/rest/v1/oauth_tokens?provider=eq.google&client=eq.${CLIENT}&select=account_id,refresh_token&limit=1`, { headers });
  if (!read.ok) throw new Error(`could not read oauth_tokens (${read.status})`);
  const [row] = await read.json();
  if (!row) throw new Error(`No Google account connected. Connect at ${RECONNECT}`);

  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      grant_type: 'refresh_token',
      refresh_token: row.refresh_token,
    }).toString(),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.access_token) {
    const hint = json.error === 'invalid_grant' ? ` The saved pass was revoked or expired; reconnect at ${RECONNECT}` : '';
    throw new Error(`google login failed (${res.status}): ${clean(json.error)} ${clean(json.error_description)}${hint}`.trim());
  }

  // Keep the row current (Google rarely issues a new refresh token, but save it if it does).
  const patch = { access_token: json.access_token, access_expires_at: new Date(Date.now() + Number(json.expires_in || 0) * 1000).toISOString(), updated_at: new Date().toISOString() };
  if (json.refresh_token) patch.refresh_token = json.refresh_token;
  await fetch(`${url}/rest/v1/oauth_tokens?provider=eq.google&account_id=eq.${encodeURIComponent(row.account_id)}`, {
    method: 'PATCH', headers: { ...headers, Prefer: 'return=minimal' }, body: JSON.stringify(patch),
  }).catch(() => {});

  return json.access_token;
}

async function google(url, token, body) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = (json.error && (json.error.message || json.error.status)) || '';
    throw new Error(`google ${new URL(url).hostname} ${res.status}: ${clean(msg).slice(0, 300)}`);
  }
  return json;
}

/* ---------- Supabase ---------- */

async function upsert(table, conflict, rows, batch = 1000) {
  if (!rows.length) return;
  const { url, headers: base } = sbAuth();
  const headers = { ...base, Prefer: 'resolution=merge-duplicates,return=minimal' };
  for (let i = 0; i < rows.length; i += batch) {
    const res = await fetch(`${url}/rest/v1/${table}?on_conflict=${conflict}`, {
      method: 'POST', headers, body: JSON.stringify(rows.slice(i, i + batch)),
    });
    if (!res.ok) throw new Error(`supabase ${table} ${res.status}: ${(await res.text()).slice(0, 300)}`);
  }
}

/* ---------- Search Console ---------- */

async function searchConsole(token, start, end) {
  const url = `https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(GSC_SITE)}/searchAnalytics/query`;
  const r = (x) => ({ clicks: x.clicks ?? 0, impressions: x.impressions ?? 0, ctr: x.ctr ?? null, position: x.position ?? null });

  const totals = await google(url, token, { startDate: start, endDate: end, dimensions: ['date'], rowLimit: 25000 });
  const daily = (totals.rows || []).map((x) => ({ client: CLIENT, site: GSC_SITE, date: x.keys[0], ...r(x) }));
  await upsert('search_daily', 'client,site,date', daily);

  let queries = 0;
  for (let startRow = 0; ; startRow += 25000) {
    const page = await google(url, token, {
      startDate: start, endDate: end, dimensions: ['date', 'query', 'page'], rowLimit: 25000, startRow,
    });
    const rows = (page.rows || []).map((x) => ({
      client: CLIENT, site: GSC_SITE, date: x.keys[0], query: x.keys[1], page: x.keys[2], ...r(x),
    }));
    await upsert('search_queries', 'client,site,date,query,page', rows);
    queries += rows.length;
    if (rows.length < 25000) break;
  }
  return { days: daily.length, queries };
}

/* ---------- GA4 ---------- */

async function ga4(token, start, end) {
  const rows = [];
  for (let offset = 0; ; offset += 10000) {
    const rep = await google(`https://analyticsdata.googleapis.com/v1beta/properties/${GA4_PROPERTY}:runReport`, token, {
      dateRanges: [{ startDate: start, endDate: end }],
      dimensions: [{ name: 'date' }, { name: 'sessionDefaultChannelGroup' }],
      metrics: ['sessions', 'totalUsers', 'newUsers', 'engagedSessions', 'keyEvents'].map((name) => ({ name })),
      limit: 10000,
      offset,
    });
    const batch = (rep.rows || []).map((x) => {
      const d = x.dimensionValues[0].value; // YYYYMMDD
      const m = x.metricValues.map((v) => Number(v.value));
      return {
        client: CLIENT, property: GA4_PROPERTY,
        date: `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6, 8)}`,
        channel: x.dimensionValues[1].value || '(not set)',
        sessions: m[0], users: m[1], new_users: m[2], engaged_sessions: m[3], key_events: m[4],
      };
    });
    rows.push(...batch);
    if (batch.length < 10000) break;
  }
  await upsert('web_daily', 'client,property,date,channel', rows);
  return { rows: rows.length };
}

/* ---------- alert ---------- */

async function alert(subject, lines) {
  const key = clean(process.env.RESEND_API_KEY);
  const to = clean(process.env.ALERT_EMAIL);
  if (!key || !to) { console.warn('[google-nightly] no RESEND_API_KEY/ALERT_EMAIL; alert not sent'); return; }
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: clean(process.env.EMAIL_FROM) || DEFAULT_FROM,
        to: to.split(',').map((s) => s.trim()).filter(Boolean),
        subject,
        text: lines.join('\n') + '\n\nCheck: netlify logs --function google-nightly',
      }),
    });
    if (!res.ok) console.error('[google-nightly] alert failed: Resend', res.status, await res.text());
  } catch (err) {
    console.error('[google-nightly] alert failed:', err.message);
  }
}

/* ---------- run ---------- */

async function run(start, end) {
  const token = await googleToken();
  const problems = [];
  const out = {};
  // Separate tries: a Search Console failure shouldn't cost the GA4 data.
  try { out.search = await searchConsole(token, start, end); } catch (e) { problems.push(`Search Console: ${e.message}`); }
  try { out.ga4 = await ga4(token, start, end); } catch (e) { problems.push(`GA4: ${e.message}`); }
  return { out, problems };
}

exports.handler = async () => {
  const start = daysAgo(NIGHTLY_DAYS);
  const end = daysAgo(1);
  let result;
  try {
    result = await run(start, end);
  } catch (err) {
    result = { out: {}, problems: [err.message] };
  }
  const { out, problems } = result;
  console.log(`[google-nightly] ${start}..${end}: search ${JSON.stringify(out.search || null)}, ga4 ${JSON.stringify(out.ga4 || null)}`);
  if (problems.length) {
    problems.forEach((p) => console.error('[google-nightly]', p));
    await alert(`Google nightly stats failed (${end})`, problems);
    return { statusCode: 500 };
  }
  return { statusCode: 200 };
};

// For the one-time backfill script.
exports.run = run;
