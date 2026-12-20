/* ═══════════════════════════════════
   PAGE BEHAVIOUR — nav, scroll reveal, contact form, polish.
   Cursor + leaves live in motion.js.
═══════════════════════════════════ */

/* ---------- navbar ---------- */
const navbar = document.getElementById('navbar');
const navLinks = document.getElementById('nav-links');
const hamburger = document.getElementById('hamburger');

window.addEventListener('scroll', () => navbar.classList.toggle('scrolled', window.scrollY > 60), { passive: true });

hamburger.addEventListener('click', () => {
  const open = navLinks.classList.toggle('open');
  hamburger.setAttribute('aria-expanded', String(open));
});
navLinks.querySelectorAll('a').forEach(a => a.addEventListener('click', () => {
  navLinks.classList.remove('open');
  hamburger.setAttribute('aria-expanded', 'false');
}));
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && navLinks.classList.contains('open')) {
    navLinks.classList.remove('open');
    hamburger.setAttribute('aria-expanded', 'false');
    hamburger.focus();
  }
});

/* close the mobile menu when tapping outside it */
document.addEventListener('click', e => {
  if (navLinks.classList.contains('open') && !navbar.contains(e.target)) {
    navLinks.classList.remove('open');
    hamburger.setAttribute('aria-expanded', 'false');
  }
});

/* ---------- highlight the nav link of the section in view ---------- */
(function () {
  const links = [...navLinks.querySelectorAll('a[href^="#"]')];
  const map = new Map(links.map(a => [a.getAttribute('href').slice(1), a]));
  const spy = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      links.forEach(a => a.removeAttribute('aria-current'));
      const a = map.get(e.target.id);
      if (a) a.setAttribute('aria-current', 'true');
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  document.querySelectorAll('main section[id]').forEach(sec => spy.observe(sec));
})();

/* ---------- scroll reveal (re-scans when cards are rendered) ---------- */
const observer = new IntersectionObserver(entries => {
  entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('visible'); observer.unobserve(e.target); } });
}, { threshold: 0.12 });
function observeReveals() {
  document.querySelectorAll('.reveal:not(.visible)').forEach(el => observer.observe(el));
}
observeReveals();
document.addEventListener('reveal-refresh', observeReveals);

/* ---------- smooth scrolling for in-page links ---------- */
document.querySelectorAll('a[href^="#"]').forEach(a => {
  a.addEventListener('click', e => {
    const id = a.getAttribute('href');
    const target = id.length > 1 && document.querySelector(id);
    if (target) {
      e.preventDefault();
      target.scrollIntoView({ behavior: 'smooth' });
      history.replaceState(null, '', id);
    }
  });
});

/* ---------- contact form ---------- */
const form = document.getElementById('contactForm');
const statusEl = document.getElementById('formStatus');

function setStatus(msg, ok) {
  statusEl.textContent = msg;
  statusEl.className = 'form-status ' + (ok ? 'is-ok' : 'is-error');
  statusEl.hidden = false;
}

form.addEventListener('submit', async e => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(form).entries());
  Object.keys(data).forEach(k => { data[k] = String(data[k]).trim(); });

  form.querySelectorAll('[aria-invalid]').forEach(i => i.removeAttribute('aria-invalid'));
  const missing = ['name', 'email', 'message'].filter(k => !data[k]);
  if (missing.length) {
    missing.forEach(k => form.elements[k].setAttribute('aria-invalid', 'true'));
    form.elements[missing[0]].focus();
    return setStatus('Please fill in your name, email and message.', false);
  }
  if (!form.elements.email.checkValidity()) {
    form.elements.email.setAttribute('aria-invalid', 'true');
    form.elements.email.focus();
    return setStatus('Please enter a valid email address.', false);
  }

  const btn = form.querySelector('.btn-send');
  const old = btn.textContent;
  btn.disabled = true;
  btn.textContent = 'Sending…';
  try {
    const r = await fetch('api/contact', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...data, key: window.VISITOR_KEY })
    });
    const j = await r.json().catch(() => ({}));
    if (j.status) {
      form.reset();
      setStatus("✓ Message sent. I'll get back to you soon.", true);
    } else {
      setStatus(j.message || 'Could not send your message. Please try again.', false);
    }
  } catch {
    setStatus('Could not reach the server. Please try again later.', false);
  }
  btn.disabled = false;
  btn.textContent = old;
});

/* ---------- polish: progress bar, back-to-top, card tilt, counter ---------- */
(function () {
  const mm = q => (window.matchMedia ? window.matchMedia(q).matches : false);
  const reduce = mm('(prefers-reduced-motion: reduce)');
  const fine = mm('(hover: hover) and (pointer: fine)');

  const bar = document.getElementById('scroll-progress');
  const top = document.getElementById('back-to-top');
  function onScroll() {
    const h = document.documentElement.scrollHeight - innerHeight;
    if (bar) bar.style.transform = 'scaleX(' + (h > 0 ? Math.min(1, scrollY / h) : 0) + ')';
    if (top) top.classList.toggle('show', scrollY > 600);
  }
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  if (top) top.addEventListener('click', () => scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }));

  if (fine && !reduce) {
    const SEL = '.project-card';
    document.addEventListener('mousemove', e => {
      const c = e.target.closest && e.target.closest(SEL);
      if (!c) return;
      const r = c.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      c.style.transition = 'transform .12s ease-out, box-shadow .4s';
      c.style.transform = 'perspective(900px) rotateX(' + (-y * 4).toFixed(2) + 'deg) rotateY(' + (x * 5).toFixed(2) + 'deg) translateY(-6px)';
    }, { passive: true });
    document.addEventListener('mouseout', e => {
      const c = e.target.closest && e.target.closest(SEL);
      if (c && !c.contains(e.relatedTarget)) { c.style.transition = ''; c.style.transform = ''; }
    });
  }

  const counter = document.getElementById('projectCount');
  if (counter && !reduce) {
    let shown = 0;
    new MutationObserver(() => {
      const to = parseInt(counter.textContent, 10) || 0;
      if (to === shown || counter.dataset.busy) return;
      counter.dataset.busy = '1';
      const from = shown, t0 = performance.now();
      (function step(t) {
        const k = Math.min(1, (t - t0) / 700);
        counter.textContent = Math.round(from + (to - from) * (1 - Math.pow(1 - k, 3)));
        if (k < 1) requestAnimationFrame(step);
        else { shown = to; setTimeout(() => delete counter.dataset.busy, 0); }
      })(t0);
    }).observe(counter, { childList: true, characterData: true, subtree: true });
  }
})();

/* ---------- hero "Projects shipped" card mirrors the project list ---------- */
(function () {
  const el = document.getElementById('heroProjects');
  if (!el || !window.siteGet) return;
  const set = () => { const n = window.siteGet('projects').length; el.textContent = n ? String(n).padStart(2, '0') : '—'; };
  document.addEventListener('site-data', set);
  document.addEventListener('site-state', set);
  set();
})();
