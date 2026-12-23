/* ============================================================
   Tommy's Tunes: lead source attribution (named attribution.js, not tracking.js, because ad blockers block files called tracking.js)
   Loaded on every page with `defer`, immediately before main.js, so it
   always runs before the form and popup code.

   1. Attribution. First visit: save first touch (UTMs, click IDs, landing
      page, referrer, time) to localStorage "tt_attrib". Later visits that
      arrive with new UTM or click-ID parameters update a separate last
      touch; first touch is never overwritten. Mirrored in a first-party
      cookie (90 days, SameSite=Lax) in case localStorage is unavailable.
   2. Hidden fields. Fills first_source, first_medium, first_campaign,
      last_source, gclid, landing_page and first_referrer on the inquiry form
      ("check-your-date") when the popup opens and again just before submit,
      which also covers the inline copies on the homepage and contact page.
   3. GA4. Loads gtag.js with Google Signals and ad personalization off.
      Not loaded at all when the browser sends Global Privacy Control.
      RULE (Dec 23 2026): never add an ad pixel (Meta, TikTok, Google Ads
      conversion tag) or session recording without a consent banner that
      blocks it until the visitor clicks Accept.
      Sends generate_lead once, only after Netlify accepts a submission
      (main.js dispatches "tt:lead-sent" after a response.ok), and
      contact_click on any tel: or sms: link. Never sends name, email,
      phone or message text.

   >>> Replace the measurement ID on the GA_ID line below. While it is the
   >>> placeholder, gtag.js is not loaded and events are only logged to the
   >>> browser console (and window.__ttEvents) so they can be tested.
   ============================================================ */
