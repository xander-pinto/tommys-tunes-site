/* ============================================================
   Tommy's Tunes: inquiry emails (owner notice + customer confirmation)
   Netlify runs this automatically after every form submission it accepts;
   the filename "submission-created" is the trigger. Netlify only fires it
   for verified submissions, so spam-flagged ones and honeypot hits never
   arrive here; the bot-field check below is a second guard.

   For the inquiry form ("check-your-date") it sends two emails via Resend,
   independently, so one failing never stops the other:
     1. Owner notice: the appointment first, then name, phone (tap to call),
        email, event type, date, location, message, "Found us through".
     2. Customer confirmation (only to a valid email): appointment with a
        maps link, a short event summary, what happens next, the business
        phone. Wording follows what the site's form already promises.

   The appointment picker writes two fields: appointment_location ("Selden
   showroom" / "Melville office") and appointment_time, which holds date and
   time together, e.g. "Sat, Dec 5: 10am–11am | Mon, Dec 7: 6pm–7pm". If
   either is empty, both emails say "We'll call you within one business day
   to set your appointment time" instead of showing a blank.

   Environment variables (Netlify > Site configuration > Environment
   variables), never in code:
     RESEND_API_KEY  required. Resend key with sending access.
     OWNER_EMAIL     required. Owner notice goes here; the first address is
                     also the confirmation's Reply-To. Comma-separate for more.
     REVIEW_EMAIL    optional. Where held (flagged) inquiries go instead of
                     OWNER_EMAIL; see flagInquiry(). Unset: they go to the
                     owners, marked "check before forwarding".
     EMAIL_FROM      optional. Must be on the domain verified in Resend.
                     Default: "Tommy's Tunes <website@tommystunes.com>"

   Recipients come only from OWNER_EMAIL and the customer's own email field.
   Because the confirmation goes to whatever address was typed in, it repeats
   only short, cleaned values (first name, event type, date, location) and
   never the free-text message, so it can't be used to relay someone's spam.
   ============================================================ */

const FORM = 'check-your-date';
const DEFAULT_FROM = "Tommy's Tunes <website@tommystunes.com>";
const PHONE_DISPLAY = '631-732-5886';
const PHONE_TEL = '6317325886';
const SITE = 'https://tommystunes.com';
const LOGO = SITE + '/assets/images/TT_Transparent_logo_600.png';
const NO_TIME = "We'll call you within one business day to set your appointment time.";

// From contact.html. Keys match the appointment_location values in the form.
const LOCATIONS = {
  'Selden showroom': '691 Middle Country Road, Selden, NY 11784',
  'Melville office': '68 South Service Road, Melville, NY 11747',
};
const EVENT_TYPES = ['Wedding', 'Sweet 16', 'Bar / Bat Mitzvah', 'Quinceañera', 'Corporate event', 'Private party', 'Other'];

const BRAND = { navy: '#0b1530', blue: '#0B5EDE', cyan: '#31AAEF', ink: '#111827', soft: '#6b7280', line: '#e5e7eb', paper: '#FAFAF7' };

/* ---------- helpers ---------- */

const clean = (v) => String(v == null ? '' : v).trim();
const esc = (v) => clean(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const isEmail = (v) => /^[^\s@<>,;]+@[^\s@<>,;]+\.[a-z]{2,}$/i.test(clean(v));

// For anything echoed to an address we don't control: no links, short.
function safeShort(v, max) {
  return clean(v).replace(/https?:\/\/\S+|www\.\S+|\S+\.(com|net|org|io|ru|xyz|info|biz)\S*/gi, '')
    .replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, max);
}

