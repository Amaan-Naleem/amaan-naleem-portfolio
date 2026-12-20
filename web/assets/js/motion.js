/* ═══════════════════════════════════════
   SHARED MOTION — custom cursor + 3D navbar
   Used by index.html and Admin-SignIn.html (the 3D background is scene.js).
   • Cursor and tilt only on mouse/trackpad devices, never on touch.
   • Nothing animates when the user prefers reduced motion.
═══════════════════════════════════════ */
(function () {
  const mq = q => (window.matchMedia ? window.matchMedia(q).matches : false);
  const reduce = mq('(prefers-reduced-motion: reduce)');
  const fine = mq('(hover: hover) and (pointer: fine)');

  /* ---------- custom cursor ---------- */
  const cursor = document.getElementById('cursor');
  const follower = document.getElementById('cursor-follower');
  if (cursor && follower) {
    if (!fine || reduce) {
      cursor.remove();
      follower.remove();
    } else {
      document.documentElement.classList.add('has-cursor');
      let mx = -100, my = -100, fx = -100, fy = -100, raf = 0;
      /* the follower only animates while it is catching up — no endless loop when the mouse is still */
      function loop() {
        fx += (mx - fx) * 0.12;
        fy += (my - fy) * 0.12;
        follower.style.transform = `translate(${fx}px, ${fy}px) translate(-50%, -50%)`;
        raf = (Math.abs(mx - fx) > 0.3 || Math.abs(my - fy) > 0.3) && !document.hidden ? requestAnimationFrame(loop) : 0;
      }
      document.addEventListener('mousemove', e => {
        mx = e.clientX; my = e.clientY;
        cursor.style.transform = `translate(${mx}px, ${my}px) translate(-50%, -50%)`;
        if (!raf) raf = requestAnimationFrame(loop);
      }, { passive: true });
      /* event delegation → also works for cards rendered later */
      const HOVER = 'a, button, input, textarea, label, .project-card, .skill-chip, .check-wrap';
      document.addEventListener('mouseover', e => {
        const on = !!(e.target.closest && e.target.closest(HOVER));
        cursor.classList.toggle('hover', on);
        follower.classList.toggle('hover', on);
      });
      document.addEventListener('mouseleave', () => { mx = my = -100; });
    }
  }

  /* ---------- 3D navbar ---------- */
  const nav = document.getElementById('navbar');
  const shell = nav && nav.querySelector('.nav-shell');
  if (!shell) return;

  /* tilt toward the pointer + light that follows it */
  if (fine && !reduce) {
    shell.addEventListener('mousemove', e => {
      const r = shell.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      shell.style.setProperty('--mx', (x * 100).toFixed(1) + '%');
      shell.style.setProperty('--my', (y * 100).toFixed(1) + '%');
      shell.style.setProperty('--ry', ((x - 0.5) * 6).toFixed(2) + 'deg');
      shell.style.setProperty('--rx', ((0.5 - y) * 10).toFixed(2) + 'deg');
    }, { passive: true });
    shell.addEventListener('mouseleave', () => {
      shell.style.setProperty('--rx', '0deg');
      shell.style.setProperty('--ry', '0deg');
    });
  }

  /* sliding indicator: follows the hovered link, rests on the section in view */
  const list = shell.querySelector('.nav-links');
  const pill = list && list.querySelector('.nav-indicator');
  if (list && pill) {
    const links = [...list.querySelectorAll('a:not(.nav-cta)')];
    const moveTo = a => {
      if (!a || innerWidth <= 820) { pill.style.opacity = '0'; return; }
      const li = a.parentElement;
      pill.style.left = (li.offsetLeft + a.offsetLeft) + 'px';
      pill.style.width = a.offsetWidth + 'px';
      pill.style.opacity = '1';
    };
    const rest = () => moveTo(links.find(a => a.hasAttribute('aria-current')));
    links.forEach(a => a.addEventListener('mouseenter', () => moveTo(a)));
    list.addEventListener('mouseleave', rest);
    new MutationObserver(rest).observe(list, { attributes: true, subtree: true, attributeFilter: ['aria-current'] });
    addEventListener('resize', rest, { passive: true });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(rest);
    rest();
  }

  /* hide while scrolling down, come back when scrolling up */
  let lastY = scrollY;
  addEventListener('scroll', () => {
    const y = scrollY;
    const menuOpen = list && list.classList.contains('open');
    if (menuOpen || y < 240) { nav.classList.remove('nav-hidden'); lastY = y; return; }
    if (Math.abs(y - lastY) < 8) return;
    nav.classList.toggle('nav-hidden', y > lastY);
    lastY = y;
  }, { passive: true });
})();
