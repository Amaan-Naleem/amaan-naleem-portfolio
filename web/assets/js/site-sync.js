/* ═══════════════════════════════════
   SITE SYNC — loads the portfolio content saved from the admin
   panel (MySQL via /api/site) and applies it to the page.
   Anything the admin has not filled in yet falls back to the
   DEFAULTS below, so the page is never empty.
   Loaded FIRST; the other *-sync.js files listen to "site-data"
   (new content) and "site-state" (loading / waking / ready / error).
   Projects and skills have NO defaults: while the free-tier server
   wakes up, the page shows skeleton cards instead of "0 projects".
═══════════════════════════════════ */
(function () {
  const DEFAULTS = {
    settings: {
      name: 'Amaan',
      headline: 'Final-year Software Engineering undergraduate building full-stack Java web applications and native Android apps, from the database schema to the interface. Looking for a software engineering internship.',
      bio: "I'm Amaan, a final-year BSc (Hons) Software Engineering undergraduate at Birmingham City University, studying through the Java Institute for Advanced Technology in Sri Lanka.\n\nMost of my work is full-stack Java: Jakarta EE and servlet back ends with JPA/Hibernate and MySQL, JSON APIs, and responsive front ends written in plain HTML, CSS and JavaScript. I also build native Android apps in Java with Firebase.\n\nOutside university I run SŌU MUSC, my own fragrance brand, and built its website. I share what I learn on my programming channel, voidSyntax."
    },
    skills: [],
    projects: [],
    education: [
      {
        title: 'BSc (Hons) Software Engineering',
        place: 'Birmingham City University · Java Institute for Advanced Technology, Sri Lanka',
        period: 'Aug 2023 – Dec 2026 · Final year',
        desc: 'Enterprise Java (Jakarta EE, EJB, JMS, JPA), full-stack web development and Android application development.'
      }
    ],
    experience: [],
    social: [
      { platform: 'GitHub', url: 'https://github.com/Amaan-Naleem' },
      { platform: 'LinkedIn', url: 'https://www.linkedin.com/in/amaan-naleem-developer' },
      { platform: 'Email', url: 'mailto:amaannaleemlink2006@gmail.com' }
    ]
  };

  const CACHE = 'site-cache-v3';
  const esc = (s = '') => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const $ = s => document.querySelector(s);
  window.escHTML = esc;

  /* only http(s) and mailto links are allowed into href attributes */
  window.safeUrl = function (u) {
    u = String(u || '').trim();
    if (!u || u === '#') return '';
    if (/^mailto:[^\s@]+@[^\s@]+$/i.test(u)) return u;
    if (/^[^\s@:/]+@[^\s@]+\.[a-z]{2,}$/i.test(u)) return 'mailto:' + u;
    try {
      const url = new URL(u, location.href);
      return (url.protocol === 'https:' || url.protocol === 'http:') ? url.href : '';
    } catch { return ''; }
  };

  /* admin data wins; empty arrays / missing values fall back to the defaults */
  window.siteGet = function (key) {
    const v = (window.SITE || {})[key];
    /* projects and skills come only from the database (Admin → Projects / Skills) — no front-end defaults */
    if (key === 'projects' || key === 'skills') return Array.isArray(v) ? v : [];
    if (Array.isArray(v)) return v.length ? v : DEFAULTS[key];
    if (v && typeof v === 'object') return Object.assign({}, DEFAULTS[key], ...Object.entries(v).filter(([, x]) => x !== '' && x != null).map(([k, x]) => ({ [k]: x })));
    return DEFAULTS[key];
  };

  let lastStr = '';
  try { lastStr = localStorage.getItem(CACHE) || ''; window.SITE = JSON.parse(lastStr || '{}'); } catch { window.SITE = {}; lastStr = ''; }

  /* content the server wrote into the page (HomePage servlet): newest copy, no extra request,
     so visitors and search engines see the real projects straight away */
  const inline = document.getElementById('site-data');
  if (inline) {
    const txt = (inline.textContent || '').trim();
    inline.remove();
    if (txt && txt.charAt(0) === '{' && txt !== '{}') {
      try {
        window.SITE = JSON.parse(txt);
        lastStr = txt;
        try { localStorage.setItem(CACHE, txt); } catch {}
      } catch {}
    }
  }

  /* 'cached' = showing last visit's copy · 'loading' = first visit, waiting ·
     'waking' = server is starting up, retrying · 'ready' = fresh from server · 'error' = gave up */
  function setState(st) {
    if (window.SITE_STATE === st) return;
    window.SITE_STATE = st;
    document.dispatchEvent(new CustomEvent('site-state', { detail: st }));
  }
  window.SITE_STATE = lastStr ? 'cached' : 'loading';

  function splitName(n) {
    const p = n.trim().split(/\s+/);
    return p.length < 2 ? [n.trim(), ''] : [p.slice(0, -1).join(' '), p[p.length - 1]];
  }

  function apply() {
    const s = window.siteGet('settings');

    if (s.name) {
      const [first, last] = splitName(s.name);
      const logo = last ? `${esc(first)} <span>${esc(last)}</span>` : esc(first);
      const navLogo = $('.nav-logo .logo-text') || $('.nav-logo'), foot = $('.footer-brand'), hero = $('.hero-name');
      if (navLogo) navLogo.innerHTML = logo;
      if (foot) foot.innerHTML = logo;
      if (hero) hero.innerHTML = last ? `${esc(first)} <span class="accent">${esc(last)}.</span>` : `<span class="accent">${esc(first)}.</span>`;
      document.title = `${s.name} | Full-Stack Java Developer`;
    }
    const ft = $('.footer-text');
    if (ft) ft.textContent = `© ${new Date().getFullYear()} ${s.name || 'Amaan'}. Designed and built by me.`;

    const t = $('.hero-tagline');
    if (t && s.headline) t.textContent = s.headline;

    const bioWrap = $('#aboutBio');
    if (bioWrap && s.bio) {
      bioWrap.innerHTML = s.bio.split(/\n\s*\n/).filter(x => x.trim())
        .map(p => `<p class="about-bio">${esc(p.trim()).replace(/\n/g, '<br>')}</p>`).join('');
    }

    /* the about photo is the file in index.html (images/about-portrait.*);
       a photo saved in Admin → Settings is not used on the public page */

    /* CV buttons appear only when a CV is uploaded in Admin → CV */
    document.querySelectorAll('[data-cv]').forEach(el => { el.hidden = !(window.SITE || {}).hasCv; });

    /* the gold badge on the photo follows the first education entry */
    const edu = window.siteGet('education')[0];
    const big = $('#accentBig'), small = $('#accentSmall');
    if (edu && big && small) {
      const parts = String(edu.period || '').split('·').map(x => x.trim()).filter(Boolean);
      const extra = parts.length > 1 ? parts.pop() : '';
      const m = String(edu.title || '').match(/^(BSc|BEng|MSc|HND|Diploma)(\s*\(Hons\))?/i);
      big.textContent = extra || (m ? m[0] : 'Studying');
      small.textContent = [String(edu.title || '').replace(m ? m[0] : '', '').trim(), parts.join(' · ')].filter(Boolean).join(' · ');
    }
  }

  let retries = 0, retryTimer = null, loading = false;

  async function load() {
    if (loading) return;
    loading = true;
    clearTimeout(retryTimer);
    /* if the first answer is slow, the free-tier server is probably waking up */
    const slow = setTimeout(() => { if (window.SITE_STATE === 'loading') setState('waking'); }, 2500);
    try {
      const r = await fetch('api/site', { cache: 'no-cache' });     // revalidates with the ETag → 304 when unchanged
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const txt = await r.text();
      const data = JSON.parse(txt);
      retries = 0;
      setState('ready');
      if (txt === lastStr) return;
      lastStr = txt;
      window.SITE = data;
      try { localStorage.setItem(CACHE, txt); } catch {}
      apply();
      document.dispatchEvent(new CustomEvent('site-data'));
    } catch {
      /* server asleep, starting or briefly down: retry with back-off for about 2 minutes */
      if (window.SITE_STATE !== 'ready' && window.SITE_STATE !== 'cached') {
        if (retries < 12) {
          setState('waking');
          retryTimer = setTimeout(load, Math.min(15000, 2000 + retries * 1500));
          retries++;
        } else {
          setState('error');
        }
      }
    } finally {
      clearTimeout(slow);
      loading = false;
    }
  }
  window.reloadSite = () => { retries = 0; setState(lastStr ? 'cached' : 'loading'); load(); };

  apply();                                       // instant: cache or defaults
  load();                                        // then the truth from the server
  /* keep the page in sync with the admin panel: re-check every 60 s while visible
     (cheap: the server answers 304 Not Modified when nothing changed) */
  setInterval(() => { if (!document.hidden) load(); }, 60000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) load(); });
  window.addEventListener('storage', e => { if (e.key === 'site-updated') load(); });   // admin saved in another tab
  window.addEventListener('pageshow', e => { if (e.persisted) load(); });

  /* ───────── visitor analytics (anonymous key, see privacy note in the footer) ───────── */
  function visitorKey() {
    let k = null;
    try { k = localStorage.getItem('visitor-key'); } catch {}
    if (!k) {
      k = (window.crypto && crypto.randomUUID) ? crypto.randomUUID()
        : 'v-' + Math.random().toString(36).slice(2) + Date.now().toString(36);
      try { localStorage.setItem('visitor-key', k); } catch {}
    }
    return k;
  }
  window.VISITOR_KEY = visitorKey();

  function track(type) {
    let ref = '';
    try { ref = document.referrer && new URL(document.referrer).origin !== location.origin ? document.referrer : ''; } catch {}
    fetch('api/track', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key: window.VISITOR_KEY, type, ref, tz: (Intl.DateTimeFormat().resolvedOptions().timeZone || '') }),
      keepalive: true
    }).catch(() => {});
  }

  let firstVisit = true;
  try { firstVisit = !sessionStorage.getItem('visit-sent'); sessionStorage.setItem('visit-sent', '1'); } catch {}
  track(firstVisit ? 'visit' : 'ping');
  setInterval(() => { if (!document.hidden) track('ping'); }, 60000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) track('ping'); });
})();