function prettyDate(iso, short) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(clean(iso));
  if (!m) return '';
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  return d.toLocaleDateString('en-US', short
    ? { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' }
    : { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
}

// "Sat, Dec 5: 10am–11am, 11am–12pm | Mon, Dec 7: 6pm–7pm"
//   -> [{ date: 'Sat, Dec 5', times: '10am–11am, 11am–12pm' }, ...]
function parseSlots(raw) {
  return clean(raw).split('|').map(clean).filter(Boolean).map((part) => {
    const i = part.indexOf(':');
    return i > 0 ? { date: clean(part.slice(0, i)), times: clean(part.slice(i + 1)) } : { date: part, times: '' };
  });
}

function appointmentOf(d) {
  const where = clean(d.appointment_location);
  const slots = parseSlots(d.appointment_time);
  const complete = !!where && slots.length > 0 && slots.every((s) => s.date && s.times);
  const address = LOCATIONS[where] || '';
  const mapsUrl = address ? 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(address) : '';
  return { complete, where, slots, address, mapsUrl };
}

function eventFacts(d) {
  const type = EVENT_TYPES.includes(clean(d.event_type)) ? clean(d.event_type) : '';
  const iso = clean(d.event_date);
  return { type, iso, dateLong: prettyDate(iso, false), dateShort: prettyDate(iso, true) };
}

/* ---------- shared HTML pieces (inline styles: email clients ignore stylesheets) ---------- */

const shell = (inner, preheader) => `<!doctype html>
<html><head><meta name="viewport" content="width=device-width, initial-scale=1"><meta charset="utf-8"></head>
<body style="margin:0;padding:16px;background:#f1f3f7;font-family:-apple-system,Segoe UI,Helvetica,Arial,sans-serif;color:${BRAND.ink};">
  <div style="display:none;max-height:0;overflow:hidden;">${esc(preheader)}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;margin:0 auto;background:#ffffff;border-radius:12px;overflow:hidden;border:1px solid ${BRAND.line};">
${inner}
  </table>
</body></html>`;

const item = (label, valueHtml) => valueHtml ? `
        <tr><td style="padding:0 0 14px;">
          <div style="font-size:12px;color:${BRAND.soft};text-transform:uppercase;letter-spacing:.08em;">${label}</div>
          <div style="font-size:17px;margin-top:3px;line-height:1.45;">${valueHtml}</div>
        </td></tr>` : '';

function apptBlockHtml(appt, { forCustomer }) {
  if (!appt.complete) {
    return `
    <tr><td style="padding:18px 22px;background:#EEF3FD;border-bottom:1px solid ${BRAND.line};">
      <div style="font-size:12px;color:${BRAND.blue};font-weight:700;text-transform:uppercase;letter-spacing:.1em;">Appointment</div>
      <div style="font-size:16px;margin-top:6px;line-height:1.45;">${forCustomer ? esc(NO_TIME) : `No time picked. They were told: &ldquo;${esc(NO_TIME)}&rdquo;`}</div>
    </td></tr>`;
  }
  const where = appt.address && forCustomer
    ? `<strong>${esc(appt.where)}</strong><br><a href="${esc(appt.mapsUrl)}" style="color:${BRAND.blue};text-decoration:none;">${esc(appt.address)}</a>`
    : `<strong>${esc(appt.where)}</strong>${appt.address ? `<br><span style="color:${BRAND.soft};font-size:15px;">${esc(appt.address)}</span>` : ''}`;
  const when = appt.slots.map((s) => `${esc(s.date)} &middot; ${esc(s.times)}`).join('<br>');
  return `
    <tr><td style="padding:18px 22px;background:#EEF3FD;border-bottom:1px solid ${BRAND.line};">
      <div style="font-size:12px;color:${BRAND.blue};font-weight:700;text-transform:uppercase;letter-spacing:.1em;">${appt.slots.length > 1 ? 'Appointment (times picked)' : 'Appointment'}</div>
      <div style="font-size:17px;margin-top:6px;line-height:1.5;">${where}</div>
      <div style="font-size:17px;margin-top:8px;line-height:1.5;">${when}</div>
    </td></tr>`;
}

function apptText(appt, forCustomer) {
  if (!appt.complete) return forCustomer ? NO_TIME : `Appointment: none picked. They were told: "${NO_TIME}"`;
  return [
    `Appointment: ${appt.where}${appt.address ? ` (${appt.address})` : ''}`,
    ...appt.slots.map((s) => `  ${s.date} · ${s.times}`),
  ].join('\n');
}

/* ---------- email 1: owner ---------- */

// "6314135554" or "+1 631.413.5554" -> "(631) 413-5554". Anything that isn't a
// 10-digit US number is left exactly as typed.
function prettyPhone(p) {
  const digits = String(p || '').replace(/\D/g, '').replace(/^1(?=\d{10}$)/, '');
  return digits.length === 10 ? `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}` : p;
}

// flags: reasons from flagInquiry(). When present, the notice is going to
// REVIEW_EMAIL for a human check, so it says why at the top. If it's real it
// gets forwarded to the owners as is, and the box tells them why it was held.
function buildOwnerEmail(data, flags) {
  const d = data || {};
  const held = Array.isArray(flags) ? flags.filter(Boolean) : [];
  const appt = appointmentOf(d);
  const ev = eventFacts(d);
  const name = clean(d.name) || 'Someone';
  const phone = prettyPhone(clean(d.phone));
  const email = clean(d.email);
  const location = clean(d.event_location);
  const message = clean(d.notes);
  const found = clean(d.referral_source) === 'Other' && clean(d.referral_other)
    ? `Other (${clean(d.referral_other)})` : clean(d.referral_source);
  const type = clean(d.event_type) || 'Event';

  const subject = (held.length ? 'CHECK BEFORE FORWARDING: ' : '') + (ev.dateShort
    ? `New appointment: ${type} on ${ev.dateShort}`
    : `New appointment: ${type} (no date yet)`);

  const heldHtml = held.length ? `
    <tr><td style="padding:16px 22px;background:#FFF4E5;border-bottom:1px solid #F5C37A;">
      <div style="font-size:12px;color:#9A5B00;font-weight:700;text-transform:uppercase;letter-spacing:.1em;">Held for review: possible solicitation</div>
      <div style="font-size:15px;margin-top:6px;line-height:1.5;color:#5C3A00;">${held.map(esc).join('<br>')}</div>
      <div style="font-size:14px;margin-top:8px;color:#5C3A00;">If this is a real inquiry, forward it to the team. If not, delete it. It's saved in the leads database either way.</div>
    </td></tr>` : '';

  const html = shell(`
    <tr><td style="padding:18px 22px 14px;background:${BRAND.navy};">
      <div style="font-size:12px;color:${BRAND.cyan};font-weight:700;text-transform:uppercase;letter-spacing:.12em;">New appointment</div>
      <div style="font-size:23px;font-weight:700;color:#ffffff;margin-top:4px;">${esc(name)}</div>
    </td></tr>
${heldHtml}
${apptBlockHtml(appt, { forCustomer: false })}
    <tr><td style="padding:18px 22px 4px;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
${item('Phone', phone ? `<a href="tel:${esc(phone.replace(/[^\d+]/g, ''))}" style="color:${BRAND.blue};font-weight:700;text-decoration:none;">${esc(phone)}</a>` : '')}
${item('Email', email ? `<a href="mailto:${esc(email)}" style="color:${BRAND.blue};text-decoration:none;">${esc(email)}</a>` : '')}
${item('Event type', esc(type))}
${item('Event date', esc(ev.dateLong || 'No date yet'))}
${item('Event location', esc(location))}
${item('Message', message ? `<span style="white-space:pre-wrap;">${esc(message)}</span>` : '')}
      </table>
    </td></tr>
    <tr><td style="padding:12px 22px 20px;border-top:1px solid ${BRAND.line};font-size:15px;color:#374151;">
      Found us through: <strong>${esc(found || 'Not given')}</strong>
    </td></tr>`, `${name} · ${type}`);

  const text = [
    ...(held.length ? ['HELD FOR REVIEW: possible solicitation', ...held.map((r) => `  - ${r}`),
      'If this is a real inquiry, forward it to the team. If not, delete it.', ''] : []),
    `NEW APPOINTMENT: ${name}`, '',
    apptText(appt, false), '',
    `Phone: ${phone}`, `Email: ${email}`,
    `Event type: ${type}`, `Event date: ${ev.dateLong || 'No date yet'}`, `Event location: ${location}`, '',
    'Message:', message || '(none)', '',
    `Found us through: ${found || 'Not given'}`,
  ].join('\n');

  return { subject, html, text };
}

/* ---------- email 2: customer confirmation ---------- */

function buildCustomerEmail(data) {
  const d = data || {};
  const appt = appointmentOf(d);
  const ev = eventFacts(d);
  const first = safeShort(clean(d.name).split(/\s+/)[0], 40);
  const location = safeShort(d.event_location, 120);

  // "Booked" only when there's a time to be booked for.
  const subject = appt.complete
    ? "Your appointment with Tommy's Tunes is booked"
    : "We got your request: Tommy's Tunes";

  // Wording follows the site's form and thank-you message.
  const next = appt.complete
    ? `Someone from our team will get back to you within one business day to confirm. If that time doesn't work on our end, we'll call you to reschedule.`
    : NO_TIME;

  const summary = [
    item('Event', esc(ev.type)),
    item('Date', esc(ev.dateLong)),
    item('Location', esc(location)),
  ].join('');

  const html = shell(`
    <tr><td style="padding:20px 22px;background:${BRAND.navy};text-align:center;">
      <img src="${LOGO}" width="180" alt="Tommy's Tunes" style="display:inline-block;width:180px;max-width:70%;height:auto;border:0;">
    </td></tr>
    <tr><td style="padding:22px 22px 14px;">
      <div style="font-family:Georgia,'Times New Roman',serif;font-size:26px;line-height:1.2;">Thanks${first ? `, ${esc(first)}` : ''}.</div>
      <div style="font-size:16px;line-height:1.5;margin-top:8px;color:#374151;">${appt.complete ? "You're booked. Here are the details." : "We got your request."}</div>
    </td></tr>
${apptBlockHtml(appt, { forCustomer: true })}
${summary.trim() ? `
    <tr><td style="padding:18px 22px 4px;">
      <div style="font-size:12px;color:${BRAND.blue};font-weight:700;text-transform:uppercase;letter-spacing:.1em;margin-bottom:10px;">Your event</div>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0">${summary}
      </table>
    </td></tr>` : ''}
    <tr><td style="padding:6px 22px 4px;font-size:16px;line-height:1.55;color:#374151;">
      ${appt.complete ? `<p style="margin:0 0 18px;">${esc(next)}</p>` : '' /* the appointment box already says it */}
    </td></tr>
    <tr><td style="padding:0 22px 24px;" align="center">
      <a href="tel:${PHONE_TEL}" style="display:inline-block;background:${BRAND.blue};color:#ffffff;text-decoration:none;font-weight:700;font-size:16px;padding:13px 26px;border-radius:999px;">Call us at ${PHONE_DISPLAY}</a>
    </td></tr>
    <tr><td style="padding:14px 22px 18px;border-top:1px solid ${BRAND.line};font-size:13px;color:${BRAND.soft};text-align:center;line-height:1.5;">
      Tommy's Tunes &middot; Long Island since 1985<br>
      <a href="${SITE}" style="color:${BRAND.soft};">tommystunes.com</a> &middot; Questions? Just reply to this email.
    </td></tr>`, appt.complete ? `Your appointment at our ${appt.where}` : 'We got your request');

  const text = [
    `Thanks${first ? `, ${first}` : ''}.`, '',
    appt.complete ? "You're booked. Here are the details." : 'We got your request.', '',
    apptText(appt, true),
    ...(appt.complete && appt.mapsUrl ? [`Map: ${appt.mapsUrl}`] : []), '',
    ...((ev.type || ev.dateLong || location) ? ['Your event:', ...(ev.type ? [`  ${ev.type}`] : []), ...(ev.dateLong ? [`  ${ev.dateLong}`] : []), ...(location ? [`  ${location}`] : []), ''] : []),
    ...(appt.complete ? [next, ''] : []),
    `Call us at ${PHONE_DISPLAY}, or just reply to this email.`,
    "Tommy's Tunes · Long Island since 1985 · tommystunes.com",
  ].join('\n');

  return { subject, html, text };
}

/* ---------- flagging: hold suspicious inquiries for a human look ----------
   Bots are already stopped by the honeypot and Netlify's spam check. What gets
   through is people typing sales pitches into the form by hand (CRM cleanup,
   SEO, lead lists). Those are never deleted here: a flagged inquiry is still
   saved to Supabase and still gets its confirmation, but the owner notice goes
   to REVIEW_EMAIL instead of OWNER_EMAIL, so a person decides and forwards the
   real ones. Rules are deliberately narrow: an out-of-area wedding or one two
   years out is a real lead and must never trip them. */

// Words a couple or a party parent doesn't write, but a cold pitch does.
const PITCH = /\b(seo|backlinks?|lead lists?|b2b|crm|list enrichment|web ?design(er)?|website (re)?design|redesign (and refresh )?your|app development|digital marketing|marketing (agency|services)|social media (management|marketing)|google rankings?|first page of google|chatgpt|ai assistants|cold email|appointment setting|virtual assistants?|bookkeeping|outsourc\w*|guest post|positive reviews|our agency|my agency|we help (agencies|businesses|companies)|business owner|dear (sir|owner)|(through|used|via) your contact form)\b/i;

function todayInNewYork(now) {
  return (now || new Date()).toLocaleDateString('en-CA', { timeZone: 'America/New_York' });
}

// Returns { flagged, reasons }. One strong signal flags it; weak signals only
// count in pairs, because real couples do both on their own: a typo'd year
// makes a past date, and a mistyped phone isn't a US number. Tested Dec 11
// 2026 against all 341 past inquiries: it flags the hand-typed pitches and
// the team's own tests, and no real lead.
function flagInquiry(data, now) {
  const d = data || {};
  const strong = [];
  const weak = [];
  const today = todayInNewYork(now);

  const date = clean(d.event_date);
  if (date === today) strong.push(`Event date is today (${date})`);
  else if (/^\d{4}-\d{2}-\d{2}$/.test(date) && date < today) weak.push(`Event date is in the past (${date})`);

  const phone = clean(d.phone);
  if (phone) {
    const digits = phone.replace(/\D/g, '').replace(/^1(?=\d{10}$)/, '');
    // A US/Canada number is 10 digits and its area code never starts with 0 or 1.
    if (digits.length !== 10 || /^[01]/.test(digits)) weak.push(`Phone isn't a US number (${phone})`);
  }

  const pitch = PITCH.exec([d.notes, d.referral_other, d.event_location].map(clean).join(' '));
  if (pitch) strong.push(`Message reads like a sales pitch ("${pitch[0]}")`);

  const where = clean(d.event_location).toLowerCase();
  const nameParts = clean(d.name).toLowerCase().split(/\s+/).filter((p) => p.length > 1);
  if (where && nameParts.includes(where)) strong.push(`Event location is just their name ("${clean(d.event_location)}")`);

  return { flagged: strong.length > 0 || weak.length > 1, reasons: strong.concat(weak) };
}

exports.buildOwnerEmail = buildOwnerEmail;
exports.buildCustomerEmail = buildCustomerEmail;
exports.flagInquiry = flagInquiry;

/* ---------- save the lead to Supabase ----------
   Copies every inquiry into the Supabase "leads" table, so leads live in a
   database we own instead of only in inboxes and Netlify's form list.

   Needs two environment variables in Netlify, never in code:
     SUPABASE_URL               e.g. https://abcdxyz.supabase.co
     SUPABASE_SERVICE_ROLE_KEY  Supabase > Project Settings > API keys > service_role
   If either is missing it logs a warning and skips, so the emails still go out.

   It never throws. A Supabase outage gets logged and the emails carry on. */

// Netlify adds the visitor's IP address to every submission. Nothing we build
// uses it, so our copy leaves it out (Netlify's own form dashboard still has it).
function withoutIp(data) {
  const { ip, ...rest } = data || {};
  return rest;
}

async function saveLeadToSupabase(data, netlifyId, flags) {
  // Accepts the plain project URL, or the API URL Supabase also shows
  // (".../rest/v1/"), so either one pasted into Netlify works.
  const url = clean(process.env.SUPABASE_URL).replace(/\/+$/, '').replace(/\/rest\/v1$/, '');
  const key = clean(process.env.SUPABASE_SERVICE_ROLE_KEY);
  if (!url || !key) {
    console.warn('[supabase] SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY not set; lead not saved');
    return false;
  }

  // These field names are the exact name="..." attributes on the check-your-date
  // form (components/modal-check-your-date.html, index.html, contact.html).
  const val = (k) => clean(data[k]) || null;
  const heard = clean(data.referral_source) === 'Other' && clean(data.referral_other)
    ? `Other (${clean(data.referral_other)})` : val('referral_source');
  const date = clean(data.event_date);

  const row = {
    client: 'tommys-tunes',
    name: val('name'),
    email: val('email'),
    phone: val('phone'),
    event_type: val('event_type'),
    event_date: /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : null,   // anything odd stays in raw only, so the insert can't fail on it
    venue: val('event_location'),
    heard_about: heard,
    seen_on_social: val('seen_on_social'),
    netlify_id: clean(netlifyId) || null,   // Netlify's own ID for this submission; the table allows each only once, so the backfill can never double it
    // The whole submission: notes, appointment, first_source, gclid and the
    // rest. A held inquiry also carries _flags, the reasons it was held.
    raw: { ...withoutIp(data), ...(flags && flags.length ? { _flags: flags } : {}) },
  };

  try {
    const res = await fetch(`${url}/rest/v1/leads`, {
      method: 'POST',
      headers: {
        apikey: key,
        // New Supabase secret keys (sb_secret_...) go only in "apikey". The
        // legacy service_role key is a JWT (starts "eyJ") and also needs the
        // Authorization header. This works with either one.
        ...(key.startsWith('eyJ') ? { Authorization: `Bearer ${key}` } : {}),
        'Content-Type': 'application/json',
        Prefer: 'return=minimal',
      },
      body: JSON.stringify(row),
    });
    if (!res.ok) { console.error(`[supabase] insert failed: ${res.status}`, await res.text()); return false; }
    console.log('[supabase] lead saved');
    return true;
  } catch (err) {
    console.error('[supabase] insert failed:', err.message);
    return false;
  }
}

/* ---------- send ---------- */

async function send(key, message, label) {
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(message),
    });
    if (!res.ok) { console.error(`[emails] ${label} failed: Resend ${res.status}`, await res.text()); return false; }
    console.log(`[emails] ${label} sent: ${message.subject}`);
    return true;
  } catch (err) {
    console.error(`[emails] ${label} failed:`, err.message);
    return false;
  }
}

