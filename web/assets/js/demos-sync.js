/* ═══════════════════════════════════
   DEMOS — one row per project that has a demo link.
   Everything here is edited in Admin → Live Demos.
   Also shares demoOf() with projects-sync.js, so the buttons in
   the Work section always say and link to the same thing.
═══════════════════════════════════ */
(function () {
  const esc = window.escHTML;

  window.demoOf = function (p) {
    if (p.demoHidden) return null;
    const url = window.safeUrl(p.demo || p.link);
    const video = window.safeUrl(p.demoVideo);
    if (!url && !video) return null;
    return { title: p.title, url, video, label: p.demoLabel || 'Live demo', note: p.demoNote || '' };
  };

  const list = document.getElementById('demoList');
  const note = document.getElementById('demosNote');
  if (!list) return;

  const btn = (href, text, title, main) =>
    `<a href="${esc(href)}" class="btn ${main ? 'btn-lime demo-main' : 'btn-line'}" target="_blank" rel="noopener">${esc(text)}<span class="visually-hidden">: ${esc(title)}</span></a>`;

  let last = null;
  function render() {
    const demos = window.siteGet('projects').map(window.demoOf).filter(Boolean);
    const key = JSON.stringify(demos);
    if (key === last) return;
    last = key;
    document.querySelectorAll('[data-demos]').forEach(el => { el.hidden = !demos.length; });
    note.hidden = !demos.some(d => /\.onrender\.com$/i.test(d.url ? new URL(d.url).hostname : ''));
    list.innerHTML = demos.map(d => `
      <li class="demo-row">
        <div class="wrap demo-in">
          <h3 class="demo-title">${esc(d.title)}</h3>
          <p class="demo-text">${esc(d.note)}</p>
          <div class="demo-links">
            ${d.url ? btn(d.url, d.label, d.title, true) : ''}
            ${d.video ? btn(d.video, 'Watch video', d.title, !d.url) : ''}
          </div>
        </div>
      </li>`).join('');
  }

  document.addEventListener('site-data', render);
  render();
})();
