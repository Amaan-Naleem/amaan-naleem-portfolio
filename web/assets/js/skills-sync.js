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
      wrap.innerHTML = '<p class="projects-empty">Skills are on their way.</p>';
      return;
    }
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
  render();
})();