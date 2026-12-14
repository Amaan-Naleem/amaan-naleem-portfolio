/* ═══════════════════════════════════
   PROJECTS — renders the project cards from the admin data
   (database only), the category filter and the counter.
   While the server is still answering (first visit / waking up
   from sleep) it shows skeleton cards instead of "0 projects".
═══════════════════════════════════ */
(function () {
  const grid = document.getElementById('projectsGrid');
  const counter = document.getElementById('projectCount');
  const counterWrap = document.getElementById('projectsCountWrap');
  const filterBar = document.getElementById('projectFilters');
  if (!grid) return;

  const esc = window.escHTML;
  const imgSrc = u => (/^data:image\/(png|jpe?g|webp|gif);base64,/i.test(u || '') ? u : window.safeUrl(u));
  const slug = t => String(t || '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'project';
  const toList = v => Array.isArray(v) ? v : String(v || '').split(/[\n,]/).map(t => t.trim()).filter(Boolean);
  let active = 'all';

  const ICON_GH = '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" fill="currentColor"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"/></svg>';
  const ICON_LIVE = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6"/><path d="M15 3h6v6"/><path d="M10 14L21 3"/></svg>';

  /* when a project has no screenshot: a small "editor window" built from its own data */
  function codeThumb(p, tags) {
    const stack = tags.slice(0, 4).map(t => `<span class="tc-str">"${esc(t)}"</span>`).join(', ');
    return `
      <div class="thumb-code" aria-hidden="true">
        <div class="tc-bar"><i></i><i></i><i></i><span>${esc(slug(p.title))}</span></div>
        <pre class="tc-body"><span class="tc-key">project</span>: <span class="tc-str">"${esc(p.title)}"</span>
<span class="tc-key">type</span>:    <span class="tc-str">"${esc(p.category || 'Project')}"</span>
<span class="tc-key">stack</span>:   [${stack}]</pre>
        <span class="tc-icon">${esc(p.icon || '✦')}</span>
      </div>`;
  }

  function cardHTML(p, i, live) {
    const featured = !!p.featured;
    /* first render: cards rise in one after another (--i = column, so each row staggers left → right);
       live refreshes from the admin panel just swap the content, no entrance */
    const anim = live ? '' : ' reveal';
    const bg = 'pt-' + ((i % 5) + 1);
    const github = window.safeUrl(p.github);
    const demo = window.safeUrl(p.demo || p.link);
    const img = p.img ? imgSrc(p.img) : '';
    const tags = toList(p.tags);
    const points = toList(p.highlights).slice(0, featured ? 4 : 3);
    const cat = slug(p.category || 'project');

    return `
      <article class="project-card${featured ? ' featured' : ''}${anim}" data-cat="${esc(cat)}" style="--i:${i % 3}">
        <div class="project-thumb">
          <div class="project-thumb-bg ${bg}"></div>
          ${img
            ? `<img class="project-thumb-img" src="${esc(img)}" alt="${esc(p.title)} interface" loading="lazy" decoding="async">`
            : codeThumb(p, tags)}
          <span class="project-tag">${featured ? '★ ' : ''}${esc(p.category || 'Project')}</span>
        </div>
        <div class="project-body">
          <h3 class="project-title">${esc(p.title)}</h3>
          <p class="project-desc">${esc(p.desc || '')}</p>
          ${points.length ? `<ul class="project-points">${points.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}
          <div class="project-stack" aria-label="Technologies">
            ${tags.map(t => `<span class="stack-tag">${esc(t)}</span>`).join('')}
          </div>
          ${github || demo ? `<div class="project-links">
            ${github ? `<a href="${esc(github)}" class="project-link" target="_blank" rel="noopener">${ICON_GH}<span>Source code</span><span class="visually-hidden"> for ${esc(p.title)} on GitHub</span></a>` : ''}
            ${demo ? `<a href="${esc(demo)}" class="project-link project-link-alt" target="_blank" rel="noopener">${ICON_LIVE}<span>Live demo</span><span class="visually-hidden"> of ${esc(p.title)}</span></a>` : ''}
          </div>` : ''}
        </div>
      </article>`;
  }

  const reduceMotion = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const EASE = 'cubic-bezier(.2,.8,.2,1)';
  let filterRun = 0;

  function setFilterState() {
    grid.querySelectorAll('.project-card').forEach(c => {
      c.hidden = active !== 'all' && c.dataset.cat !== active;
    });
    grid.classList.toggle('is-filtered', active !== 'all');
    if (filterBar) filterBar.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.cat === active)));
  }

  /* animate = true when a filter button is clicked:
     1. cards that leave fade out, 2. the layout changes,
     3. cards that stay glide from their old spot (FLIP), new ones fade in */
  async function applyFilter(animate) {
    const cards = [...grid.querySelectorAll('.project-card')];
    if (!animate || reduceMotion || !Element.prototype.animate) { setFilterState(); return; }

    const run = ++filterRun;
    const leaving = cards.filter(c => !c.hidden && active !== 'all' && c.dataset.cat !== active);
    if (leaving.length) {
      await Promise.all(leaving.map(c => c.animate(
        [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(.94)' }],
        { duration: 220, easing: 'ease-in', fill: 'forwards' }).finished.catch(() => {})));
      if (run !== filterRun) return;            // another filter was clicked meanwhile
    }

    const before = new Map(cards.filter(c => !c.hidden && !leaving.includes(c)).map(c => [c, c.getBoundingClientRect()]));
    setFilterState();
    cards.forEach(c => c.getAnimations().forEach(a => a.cancel()));   // drop the fade-out fill

    let n = 0;
    cards.forEach(c => {
      if (c.hidden) return;
      if (c.classList.contains('reveal') && !c.classList.contains('visible')) { c.classList.add('visible'); return; }
      const now = c.getBoundingClientRect(), was = before.get(c);
      if (was) {
        const dx = was.left - now.left, dy = was.top - now.top;
        if (dx || dy) c.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], { duration: 550, easing: EASE });
      } else {
        c.animate([{ opacity: 0, transform: 'translateY(24px) scale(.96)' }, { opacity: 1, transform: 'none' }],
          { duration: 500, delay: 60 * n++, easing: EASE, fill: 'backwards' });
      }
    });
  }

  function renderFilters(projects) {
    if (!filterBar) return;
    const cats = new Map();
    projects.forEach(p => { const n = (p.category || 'Project').trim() || 'Project'; cats.set(slug(n), n); });
    if (cats.size < 2) { filterBar.hidden = true; active = 'all'; return; }
    if (active !== 'all' && !cats.has(active)) active = 'all';
    filterBar.hidden = false;
    filterBar.innerHTML = `<button type="button" data-cat="all">All</button>` +
      [...cats].map(([k, n]) => `<button type="button" data-cat="${esc(k)}">${esc(n)}</button>`).join('');
  }

  /* a broken screenshot falls back to the editor-window thumbnail */
  grid.addEventListener('error', e => {
    const img = e.target;
    if (!img.classList || !img.classList.contains('project-thumb-img')) return;
    const card = img.closest('.project-card');
    const p = window.siteGet('projects').find(x => x.title + ' interface' === img.alt);
    if (p && card) img.outerHTML = codeThumb(p, toList(p.tags)); else img.remove();
  }, true);

  if (filterBar) filterBar.addEventListener('click', e => {
    const b = e.target.closest('button[data-cat]');
    if (!b) return;
    if (b.dataset.cat === active) return;
    active = b.dataset.cat;
    applyFilter(true);
  });

  const skeleton = n => Array.from({ length: n }, (_, i) => `
      <div class="project-card skeleton-card${i === 0 ? ' featured' : ''}" aria-hidden="true">
        <div class="project-thumb sk-block"></div>
        <div class="project-body">
          <div class="sk-line sk-title"></div>
          <div class="sk-line"></div>
          <div class="sk-line sk-short"></div>
          <div class="sk-tags"><span></span><span></span><span></span></div>
        </div>
      </div>`).join('');

  function waitingNote(st) {
    if (st === 'error') {
      return `<p class="projects-empty" role="status">The server is not answering right now.
        <button type="button" class="link-btn" data-retry>Try again</button> or see my work on
        <a href="https://github.com/Amaan-Naleem" target="_blank" rel="noopener">GitHub</a>.</p>`;
    }
    return `<p class="projects-wait" role="status">${st === 'waking'
      ? 'Waking up the server (free hosting sleeps when idle). This can take up to a minute…'
      : 'Loading projects…'}</p>`;
  }

  function render(live) {
    const projects = window.siteGet('projects');
    const st = window.SITE_STATE;
    const waiting = !projects.length && (st === 'loading' || st === 'waking' || st === 'error');
    grid.classList.toggle('is-loading', waiting && st !== 'error');
    grid.setAttribute('aria-busy', String(waiting && st !== 'error'));
    if (waiting) {
      grid.innerHTML = waitingNote(st) + (st === 'error' ? '' : skeleton(3));
      if (counter) counter.textContent = '…';
      if (counterWrap) counterWrap.hidden = true;
      if (filterBar) filterBar.hidden = true;
      return;
    }
    grid.innerHTML = projects.length
      ? projects.map((p, i) => cardHTML(p, i, live)).join('')
      : '<p class="projects-empty">New projects are being added. Meanwhile, see my work on <a href="https://github.com/Amaan-Naleem" target="_blank" rel="noopener">GitHub</a>.</p>';
    if (counter) counter.textContent = projects.length;
    if (counterWrap) counterWrap.hidden = !projects.length;
    renderFilters(projects);
    applyFilter();
    if (!live) document.dispatchEvent(new CustomEvent('reveal-refresh'));
  }

  grid.addEventListener('click', e => {
    if (e.target.closest('[data-retry]') && window.reloadSite) window.reloadSite();
  });

  document.addEventListener('site-data', () => render(true));
  document.addEventListener('site-state', () => render(true));
  render(false);
})();