/* ═══════════════════════════════════
   RESUME + LINKS — experience, education and social links
   from the admin data (Admin → Experience / Education / Social Links).
═══════════════════════════════════ */
(function () {
  const esc = window.escHTML;

  const SVG = (d, fill) => `<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" ${fill ? 'fill="currentColor"' : 'fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"'}>${d}</svg>`;
  const SVG_ICONS = {
    github: SVG('<path d="M12 .5C5.65.5.5 5.65.5 12a11.5 11.5 0 007.86 10.92c.58.1.79-.25.79-.56v-2c-3.2.7-3.87-1.37-3.87-1.37-.53-1.33-1.28-1.69-1.28-1.69-1.05-.71.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 015.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.41-2.69 5.38-5.26 5.67.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0023.5 12C23.5 5.65 18.35.5 12 .5z"/>', true),
    linkedin: SVG('<path d="M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 110-4.13 2.06 2.06 0 010 4.13zM7.12 20.45H3.56V9h3.56v11.45zM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0z"/>', true),
    email: SVG('<rect x="2" y="4" width="20" height="16" rx="2"/><path d="M22 6l-10 7L2 6"/>'),
    youtube: SVG('<path d="M23.5 6.2a3 3 0 00-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 00.5 6.2 31 31 0 000 12a31 31 0 00.5 5.8 3 3 0 002.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 002.1-2.1A31 31 0 0024 12a31 31 0 00-.5-5.8zM9.6 15.6V8.4l6.3 3.6-6.3 3.6z"/>', true),
    pin: SVG('<path d="M21 10c0 7-9 13-9 13S3 17 3 10a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/>')
  };
  SVG_ICONS.mail = SVG_ICONS.email;
  SVG_ICONS.voidsyntax = SVG_ICONS.youtube;
  const ICONS = {
    instagram: 'IG', twitter: 'X', x: 'X', behance: 'Bē', dribbble: 'Dr', website: '↗'
  };
  /* icon() returns HTML: trusted inline SVG for known platforms, escaped text otherwise */
  const icon = p => {
    const k = String(p || '').toLowerCase().trim();
    return SVG_ICONS[k] || esc(ICONS[k] || String(p || '?').slice(0, 2));
  };
  const label = (s, url) => {
    if (url.startsWith('mailto:')) return url.slice(7);
    try { const u = new URL(url); return (u.host + u.pathname).replace(/^www\./, '').replace(/\/$/, ''); } catch { return s.platform; }
  };

  function timeline(list) {
    return list.map(i => `
      <div class="timeline-item">
        ${i.period ? `<div class="timeline-date">${esc(i.period)}</div>` : ''}
        <div class="timeline-title">${esc(i.title)}</div>
        <div class="timeline-subtitle">${esc(i.place || '')}</div>
        ${i.desc ? `<div class="timeline-desc">${esc(i.desc)}</div>` : ''}
      </div>`).join('');
  }

  function render() {
    const exp = document.getElementById('expList');
    const edu = document.getElementById('eduList');
    /* no experience entries → hide that column and title the section "Education" */
    const expItems = window.siteGet('experience') || [];
    if (exp) exp.innerHTML = timeline(expItems);
    const expCol = exp && exp.closest('.resume-col');
    if (expCol) expCol.hidden = !expItems.length;
    const grid = document.querySelector('.resume-grid');
    if (grid) grid.classList.toggle('single', !expItems.length);
    const title = document.querySelector('#resume .section-title');
    if (title) title.innerHTML = expItems.length ? 'Education &amp; <em>Experience</em>' : 'My <em>Education</em>';
    if (edu) edu.innerHTML = timeline(window.siteGet('education'));

    const links = window.siteGet('social')
      .map(s => ({ ...s, url: window.safeUrl(s.url) }))
      .filter(s => s.url);

    const contact = document.getElementById('contactLinks');
    if (contact) {
      contact.innerHTML = links.map(s => `
        <a href="${esc(s.url)}" class="contact-link"${s.url.startsWith('mailto:') ? '' : ' target="_blank" rel="noopener"'}>
          <span class="contact-link-icon" aria-hidden="true">${icon(s.platform)}</span>
          <span><span class="visually-hidden">${esc(s.platform)}: </span>${esc(label(s, s.url))}</span>
        </a>`).join('') + `
        <div class="contact-link contact-link-static">
          <span class="contact-link-icon" aria-hidden="true">${SVG_ICONS.pin}</span>
          <span>Galle, Sri Lanka · Open to on-site (Colombo) and remote internships</span>
        </div>`;
    }

    const hero = document.getElementById('heroSocials');
    if (hero) {
      hero.innerHTML = links.map(s => `
        <a href="${esc(s.url)}" class="hero-social" aria-label="${esc(s.platform)}"${s.url.startsWith('mailto:') ? '' : ' target="_blank" rel="noopener"'}>${icon(s.platform)}</a>`).join('');
      hero.hidden = !links.length;
    }

    const foot = document.getElementById('footerSocials');
    if (foot) {
      foot.innerHTML = links.map(s => `
        <a href="${esc(s.url)}" class="social-btn" aria-label="${esc(s.platform)}"${s.url.startsWith('mailto:') ? '' : ' target="_blank" rel="noopener"'}>${icon(s.platform)}</a>`).join('');
      foot.hidden = !links.length;
    }
  }

  document.addEventListener('site-data', render);
  render();
})();