exports.handler = async (event) => {
  let payload;
  try {
    payload = JSON.parse(event.body || '{}').payload || {};
  } catch (err) {
    console.error('[emails] unreadable event body:', err.message);
    return { statusCode: 200, body: 'ignored' };
  }

  if (payload.form_name !== FORM) return { statusCode: 200, body: 'not the inquiry form' };
  const data = payload.data || {};
  if (clean(data['bot-field'])) return { statusCode: 200, body: 'honeypot' };

  // Start the Supabase save now and let it run alongside the emails. It is
  // awaited at every exit below, and it never throws, so it can't hold up or
  // break an email.
  // Hand-typed sales pitches get past the bot checks. Flagged ones are still
  // saved and confirmed, but the owner notice goes to REVIEW_EMAIL instead.
  const flag = flagInquiry(data);
  if (flag.flagged) console.log(`[flags] held for review: ${flag.reasons.join('; ')}`);
  const saved = saveLeadToSupabase(data, payload.id, flag.flagged ? flag.reasons : []);

  const key = process.env.RESEND_API_KEY;
  const owner = clean(process.env.OWNER_EMAIL).split(',').map(clean).filter(isEmail);
  if (!key || !owner.length) {
    console.warn('[emails] RESEND_API_KEY or OWNER_EMAIL not set; nothing sent');
    await saved;
    return { statusCode: 200, body: 'not configured' };
  }
  const from = process.env.EMAIL_FROM || DEFAULT_FROM;
  const customer = isEmail(data.email) ? clean(data.email) : '';

  // REVIEW_EMAIL unset means held inquiries go to the owners, marked, rather
  // than nowhere: a lead is never dropped because a setting is missing.
  const review = clean(process.env.REVIEW_EMAIL).split(',').map(clean).filter(isEmail);
  const noticeTo = flag.flagged && review.length ? review : owner;
  const ownerMsg = buildOwnerEmail(data, flag.flagged ? flag.reasons : []);
  const jobs = [send(key, { from, to: noticeTo, subject: ownerMsg.subject, html: ownerMsg.html, text: ownerMsg.text, ...(customer ? { reply_to: customer } : {}) }, flag.flagged ? 'held notice' : 'owner notice')];

  if (customer) {
    const c = buildCustomerEmail(data);
    jobs.push(send(key, { from, to: [customer], subject: c.subject, html: c.html, text: c.text, reply_to: owner[0] }, 'customer confirmation'));
  } else {
    console.warn('[emails] no valid customer email; confirmation skipped');
  }

  // allSettled-style: each send catches its own errors, so one failing never stops the other.
  const results = await Promise.all(jobs);
  await saved;
  // Always 200: an email problem must never look like a failed submission.
  return { statusCode: 200, body: results.every(Boolean) ? 'ok' : 'partial' };
};
