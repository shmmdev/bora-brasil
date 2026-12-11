/* Bora Brasil — all site behaviour. No dependencies. */
(() => {
  'use strict';

  // Flip to true *only* when a tracking script exists that needs consent.
  // With this false there are no cookies, so no banner and no consent record.
  const TRACKING_ENABLED = false;
  const CONSENT_KEY = 'bb_consent';
  const CONSENT_VERSION = 1;
  const DAY_ORDER = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const isSet = (v) => v !== null && v !== undefined && v !== '' && !/^\[.*\]$/.test(String(v));

  const path = (obj, p) => p.split('.').reduce((o, k) => (o ? o[k] : undefined), obj);

  const cfg = {};
  let hours = { confirmed: false, schedule: {} };
  let menu = { categories: [], items: [] };
  let images = { items: {} };

  /* ---------- config hydration ---------- */

  function hydrateConfig() {
    $$('[data-cfg]').forEach((el) => {
      const value = path(cfg, el.dataset.cfg);
      el.textContent = isSet(value) ? String(value) : '—';
    });

    $$('[data-delivery]').forEach((a) => {
      const url = cfg.links && cfg.links[a.dataset.delivery];
      if (isSet(url)) {
        a.href = url;
        a.removeAttribute('aria-disabled');
      } else {
        a.href = '#order';
        a.removeAttribute('target');
        a.setAttribute('aria-disabled', 'true');
        a.title = 'Link coming soon';
      }
    });

    $$('[data-phone]').forEach((a) => {
      if (isSet(cfg.phoneE164)) a.href = 'tel:' + cfg.phoneE164.replace(/[^\d+]/g, '');
      else a.setAttribute('aria-disabled', 'true');
    });

    $$('[data-whatsapp]').forEach((a) => {
      if (isSet(cfg.whatsappNumber)) {
        const n = String(cfg.whatsappNumber).replace(/\D/g, '');
        const text = cfg.whatsappMessage ? '?text=' + encodeURIComponent(cfg.whatsappMessage) : '';
        a.href = `https://wa.me/${n}${text}`;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
      } else {
        a.setAttribute('aria-disabled', 'true');
      }
    });

    if (isSet(cfg.email)) {
      $$('[data-email]').forEach((a) => {
        a.href = 'mailto:' + cfg.email;
        a.textContent = cfg.email;
      });
    }

    if (isSet(cfg.links && cfg.links.googleMaps)) {
      $$('[data-maps]').forEach((a) => (a.href = cfg.links.googleMaps));
    }
    if (isSet(cfg.links && cfg.links.instagram)) {
      $$('[data-instagram]').forEach((a) => (a.href = cfg.links.instagram));
    }
    if (isSet(cfg.hygieneRating && cfg.hygieneRating.fsaUrl)) {
      $$('[data-hygiene]').forEach((a) => (a.href = cfg.hygieneRating.fsaUrl));
    }

    // Hide anything whose data is still a placeholder.
    const available = {
      phone: isSet(cfg.phoneE164),
      whatsapp: isSet(cfg.whatsappNumber),
      email: isSet(cfg.email),
      maps: isSet(cfg.links && cfg.links.googleMaps),
      instagram: isSet(cfg.links && cfg.links.instagram),
      hygiene: isSet(cfg.hygieneRating && cfg.hygieneRating.fsaUrl),
    };
    $$('[data-requires]').forEach((el) => {
      const req = el.dataset.requires;
      let ok;
      if (req.startsWith('delivery:')) ok = isSet(cfg.links && cfg.links[req.split(':')[1]]);
      else if (req === 'any-contact') ok = !available.phone && !available.whatsapp;
      else ok = Boolean(available[req]);
      if (!ok) el.hidden = true;
    });

    // Sticky bar only earns its pixels when there is a number to tap.
    const bar = $('#stickybar');
    if (bar && (available.phone || available.whatsapp)) {
      bar.hidden = false;
      document.body.classList.add('has-stickybar');
    }

    const year = $('#year');
    if (year) year.textContent = new Date().getFullYear();

    enrichSchema();
  }

  function enrichSchema() {
    const el = $('script[type="application/ld+json"]');
    if (!el) return;
    try {
      const data = JSON.parse(el.textContent);
      if (isSet(cfg.phoneE164)) data.telephone = cfg.phoneE164;
      if (isSet(cfg.email)) data.email = cfg.email;
      const spec = openingHoursSpecification();
      if (spec.length) data.openingHoursSpecification = spec;
      if (isSet(cfg.links && cfg.links.googleMaps)) data.hasMap = cfg.links.googleMaps;
      el.textContent = JSON.stringify(data);
    } catch { /* leave the static schema alone */ }
  }

  /* ---------- menu ---------- */

  const price = (pence) =>
    Number.isInteger(pence) ? '£' + (pence / 100).toFixed(2) : null;

  function renderMenu() {
    const nav = $('#menu-nav');
    const list = $('#menu-list');
    if (!list) return;

    const cats = menu.categories || [];
    if (nav) {
      nav.innerHTML = cats
        .map((c) => `<a class="chip" href="#cat-${c.id}">${esc(c.name)}</a>`)
        .join('');
    }

    if (!menu.items || !menu.items.length) {
      list.innerHTML = '<p class="muted">The menu is being updated — please ask in store.</p>';
      return;
    }

    list.innerHTML = cats
      .map((cat, i) => {
        const items = menu.items
          .filter((it) => it.category === cat.id)
          .sort((a, b) => (a.sort ?? 0) - (b.sort ?? 0));
        if (!items.length) return '';
        return (
          `<h3 class="menu-cat" id="cat-${cat.id}" ${i === 0 ? '' : ''}>${esc(cat.name)}</h3>` +
          items.map(itemHTML).join('')
        );
      })
      .join('');
  }

  function itemHTML(it) {
    const p = price(it.price_pence);
    const pic = images.items?.[it.id];
    const tags = (it.tags || [])
      .map((t) => `<li class="tag">${esc(t)}</li>`)
      .join('');
    const soldOut = it.sold_out
      ? '<li class="tag tag-soldout">Sold out</li>'
      : '';
    const img = pic
      ? `<img class="item-img" src="${esc(pic.src)}" alt="${esc(pic.alt)}" width="84" height="84" loading="lazy" decoding="async">`
      : '';
    return `
      <article class="item${it.sold_out ? ' sold-out' : ''}">
        ${img}
        <div class="item-body">
          <p class="item-name">${esc(it.name)}</p>
          ${it.description ? `<p class="item-desc">${esc(it.description)}</p>` : ''}
          ${tags || soldOut ? `<ul class="tags">${tags}${soldOut}</ul>` : ''}
        </div>
        <span class="item-price${p ? '' : ' tbd'}">${p || '[PRICE]'}</span>
      </article>`;
  }

  const esc = (s) =>
    String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* ---------- opening hours ---------- */

  const toMin = (t) => {
    const [h, m] = String(t).split(':').map(Number);
    return h * 60 + m;
  };
  const hhmm = (min) => `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;

  function londonNow() {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: (hours && hours.timezone) || 'Europe/London',
      weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
    }).formatToParts(new Date());
    const get = (t) => parts.find((p) => p.type === t)?.value || '';
    return { day: get('weekday').toLowerCase().slice(0, 3), min: +get('hour') * 60 + +get('minute') };
  }

  function intervals(day) {
    return (hours.schedule?.[day] || []).map(([o, c]) => {
      const s = toMin(o);
      let e = toMin(c);
      if (e <= s) e += 1440; // runs past midnight
      return [s, e];
    });
  }

  function openState() {
    if (!hours.confirmed) return null;
    const { day, min } = londonNow();
    const i = DAY_ORDER.indexOf(day);
    for (const [s, e] of intervals(day)) if (min >= s && min < e) return { open: true, until: e % 1440 };
    const prev = DAY_ORDER[(i + 6) % 7];
    for (const [, e] of intervals(prev)) if (e > 1440 && min + 1440 < e) return { open: true, until: e % 1440 };
    return { open: false };
  }

  function openingHoursSpecification() {
    if (!hours.confirmed) return [];
    const names = { mon: 'Monday', tue: 'Tuesday', wed: 'Wednesday', thu: 'Thursday', fri: 'Friday', sat: 'Saturday', sun: 'Sunday' };
    return Object.entries(names).flatMap(([key, name]) =>
      intervals(key).map(([s, e]) => ({
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: name,
        opens: hhmm(s % 1440),
        closes: hhmm(e % 1440),
      }))
    );
  }

  function renderHours() {
    const box = $('#hours');
    const badge = $('#status');

    if (!hours.confirmed) {
      if (box) box.innerHTML = '<p class="muted">Opening hours are being confirmed. Please call ahead or check our Google listing.</p>';
      if (badge) badge.hidden = true;
      return;
    }

    if (box) {
      const today = openState() ? londonNow().day : null;
      box.innerHTML =
        '<table class="hours"><caption class="muted small" style="text-align:left;padding:.25rem 0">Opening hours</caption><tbody>' +
        DAY_ORDER.slice(1)
          .concat('sun')
          .map((d) => {
            const name = { mon: 'Monday', tue: 'Tuesday', wed: 'Wednesday', thu: 'Thursday', fri: 'Friday', sat: 'Saturday', sun: 'Sunday' }[d];
            const spans = intervals(d);
            const text = spans.length
              ? spans.map(([s, e]) => `${hhmm(s % 1440)}–${hhmm(e % 1440)}`).join(', ')
              : 'Closed';
            return `<tr${d === today ? ' class="today"' : ''}><th scope="row">${name}</th><td>${text}</td></tr>`;
          })
          .join('') +
        '</tbody></table>';
    }

    if (hours.note) {
      const note = $('#hours-note');
      if (note) {
        note.hidden = false;
        note.textContent = hours.note;
      }
    }

    const state = openState();
    if (badge && state) {
      badge.hidden = false;
      badge.classList.toggle('closed', !state.open);
      badge.textContent = state.open
        ? `Open now — until ${hhmm(state.until)}`
        : 'Closed right now';
    }
  }

  /* ---------- nav ---------- */

  function navActive() {
    const links = $$('.nav a');
    if (!links.length) return;
    const sections = links
      .map((a) => document.querySelector(a.getAttribute('href')))
      .filter(Boolean);
    let current = null;
    const y = window.scrollY + 120;
    for (const s of sections) if (s.offsetTop <= y) current = '#' + s.id;
    links.forEach((a) => a.toggleAttribute('data-active', a.getAttribute('href') === current));
    links.forEach((a) => a.getAttribute('href') === current
      ? a.setAttribute('aria-current', 'true')
      : a.removeAttribute('aria-current'));
  }

  /* ---------- cookie consent (dormant unless needed) ---------- */

  function consent() {
    try {
      return JSON.parse(localStorage.getItem(CONSENT_KEY) || 'null');
    } catch {
      return null;
    }
  }

  function saveConsent(choice) {
    localStorage.setItem(CONSENT_KEY, JSON.stringify({ v: CONSENT_VERSION, ...choice, ts: Date.now() }));
    if (choice.analytics) loadAnalytics();
    closeBanner();
  }

  function loadAnalytics() {
    // Add the analytics snippet here once a tracker exists. Nothing loads before consent.
  }

  function closeBanner() {
    const el = $('#cookie-banner');
    if (!el) return;
    el.remove();
  }

  function renderBanner() {
    if ($('#cookie-banner')) return;
    const el = document.createElement('aside');
    el.id = 'cookie-banner';
    el.className = 'cookie';
    el.setAttribute('role', 'region');
    el.setAttribute('aria-labelledby', 'cookie-title');
    el.innerHTML = `
      <h2 id="cookie-title">Cookies</h2>
      <p>We use cookies to see how the site is used. You can accept or reject — the site works either way.</p>
      <div class="cookie-actions">
        <button class="btn btn-primary btn-sm" data-consent="accept" type="button">Accept all</button>
        <button class="btn btn-outline btn-sm" data-consent="reject" type="button">Reject</button>
      </div>`;
    document.body.appendChild(el);
    el.querySelector('[data-consent="accept"]').addEventListener('click', () => saveConsent({ analytics: true, marketing: false }));
    el.querySelector('[data-consent="reject"]').addEventListener('click', () => saveConsent({ analytics: false, marketing: false }));
    el.querySelector('button').focus();
  }

  function initConsent() {
    if (!TRACKING_ENABLED) return;
    const btn = $('#cookie-settings');
    if (btn) {
      btn.hidden = false;
      btn.addEventListener('click', renderBanner);
    }
    const stored = consent();
    if (stored && stored.v === CONSENT_VERSION) {
      if (stored.analytics) loadAnalytics();
    } else {
      renderBanner();
    }
  }

  /* ---------- boot ---------- */

  async function loadJSON(url, fallback) {
    try {
      const res = await fetch(url, { cache: 'no-cache' });
      if (!res.ok) throw new Error(res.status);
      return await res.json();
    } catch {
      return fallback;
    }
  }

  async function boot() {
    const [c, h, m, im] = await Promise.all([
      loadJSON('data/site.config.json', {}),
      loadJSON('data/hours.json', { confirmed: false, schedule: {} }),
      loadJSON('data/menu.json', { categories: [], items: [] }),
      loadJSON('data/images.json', { items: {} }),
    ]);
    Object.assign(cfg, c);
    hours = h;
    menu = m;
    images = im;

    hydrateConfig();
    renderMenu();
    renderHours();
    navActive();
    initConsent();

    window.addEventListener('scroll', navActive, { passive: true });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
