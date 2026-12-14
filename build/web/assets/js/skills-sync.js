/* ═══════════════════════════════════
   SKILLS — grouped chips (Backend, Frontend, …) from the admin
   data or the defaults in site-sync.js.
   Percent bars were removed on purpose: "Java 80%" means nothing to a recruiter.
═══════════════════════════════════ */
(function () {
  const wrap = document.getElementById('skillsGroups');
  if (!wrap) return;
  const esc = window.escHTML;

  function render() {
    const list = [...window.siteGet('skills')]
      .sort((a, b) => (Number(a.order) || 1e9) - (Number(b.order) || 1e9));
    const strip = document.querySelector('.tech-strip');
    if (strip) strip.hidden = !list.length;
    if (!list.length) {
      const st = window.SITE_STATE;
      if (st === 'loading' || st === 'waking') {
        wrap.setAttribute('aria-busy', 'true');
        wrap.innerHTML = Array.from({ length: 3 }, () => `
          <div class="skill-group skeleton-card" aria-hidden="true">
            <div class="sk-line sk-title"></div>
            <div class="sk-tags"><span></span><span></span><span></span><span></span></div>
          </div>`).join('');
      } else {
        wrap.removeAttribute('aria-busy');
        wrap.innerHTML = '<p class="projects-empty">Skills will appear here shortly.</p>';
      }
      return;
    }
    wrap.removeAttribute('aria-busy');
    const groups = new Map();
    list.forEach(s => {
      const g = (s.category || 'Other').trim() || 'Other';
      if (!groups.has(g)) groups.set(g, []);
      groups.get(g).push(s);
    });
    wrap.innerHTML = [...groups].map(([g, items], i) => `
      <div class="skill-group reveal visible" style="transition-delay:${i * 0.08}s">
        <h3 class="skill-group-title">${esc(g)}<span class="skill-count">${items.length}</span></h3>
        <ul class="skill-chips">
          ${items.map(s => `<li class="skill-chip"${s.note ? ` title="${esc(s.note)}"` : ''}>${esc(s.name)}</li>`).join('')}
        </ul>
      </div>`).join('');

    /* moving strip under the hero (list twice so the loop is seamless) */
    const track = document.getElementById('techTrack');
    if (track) {
      const row = list.map(s => `<span class="tech-item">${esc(s.name)}</span>`).join('');
      track.innerHTML = `<div class="tech-row">${row}</div><div class="tech-row" aria-hidden="true">${row}</div>`;
    }
  }

  document.addEventListener('site-data', render);
  document.addEventListener('site-state', render);
  render();
})();