(function () {
  'use strict';

  var GA_ID = 'G-0THCJ3ZKZ7';
  var GA_ON = /^G-[A-Z0-9]{6,}$/.test(GA_ID) && GA_ID !== 'G-XXXXXXX'
    && /(^|\.)tommystunes\.com$/.test(location.hostname) // never from localhost or previews, so testing can't pollute GA4
    && navigator.globalPrivacyControl !== true; // visitor's browser asks not to be tracked (GPC): skip GA4 entirely

  var KEY = 'tt_attrib';
  var COOKIE_DAYS = 90;
  var PARAMS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term',
    'gclid', 'gbraid', 'wbraid', 'fbclid', 'ttclid'];
  var FORM = 'check-your-date';

  /* ---------- storage (localStorage, cookie fallback) ---------- */

  function readCookie() {
    var m = document.cookie.match(new RegExp('(?:^|; )' + KEY + '=([^;]*)'));
    try { return m ? JSON.parse(decodeURIComponent(m[1])) : null; } catch (e) { return null; }
  }

  function read() {
    try {
      var raw = window.localStorage.getItem(KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) { /* private mode, blocked storage: fall through */ }
    return readCookie();
  }

  function write(rec) {
    var json = JSON.stringify(rec);
    try { window.localStorage.setItem(KEY, json); } catch (e) { /* cookie still has it */ }
    document.cookie = KEY + '=' + encodeURIComponent(json) +
      '; max-age=' + (COOKIE_DAYS * 86400) + '; path=/; SameSite=Lax' +
      (location.protocol === 'https:' ? '; Secure' : '');
  }

  /* ---------- capture ---------- */

  function currentTouch() {
    var q = new URLSearchParams(location.search);
    var t = { has_params: false };
    PARAMS.forEach(function (p) {
      var v = (q.get(p) || '').trim().slice(0, 200);
      t[p] = v;
      if (v) t.has_params = true;
    });
    t.landing_page = location.pathname;
    var ref = document.referrer;
    try { if (ref && new URL(ref).host === location.host) ref = '(internal)'; } catch (e) { /* keep raw */ }
    t.referrer = ref || '(direct)';
    t.ts = new Date().toISOString();
    return t;
  }

  function paramKey(t) {
    return PARAMS.map(function (p) { return t ? (t[p] || '') : ''; }).join('|');
  }

  function capture() {
    var rec = read();
    var now = currentTouch();
    if (!rec || !rec.first) {
      write({ first: now, last: null });          // first visit: first touch only
      return;
    }
    // "New" means different from the latest touch we have, so reloading the
    // same campaign link doesn't count as a fresh visit.
    var latest = rec.last || rec.first;
    if (now.has_params && paramKey(now) !== paramKey(latest)) {
      rec.last = now;                              // later visit with new campaign data
    }
    write(rec);                                    // also refreshes the cookie's 90 days
  }

  /* ---------- hidden form fields ---------- */

  function host(ref) {
    try { return new URL(ref).hostname.replace(/^www\./, ''); } catch (e) { return ''; }
  }

  // utm_source if there is one, otherwise the click ID's network, otherwise
  // the referring site, otherwise "(direct)".
  function sourceOf(t) {
    if (!t) return '';
    if (t.utm_source) return t.utm_source;
    if (t.gclid || t.gbraid || t.wbraid) return 'google';
    if (t.fbclid) return 'facebook';
    if (t.ttclid) return 'tiktok';
    if (t.referrer && t.referrer.charAt(0) !== '(') return host(t.referrer) || t.referrer;
    return t.referrer || '(direct)';
  }

  function mediumOf(t) {
    if (!t) return '';
    if (t.utm_medium) return t.utm_medium;
    if (t.gclid || t.gbraid || t.wbraid || t.fbclid || t.ttclid) return 'paid';
    if (t.referrer && t.referrer.charAt(0) !== '(') return 'referral';
    return '(none)';
  }

  function fill(form) {
    if (!form || !form.querySelector) return;
    var rec = read() || {};
    var f = rec.first, l = rec.last;
    var values = {
      first_source: sourceOf(f),
      first_medium: mediumOf(f),
      first_campaign: f ? f.utm_campaign : '',
      last_source: sourceOf(l),
      gclid: (l && l.gclid) || (f && f.gclid) || '',
      landing_page: f ? f.landing_page : '',
      first_referrer: f ? f.referrer : '',   // not "referrer": Netlify adds its own field by that name and overwrites ours
    };
    Object.keys(values).forEach(function (name) {
      var input = form.querySelector('input[type="hidden"][name="' + name + '"]');
      if (input) input.value = values[name] || '';
    });
  }

  function fillAll() {
    document.querySelectorAll('form[name="' + FORM + '"]').forEach(fill);
  }

  /* ---------- GA4 ---------- */

  window.dataLayer = window.dataLayer || [];
  window.__ttEvents = window.__ttEvents || [];

  function track(name, params) {
    window.__ttEvents.push({ name: name, params: params });
    if (GA_ON && typeof window.gtag === 'function') window.gtag('event', name, params);
    else if (window.console) console.info('[tracking] GA off (placeholder ID), would send:', name, params);
  }

  if (GA_ON) {
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', GA_ID, {
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
    });
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(GA_ID);
    document.head.appendChild(s);
  }

  function methodOf(form) {
    if (form.closest('.modal')) return 'popup';
    if (/^\/(index\.html)?$/.test(location.pathname)) return 'homepage_form';
    if (/^\/contact(\.html)?\/?$/.test(location.pathname)) return 'contact_page';
    return 'inline_form';
  }

  /* ---------- wiring ---------- */

  capture();

  // Popup opens: fill as it opens. Capture phase, so it runs before main.js.
  document.addEventListener('click', function (e) {
    if (e.target.closest && e.target.closest('[data-open-modal="true"]')) {
      // The popup markup may still be loading; fill now and once more after it renders.
      fillAll();
      setTimeout(fillAll, 0);
    }
    var a = e.target.closest && e.target.closest('a[href^="tel:"], a[href^="sms:"]');
    if (a) track('contact_click', { method: a.getAttribute('href').indexOf('sms:') === 0 ? 'sms' : 'phone' });
  }, true);

  // Just before any submit, so main.js's FormData has the latest values.
  document.addEventListener('submit', function (e) {
    if (e.target && e.target.getAttribute && e.target.getAttribute('name') === FORM) fill(e.target);
  }, true);

  document.addEventListener('DOMContentLoaded', fillAll);

  // Sent by main.js only after Netlify answered OK, once per submission.
  document.addEventListener('tt:lead-sent', function (e) {
    var form = e.detail && e.detail.form;
    var data = e.detail && e.detail.data;
    if (!form || !data) return;
    track('generate_lead', {
      method: methodOf(form),
      lead_source: String(data.get('referral_source') || ''),
      event_type: String(data.get('event_type') || ''),
      seen_on_social: String(data.get('seen_on_social') || ''),
    });
  });
})();
