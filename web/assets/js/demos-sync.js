/* ═══════════════════════════════════
   DEMOS — turns what was saved in Admin → Live Demos into the
   demo buttons that projects-sync.js puts on each project.
═══════════════════════════════════ */
window.demoOf = function (p) {
  if (p.demoHidden) return null;
  const url = window.safeUrl(p.demo || p.link);
  const video = window.safeUrl(p.demoVideo);
  return url || video ? { url, video, label: p.demoLabel || 'Live demo' } : null;
};
