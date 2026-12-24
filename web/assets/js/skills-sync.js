/* ═══════════════════════════════════
   SKILLS — grouped by category from the admin data.
   The skill's "Note" field (Admin → Skills) is shown under its name
   as proof of where it was used, e.g. "ByteMart, Outfique".
═══════════════════════════════════ */
(function () {
  const wrap = document.getElementById('skillsGroups');
  if (!wrap) return;
  const esc = window.escHTML;

  function render() {
    const list = [...window.siteGet('skills')]
      .sort((a, b) => (Number(a.order) || 1e9) - (Number(b.order) || 1e9));
    if (!list.length) {
      const st = window.SITE_STATE;
      wrap.innerHTML = `<p class="note">${st === 'loading' || st === 'waking' ? 'Loading skills…' : 'Skills will appear here shortly.'}</p>`;
      return;
    }
    const groups = new Map();
    list.forEach(s => {
      const g = (s.category || 'Other').trim() || 'Other';
      if (!groups.has(g)) groups.set(g, []);
      groups.get(g).push(s);
    });
    wrap.innerHTML = [...groups].map(([g, items]) => `
      <div class="skill-group">
        <h3>${esc(g)}</h3>
        <ul>
          ${items.map(s => `<li><strong>${esc(s.name)}</strong>${s.note ? `<span>${esc(s.note)}</span>` : ''}</li>`).join('')}
        </ul>
      </div>`).join('');
  }

  document.addEventListener('site-data', render);
  document.addEventListener('site-state', render);
  render();
})();
