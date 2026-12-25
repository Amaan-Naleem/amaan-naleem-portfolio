/* ═══════════════════════════════════
   PROJECTS — renders one full-width section per project from the
   admin data (database only). While the server is still answering
   (first visit / waking up from sleep) it shows a skeleton.
   A screenshot unmasks once, the first time it scrolls into view.
═══════════════════════════════════ */
(function () {
  const list = document.getElementById('projectsGrid');
  if (!list) return;

  const esc = window.escHTML;
  const imgSrc = u => (/^data:image\/(png|jpe?g|webp|gif);base64,/i.test(u || '') ? u : window.safeUrl(u));
  const toList = v => Array.isArray(v) ? v : String(v || '').split(/[\n,]/).map(t => t.trim()).filter(Boolean);

  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canMask = !reduce && 'IntersectionObserver' in window;
  const shown = new Set();          // titles already unmasked: a live refresh never hides them again
  const io = canMask && new IntersectionObserver(entries => entries.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.remove('is-masked');
    shown.add(e.target.dataset.title);
    io.unobserve(e.target);
  }), { threshold: 0.2 });

  /* projects that have their own case study page */
  const CASE_STUDIES = { bytemart: 'bytemart-case-study.html' };

  function projectHTML(p) {
    const github = window.safeUrl(p.github);
    const demo = window.demoOf(p);              // set in Admin → Live Demos
    const study = CASE_STUDIES[String(p.title || '').trim().toLowerCase()];
    const img = p.img ? imgSrc(p.img) : '';
    const tags = toList(p.tags);
    const points = toList(p.highlights).slice(0, 4);
    const masked = canMask && !shown.has(p.title);

    return `
      <article class="project">
        <header class="project-head wrap">
          <h3 class="project-title">${esc(p.title)}</h3>
          ${p.category ? `<p class="project-kind">${esc(p.category)}</p>` : ''}
        </header>
        ${img ? `<div class="project-shot wrap${masked ? ' is-masked' : ''}" data-title="${esc(p.title)}">
          <div class="project-mask"><img src="${esc(img)}" alt="${esc(p.title)} interface" width="1440" height="900" decoding="async"></div>
        </div>` : ''}
        <div class="project-info wrap">
          <p class="project-desc">${esc(p.desc || '')}</p>
          <div class="project-detail">
            ${points.length ? `<ul class="project-points">${points.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}
            ${tags.length ? `<p class="project-stack"><strong>Built with</strong> ${esc(tags.join(', '))}</p>` : ''}
            ${github || demo || study ? `<div class="project-links">
              ${demo && demo.url ? `<a href="${esc(demo.url)}" class="btn btn-lime" target="_blank" rel="noopener">${esc(demo.label)}<span class="visually-hidden">: ${esc(p.title)}</span></a>` : ''}
              ${demo && demo.video ? `<a href="${esc(demo.video)}" class="btn btn-line" target="_blank" rel="noopener">Watch video<span class="visually-hidden">: ${esc(p.title)}</span></a>` : ''}
              ${github ? `<a href="${esc(github)}" class="btn btn-line" target="_blank" rel="noopener">Source code<span class="visually-hidden"> for ${esc(p.title)} on GitHub</span></a>` : ''}
              ${study ? `<a href="${study}" class="btn btn-line">Case study<span class="visually-hidden">: ${esc(p.title)}</span></a>` : ''}
            </div>` : ''}
          </div>
        </div>
      </article>`;
  }

  /* a broken screenshot is removed instead of showing a broken-image icon */
  list.addEventListener('error', e => {
    const shot = e.target.closest && e.target.closest('.project-shot');
    if (shot) shot.remove();
  }, true);

  const skeleton = `
      <div class="wrap sk" aria-hidden="true"><div class="sk-title"></div><div class="sk-shot"></div></div>`;

  function waitingNote(st) {
    if (st === 'error') {
      return `<p class="note wrap" role="status">The server is not answering right now.
        <button type="button" class="link-btn" data-retry>Try again</button> or see my work on
        <a href="https://github.com/Amaan-Naleem" target="_blank" rel="noopener">GitHub</a>.</p>`;
    }
    return `<p class="note wrap" role="status">${st === 'waking'
      ? 'Waking up the server (free hosting sleeps when idle). This can take up to a minute…'
      : 'Loading projects…'}</p>`;
  }

  let last = '';
  function render() {
    const projects = window.siteGet('projects');
    const st = window.SITE_STATE;
    const waiting = !projects.length && (st === 'loading' || st === 'waking' || st === 'error');
    const key = waiting ? 'wait:' + st : JSON.stringify(projects);
    if (key === last) return;                    // nothing changed: keep the page as it is
    last = key;
    list.setAttribute('aria-busy', String(waiting && st !== 'error'));
    if (waiting) {
      list.innerHTML = waitingNote(st) + (st === 'error' ? '' : skeleton);
      return;
    }
    list.innerHTML = projects.length
      ? projects.map(projectHTML).join('')
      : '<p class="note wrap">New projects are being added. Meanwhile, see my work on <a href="https://github.com/Amaan-Naleem" target="_blank" rel="noopener">GitHub</a>.</p>';
    if (io) list.querySelectorAll('.is-masked').forEach(el => io.observe(el));
  }

  list.addEventListener('click', e => {
    if (e.target.closest('[data-retry]') && window.reloadSite) window.reloadSite();
  });

  document.addEventListener('site-data', render);
  document.addEventListener('site-state', render);
  render();
})();
