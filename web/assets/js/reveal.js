/* ═══════════════════════════════════
   MOTION (home page only) — loaded last.
   • headings rise out of a mask, rules draw themselves, rows follow in order
   • the first About paragraph lights up word by word while scrolling
   • screenshots pan and the hero photo drifts with the scroll
   Elements are only hidden by this script, so without it (or with
   "reduce motion" switched on) the page is simply complete and still.
═══════════════════════════════════ */
(function () {
  if (!('IntersectionObserver' in window)) return;
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const $$ = s => [...document.querySelectorAll(s)];
  const clamp = (n, a, b) => Math.min(b, Math.max(a, n));

  /* ---------- reveal once ---------- */
  const seen = new Set();                 // a live refresh from the admin never hides what was already shown
  const io = new IntersectionObserver(entries => entries.forEach(e => {
    if (!e.isIntersecting && e.boundingClientRect.top > 0) return;
    e.target.classList.add('is-in');
    seen.add(e.target.dataset.rv);
    io.unobserve(e.target);
  }), { rootMargin: '0px 0px -8% 0px' });

  function prepare(el, kind, i) {
    if (el.dataset.rv) return;
    el.dataset.rv = kind + ':' + el.textContent.trim().slice(0, 80);
    if (seen.has(el.dataset.rv)) return;
    if (kind === 'title') {
      const inner = document.createElement('span');
      inner.className = 'rv-inner';
      inner.append(...el.childNodes);
      el.append(inner);
    }
    if (i) el.style.setProperty('--i', i);
    el.classList.add('rv-' + kind);
    io.observe(el);
  }

  /* ---------- About: words light up with the scroll ---------- */
  let words = [];
  function splitBio() {
    const p = document.querySelector('.about-bio');
    if (!p) { words = []; return; }
    if (p.dataset.split) return;
    p.dataset.split = '1';
    [...p.childNodes].forEach(n => {
      if (n.nodeType !== 3) return;
      const f = document.createDocumentFragment();
      n.textContent.split(/(\s+)/).forEach(t => {
        if (!t.trim()) { f.append(t); return; }
        const s = document.createElement('span');
        s.className = 'w';
        s.textContent = t;
        f.append(s);
      });
      n.replaceWith(f);
    });
    words = [...p.querySelectorAll('.w')];
  }

  /* ---------- everything tied to the scroll position ---------- */
  const bar = document.getElementById('scrollBar');
  const hero = document.getElementById('hero');
  const photo = document.querySelector('.hero-portrait');
  let shots = [], queued = false;

  function frame() {
    queued = false;
    const vh = window.innerHeight, y = window.scrollY;
    const max = document.documentElement.scrollHeight - vh;
    bar.style.transform = `scaleX(${max > 0 ? clamp(y / max, 0, 1) : 0})`;
    if (photo && y < hero.offsetHeight) photo.style.translate = `0 ${(y * 0.16).toFixed(1)}px`;
    shots.forEach(img => {
      const box = img.parentElement.getBoundingClientRect();
      if (box.bottom < 0 || box.top > vh) return;
      const extra = img.offsetHeight - box.height;      // the part of the screenshot below the crop
      if (extra > 1) img.style.translate = `0 ${(-extra * clamp((vh * 0.75 - box.top) / vh, 0, 1)).toFixed(1)}px`;
    });
    if (words.length) {
      const b = words[0].parentElement.getBoundingClientRect();
      const lit = clamp((vh * 0.88 - b.top) / (b.height + vh * 0.28), 0, 1) * words.length;
      words.forEach((w, i) => w.classList.toggle('on', i < lit));
    }
  }
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(frame); } };

  function scan() {
    $$('.section-title, .project-title').forEach(el => prepare(el, 'title'));
    $$('.skill-group, .resume-col, .contact-links, .case-part').forEach(el => prepare(el, 'rule'));
    $$('.skill-group ul, .project-points, .about-facts, .tables, .steps, .fixes').forEach(ul => [...ul.children].forEach((el, i) => prepare(el, 'item', i)));
    $$('.project-desc, .project-links, .project-stack, .timeline-item, .contact-form .form-group, .btn-send').forEach(el => prepare(el, 'item'));
    shots = $$('.project-mask img');
    shots.forEach(img => { if (!img.complete) img.addEventListener('load', queue, { once: true }); });
    splitBio();
    queue();
  }

  document.documentElement.classList.add('motion');
  document.addEventListener('site-data', scan);         // runs after the *-sync.js files have rendered
  document.addEventListener('site-state', scan);
  window.addEventListener('scroll', queue, { passive: true });
  window.addEventListener('resize', queue);
  scan();
})();
