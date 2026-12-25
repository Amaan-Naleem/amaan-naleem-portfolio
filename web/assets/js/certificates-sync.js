/* ═══════════════════════════════════
   CERTIFICATES — from Admin → Certificates, listed under Education.
   A picture opens in a box on this page; a PDF opens in a new tab.
   The files come one at a time from /certificate, never with the page.
═══════════════════════════════════ */
(function () {
  const esc = window.escHTML;
  const col = document.getElementById('certs');
  const list = document.getElementById('certList');
  const box = document.getElementById('certBox');
  const img = document.getElementById('certBoxImg');
  if (!col || !list) return;

  let last = null;
  function render() {
    const certs = (window.SITE || {}).certificates || [];
    const key = JSON.stringify(certs);
    if (key === last) return;
    last = key;
    col.hidden = !certs.length;
    list.innerHTML = certs.map(c => {
      const file = c.file ? `certificate?id=${encodeURIComponent(c.id)}&v=${encodeURIComponent(c.v || '')}` : '';
      const verify = window.safeUrl(c.url);
      const name = `<span class="visually-hidden">: ${esc(c.title)}</span>`;
      return `
      <div class="timeline-item">
        ${c.date ? `<div class="timeline-date">${esc(c.date)}</div>` : ''}
        <div class="timeline-title">${esc(c.title)}</div>
        <div class="timeline-subtitle">${esc(c.issuer || '')}</div>
        ${file || verify ? `<p class="cert-links">
          ${file ? `<a href="${esc(file)}" target="_blank" rel="noopener"${c.file === 'image' ? ` data-cert="${esc(c.title)}"` : ''}>View certificate${name}</a>` : ''}
          ${verify ? `<a href="${esc(verify)}" target="_blank" rel="noopener">Verify${name}</a>` : ''}
        </p>` : ''}
      </div>`;
    }).join('');
  }

  list.addEventListener('click', e => {
    const a = e.target.closest('[data-cert]');
    if (!a || !box.showModal || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    document.getElementById('certBoxTitle').textContent = a.dataset.cert;
    img.src = a.href;
    img.alt = a.dataset.cert;
    box.showModal();
  });
  document.getElementById('certBoxClose').addEventListener('click', () => box.close());
  box.addEventListener('click', e => { if (e.target === box) box.close(); });
  box.addEventListener('close', () => img.removeAttribute('src'));

  document.addEventListener('site-data', render);
  render();
})();
