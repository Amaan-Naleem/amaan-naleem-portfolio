/* ═══════════════════════════════════
   PAGE BEHAVIOUR — menu, current section, contact form.
   Scrolling is the browser's own; animations are CSS (index.css).
═══════════════════════════════════ */

/* ---------- menu ---------- */
const navbar = document.getElementById('navbar');
const navLinks = document.getElementById('nav-links');
const hamburger = document.getElementById('hamburger');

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
