/* ═══════════════════════════════════════
   SHARED MOTION — custom cursor + floating leaves
   Used by index.html and Admin-SignIn.html.
   • Cursor only on mouse/trackpad devices, never on touch.
   • Nothing animates when the user prefers reduced motion.
   • The leaf loop pauses while the tab is hidden; the cursor loop
     runs only while the follower is moving.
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

  /* ---------- floating leaves ---------- */
  const canvas = document.getElementById('particle-canvas');
  if (!canvas) return;
  if (reduce) { canvas.remove(); return; }

  const ctx = canvas.getContext('2d');
  const COLORS = ['#4e7c45', '#6b8c5e', '#3d6b7a', '#c9a96e', '#2d4a2d'];
  const COUNT = window.innerWidth < 700 ? 24 : 50;
  let W = 0, H = 0, running = true;

  function resize() {
    W = canvas.width = window.innerWidth;
    H = canvas.height = window.innerHeight;
  }
  resize();
  window.addEventListener('resize', resize, { passive: true });

  function leaf(initial) {
    return {
      x: Math.random() * W,
      y: initial ? Math.random() * H : -20,
      size: Math.random() * 4 + 2,
      speed: Math.random() * 0.7 + 0.25,
      drift: (Math.random() - 0.5) * 0.5,
      rot: Math.random() * Math.PI * 2,
      rotSpd: (Math.random() - 0.5) * 0.03,
      alpha: Math.random() * 0.35 + 0.15,
      color: COLORS[Math.floor(Math.random() * COLORS.length)]
    };
  }
  const leaves = Array.from({ length: COUNT }, () => leaf(true));

  function frame() {
    if (!running) return;
    ctx.clearRect(0, 0, W, H);
    for (const p of leaves) {
      p.y += p.speed;
      p.x += p.drift + Math.sin(p.y * 0.02) * 0.5;
      p.rot += p.rotSpd;
      if (p.y > H + 20) Object.assign(p, leaf(false));
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.ellipse(0, 0, p.size, p.size * 2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    requestAnimationFrame(frame);
  }
  document.addEventListener('visibilitychange', () => {
    const was = running;
    running = !document.hidden;
    if (running && !was) requestAnimationFrame(frame);
  });
  requestAnimationFrame(frame);
})();