/* ============================================================
   amaan. — portfolio admin · frontend-only state engine
   ============================================================ */

const DEFAULT_BIO = "I'm Amaan, a final-year BSc (Hons) Software Engineering undergraduate at Birmingham City University, studying through the Java Institute for Advanced Technology in Sri Lanka.\n\nMost of my work is full-stack Java: Jakarta EE and servlet back ends with JPA/Hibernate and MySQL, JSON APIs, and responsive front ends written in plain HTML, CSS and JavaScript. I also build native Android apps in Java with Firebase.\n\nOutside university I run SŌU MUSC, my own fragrance brand, and built its website. I share what I learn on my programming channel, voidSyntax.";
const DEFAULT_HEADLINE = "Final-year Software Engineering undergraduate building full-stack Java web applications and native Android apps, from the database schema to the interface. Looking for a software engineering internship.";
const DEFAULT_PHOTO = "images/about-portrait.jpg";
const SIDE_PHOTO = "images/profile-side.webp";
const LEGACY_KEY = "grv-admin-data";
const LOCAL_KEY = "grv-admin-fallback";      // used only when the server cannot be reached
const PUBLIC_KEYS = ["settings", "projects", "skills", "social", "education", "experience"];
let localMode = false;
let demoMode = false;                        // read-only demo session (server tells us via /api/admin/live)

/* ---------------- default state (empty — no demo data) ---------------- */
const defaults = () => ({
  projects: [], skills: [], education: [], experience: [], certificates: [], posts: [],
  files: [], categories: [], tags: [], social: [], roadmap: [],
  settings: { name: "Amaan", bio: DEFAULT_BIO, headline: DEFAULT_HEADLINE, photo: "", theme: "light" },
  seo: { title: "Amaan Naleem | Software Engineering Student & Java Developer", desc: "", keys: "" },
  cv: null
});

function uid() {
  return "id-" + Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
}

/* ---------------- server state ---------------- */
let state = defaults();
let loaded = false;                       // never save before a successful load
let live = { stats: { views: 0, visitors: 0, online: 0, messages: 0, unread: 0 }, visitors: [], messages: [], activity: [] };
let liveStr = "";

const HDR = { "Content-Type": "application/json", "X-Requested-With": "XMLHttpRequest" };
function banner(msg, link) {
  const b = document.getElementById("bootBanner");
  if (!b) return;
  b.hidden = false;
  b.innerHTML = esc(msg) + (link ? ` <a href="${link}">${link.indexOf("health") > -1 ? "Check server" : "Sign in"}</a>` : "");
}
function unauthorised() {
  banner("Your admin session is not active.", "Admin-SignIn.html");
  setTimeout(() => location.replace("Admin-SignIn.html"), 1500);
}

/* fetch with a timeout so a slow/hung server never freezes the page */
function xfetch(url, opt = {}, ms = 10000) {
  const c = new AbortController();
  const t = setTimeout(() => c.abort(), ms);
  return fetch(url, { ...opt, signal: c.signal }).finally(() => clearTimeout(t));
}

window.addEventListener("error", e => banner("Script error: " + e.message));

let saveTimer = null;
function save() {                          // debounced
  if (!loaded) return;
  clearTimeout(saveTimer);
  saveTimer = setTimeout(saveNow, 500);
}

async function saveNow() {
  if (!loaded) { toast("Not saved — data has not loaded from the server (see red banner)", "!"); return false; }
  clearTimeout(saveTimer);
  if (localMode) return saveLocal();
  try {
    const r = await xfetch("api/admin/site", { method: "POST", headers: HDR, body: JSON.stringify(state) }, 60000);
    if (r.status === 401) { unauthorised(); return false; }
    if (r.status === 403) {
      const j = await r.json().catch(() => ({}));
      toast(j.message || "Not allowed", "!");
      if (j.demo) { demoMode = true; showDemoBar(); revertFromServer(); }
      return false;
    }
    if (!r.ok) { toast("Save failed (server " + r.status + ") — image too large? Not saved to the database", "!"); return false; }
    let j;
    try { j = await r.json(); } catch { toast("Save failed — bad server response. Not saved to the database", "!"); return false; }
    if (!j.status) { toast(j.message || "Save failed", "!"); return false; }
    /* verify the server really stored it */
    try {
      const v = await xfetch("api/admin/site", { cache: "no-store" }, 30000);
      const sv = await v.json();
      if ((sv.projects || []).length !== state.projects.length) {
        toast("NOT stored in database (projects " + (sv.projects || []).length + "/" + state.projects.length + ") — check GlassFish log", "!");
        return false;
      }
    } catch { toast("Saved, but could not verify with the database", "!"); }
    localStorage.removeItem(LOCAL_KEY);
    try { localStorage.setItem("site-updated", String(Date.now())); } catch {}   // nudge open portfolio tabs
    return true;
  } catch {
    localMode = true;
    banner("Server not reachable — saved in this browser only.", "api/health");
    return saveLocal();
  }
}

function saveLocal() {
  try {
    localStorage.setItem(LOCAL_KEY, JSON.stringify(state));
    const pub = {};
    PUBLIC_KEYS.forEach(k => { pub[k] = state[k]; });
    localStorage.setItem("site-cache", JSON.stringify(pub));
    localStorage.setItem("site-updated", String(Date.now()));
    return true;
  } catch { toast("Browser storage is full or blocked", "!"); return false; }
}

async function act(action, data = {}) {
  if (localMode) return;
  if (demoMode && action === "log") return;          // demo: nothing is written, not even log lines
  try {
    const r = await xfetch("api/admin/action", { method: "POST", headers: HDR, body: JSON.stringify({ action, ...data }) });
    if (r.status === 401) return unauthorised();
    if (r.status === 403) toast("Demo mode is read-only. Nothing was changed.", "!");
  } catch {}
  await refreshLive();
}

/* demo: after a refused save, put the screen back to what the database really holds */
async function revertFromServer() {
  try {
    const r = await xfetch("api/admin/site", { cache: "no-store" }, 20000);
    if (!r.ok) return;
    const data = await r.json();
    state = { ...defaults(), ...data };
    state.settings = { ...defaults().settings, ...(data.settings || {}) };
    state.seo = { ...defaults().seo, ...(data.seo || {}) };
    renderAll();
  } catch {}
}

function showDemoBar() {
  if (document.getElementById("demoBar")) return;
  const bar = document.createElement("div");
  bar.id = "demoBar";
  bar.className = "grv-demo-bar";
  bar.setAttribute("role", "status");
  bar.innerHTML = `<strong>Read-only demo</strong><span>Counts are real · visitor and message details are hidden · changes are not saved</span><a href="index.html">← Back to portfolio</a>`;
  document.body.prepend(bar);
  document.body.classList.add("is-demo");
  const hello = document.querySelector(".grv-hero-title");
  if (hello) hello.innerHTML = `Good <span id="heroDaypart">day</span>, visitor.`;
}

async function refreshLive() {
  try {
    const r = await xfetch("api/admin/live", { cache: "no-store" });
    if (r.status === 401) return unauthorised();
    if (!r.ok) return;
    const txt = await r.text();
    if (txt === liveStr) { tickTimes(); return; }
    liveStr = txt;
    live = JSON.parse(txt);
    if (live.demo && !demoMode) { demoMode = true; showDemoBar(); }
    renderLive();
  } catch {}
}

/* old browser-only data → move real (non-demo) items to the server once */
function migrateLegacy() {
  try {
    const raw = localStorage.getItem(LEGACY_KEY);
    if (!raw) return false;
    const old = JSON.parse(raw), d = defaults();
    const demoProj = ["Luxury fashion e-commerce web app with a premium design system.", "Cinematic canvas-based brand intro with particle systems."];
    const demoNotes = ["Jakarta EE · Hibernate", "Vanilla · DOM · Canvas", "Design systems", "MySQL"];
    d.projects = (old.projects || []).filter(p => !demoProj.includes(p.desc));
    d.skills = (old.skills || []).filter(s => !demoNotes.includes(s.note));
    d.social = (old.social || []).filter(s => !/(github\.com\/amaan|youtube\.com\/@voidsyntax|linkedin\.com\/in\/amaan)$/.test(s.url));
    d.education = (old.education || []).filter(e => e.place !== "Java Institute for Advanced Technology");
    d.experience = old.experience || [];
    d.posts = (old.posts || []).filter(p => p.title !== "Building Outfique's design system");
    d.files = old.files || [];
    d.cv = old.cv || null;
    localStorage.removeItem(LEGACY_KEY);
    Object.assign(state, d);
    return true;
  } catch { return false; }
}

/* ---------------- helpers ---------------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s = "") => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const fmtDate = d => d ? new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "";
const timeAgo = ts => {
  const s = Math.floor((Date.now() - ts) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return Math.floor(s / 60) + "m ago";
  if (s < 86400) return Math.floor(s / 3600) + "h ago";
  return Math.floor(s / 86400) + "d ago";
};

function toast(msg, icon = "✦") {
  const el = document.createElement("div");
  el.className = "grv-toast";
  el.innerHTML = `<span>${icon}</span>${esc(msg)}`;
  $("#toasts").appendChild(el);
  setTimeout(() => { el.classList.add("out"); setTimeout(() => el.remove(), 320); }, 2600);
}

function log(type, msg) {
  return act("log", { type, msg });
}

/* ---------------- navigation ---------------- */
const titles = {
  dashboard: "Dashboard", roadmap: "Learning Roadmap", projects: "Projects", demos: "Live Demos", certificates: "Certificates", skills: "Skills",
  journey: "Experience & Education", posts: "Blog Posts", categories: "Categories & Tags",
  users: "Users", messages: "Messages", files: "File Manager", resume: "Resume / CV",
  social: "Social Links", settings: "Settings", seo: "SEO", activity: "Activity Log", backup: "Backup & Export"
};

function goTo(section) {
  $$(".grv-nav-item").forEach(b => b.classList.toggle("active", b.dataset.section === section));
  $$(".grv-section").forEach(s => s.classList.toggle("active", s.id === "section-" + section));
  $("#topbarTitle").textContent = titles[section] || "Dashboard";
  $("#sidebar").classList.remove("open");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

$$(".grv-nav-item").forEach(b => b.addEventListener("click", () => goTo(b.dataset.section)));
document.addEventListener("click", e => {
  const g = e.target.closest("[data-goto]");
  if (g) goTo(g.dataset.goto);
});
$("#burger").addEventListener("click", () => $("#sidebar").classList.toggle("open"));

/* ---------------- modal engine ---------------- */
const backdrop = $("#modalBackdrop");
let modalSaveHandler = null;

function openModal(title, fields, onSave) {
  $("#modalTitle").textContent = title;
  const body = $("#modalBody");
  body.innerHTML = "";
  fields.forEach(f => {
    const wrap = document.createElement("div");
    wrap.className = "grv-field";
    if (f.type === "image") {
      wrap.innerHTML = `<label>${esc(f.label)}</label>
        <div class="grv-img-preview" id="f-${f.key}-preview">${f.value ? `<img src="${f.value}">` : "Click to choose an image"}</div>
        <input type="file" id="f-${f.key}" accept="image/*" hidden data-value="${esc(f.value || "")}">`;
    } else if (f.type === "file") {
      wrap.innerHTML = `<label>${esc(f.label)}</label>
        <div class="grv-img-preview" id="f-${f.key}-preview"></div>
        <input type="file" id="f-${f.key}" accept="image/png,image/jpeg,image/webp,application/pdf" hidden>`;
    } else if (f.type === "textarea") {
      wrap.innerHTML = `<label>${esc(f.label)}</label><textarea id="f-${f.key}" rows="3">${esc(f.value || "")}</textarea>`;
    } else if (f.type === "select") {
      wrap.innerHTML = `<label>${esc(f.label)}</label><select id="f-${f.key}">${f.options.map(o => `<option ${o === f.value ? "selected" : ""}>${esc(o)}</option>`).join("")}</select>`;
    } else if (f.type === "range") {
      wrap.innerHTML = `<label>${esc(f.label)} — <span id="f-${f.key}-out">${f.value}</span>%</label>
        <input type="range" id="f-${f.key}" min="0" max="100" value="${f.value}">`;
    } else {
      wrap.innerHTML = `<label>${esc(f.label)}</label><input type="${f.type || "text"}" id="f-${f.key}" value="${esc(f.value || "")}" placeholder="${esc(f.placeholder || "")}">`;
    }
    body.appendChild(wrap);
  });

  fields.forEach(f => {
    if (f.type === "image") {
      const input = $("#f-" + f.key), preview = $("#f-" + f.key + "-preview");
      preview.addEventListener("click", () => input.click());
      input.addEventListener("change", async () => {
        const file = input.files[0];
        if (!file) return;
        try {
          /* shrink before storing — raw photos are several MB and make the save fail */
          const data = await resizeImage(file, 1000);
          input.dataset.value = data;
          preview.innerHTML = `<img src="${data}">`;
        } catch { toast("That image could not be read", "!"); }
      });
    }
    if (f.type === "file") {                    // a picture (shrunk) or a small PDF
      const input = $("#f-" + f.key), preview = $("#f-" + f.key + "-preview");
      const show = d => {
        input.dataset.value = d || "";
        preview.innerHTML = !d ? "Click to choose a picture or PDF" : d.startsWith("data:image/") ? `<img src="${d}" alt="">` : "PDF ready. Click to change it";
      };
      show(f.value);
      preview.addEventListener("click", () => input.click());
      input.addEventListener("change", async () => {
        const file = input.files[0];
        if (!file) return;
        try {
          if (file.type !== "application/pdf") return show(await resizeImage(file, 1500));
          if (file.size > 1024 * 1024) return toast("That PDF is over 1 MB. Use a screenshot of it instead", "!");
          const r = new FileReader();
          r.onload = () => show(r.result);
          r.readAsDataURL(file);
        } catch { toast("That file could not be read", "!"); }
      });
    }
    if (f.type === "range") {
      $("#f-" + f.key).addEventListener("input", e => $("#f-" + f.key + "-out").textContent = e.target.value);
    }
  });

  modalSaveHandler = () => {
    const values = {};
    fields.forEach(f => {
      const el = $("#f-" + f.key);
      values[f.key] = f.type === "image" || f.type === "file" ? el.dataset.value : f.type === "range" ? Number(el.value) : el.value.trim();
    });
    onSave(values);
  };
  backdrop.classList.add("open");
  setTimeout(() => { const first = $("#modalBody input, #modalBody textarea"); if (first) first.focus(); }, 250);
}

function closeModal() { backdrop.classList.remove("open"); modalSaveHandler = null; }
$("#modalClose").addEventListener("click", closeModal);
$("#modalCancel").addEventListener("click", closeModal);
$("#modalSave").addEventListener("click", () => { if (modalSaveHandler) modalSaveHandler(); });
backdrop.addEventListener("click", e => { if (e.target === backdrop) closeModal(); });
document.addEventListener("keydown", e => { if (e.key === "Escape") closeModal(); });

/* ============================================================
   RENDERERS
   ============================================================ */

/* ---------------- dashboard ---------------- */
function renderDashboard() {
  const st = live.stats;
  $("#statProjects").textContent = state.projects.length;
  $("#statUsers").textContent = st.visitors.toLocaleString();
  $("#statViews").textContent = st.views.toLocaleString();
  $("#statOnline").textContent = st.online.toLocaleString();

  const h = new Date().getHours();
  $("#heroDaypart").textContent = h < 12 ? "morning" : h < 17 ? "afternoon" : "evening";
  $("#heroSub").textContent = `${state.projects.length} projects · ${st.unread} unread messages · ${st.online} online now`;

  $("#dashActivity").innerHTML = live.activity.slice(0, 5).map(a =>
    `<li><span class="grv-act-dot ${esc(a.type)}"></span><div>${esc(a.msg)}<time data-ts="${a.ts}">${timeAgo(a.ts)}</time></div></li>`
  ).join("") || `<li><span class="grv-act-dot"></span><div>No activity yet — it appears here as people use your portfolio.</div></li>`;

  const pct = roadmapPct();
  $("#dashRoadmapFill").style.width = pct + "%";
  $("#dashRoadmapText").textContent = pct + "% complete";
  $("#dashRoadmapNext").innerHTML = !state.roadmap.length ? "<li>No steps yet — add your first roadmap step.</li>"
    : state.roadmap.filter(s => s.status !== "Completed").slice(0, 3).map(s => `<li>${esc(s.title)}</li>`).join("") || "<li>All steps completed 🎉</li>";

  $("#msgBadge").textContent = st.unread || "";
}

function renderLive() {
  renderDashboard(); renderUsers(); renderMessages(); renderActivity(); renderBackup();
}

/* keep "x min ago" labels fresh between polls */
function tickTimes() { $$("time[data-ts]").forEach(el => { el.textContent = timeAgo(Number(el.dataset.ts)); }); }

/* ---------------- roadmap ---------------- */
let roadmapFilter = "all";
let roadmapTrack = "all";
const TRACKS = ["Web", "Android", "Backend", "Other"];
const TRACK_LABEL = { Web: "Web", Android: "Android", Backend: "Backend / Java", Other: "Other" };
const trackOf = s => TRACKS.includes(s.track) ? s.track : "Other";
const pctOf = list => list.length ? Math.round(list.filter(s => s.status === "Completed").length / list.length * 100) : 0;
const roadmapPct = () => pctOf(state.roadmap);

function renderRoadmap() {
  const inTrack = state.roadmap.filter(s => roadmapTrack === "all" || trackOf(s) === roadmapTrack);
  const done = inTrack.filter(s => s.status === "Completed").length;
  $("#roadmapFill").style.width = pctOf(inTrack) + "%";
  $("#roadmapText").textContent = `${done} of ${inTrack.length} steps completed · ${pctOf(inTrack)}%`;

  const list = inTrack
    .filter(s => roadmapFilter === "all" || s.status === roadmapFilter)
    .sort((a, b) => a.step - b.step);

  const tracks = roadmapTrack === "all" ? TRACKS : [roadmapTrack];
  const html = tracks.map(t => {
    const steps = list.filter(s => trackOf(s) === t);
    if (roadmapTrack === "all" && !steps.length) return "";
    const all = state.roadmap.filter(s => trackOf(s) === t);
    return `<div class="grv-track-head">${TRACK_LABEL[t]} <small>${all.filter(s => s.status === "Completed").length}/${all.length} · ${pctOf(all)}%</small></div>`
      + (steps.length ? steps.map(stepCard).join("") : `<p class="grv-roadmap-empty">No steps here yet.</p>`);
  }).join("");
  $("#roadmapGrid").innerHTML = html || `<p class="grv-roadmap-empty">No steps yet — click “+ Add step”.</p>`;
}

function stepCard(s) {
  return `
    <div class="grv-step-card ${s.status === "Completed" ? "done" : ""}" data-id="${s.id}">
      <div class="grv-step-top">
        <span class="grv-step-num">STEP ${String(s.step).padStart(2, "0")}</span>
        <div class="grv-card-actions">
          <button class="grv-icon-btn" data-act="edit-step" title="Edit">✎</button>
          <button class="grv-icon-btn" data-act="del-step" title="Delete">✕</button>
        </div>
      </div>
      <h5>${esc(s.title)}</h5>
      <p>${esc(s.desc) || "No description yet."}</p>
      <div class="grv-step-meta">
        <span class="grv-pill status-${s.status.replace(" ", ".")}">${s.status}</span>
        <span class="grv-pill cat-${s.category}">${s.category}</span>
        ${s.priority && s.priority !== "Normal" ? `<span class="grv-pill prio-${s.priority}">${s.priority}</span>` : ""}
      </div>
      <div class="grv-step-foot">
        <label class="grv-check"><input type="checkbox" data-act="toggle-step" ${s.status === "Completed" ? "checked" : ""}> Completed</label>
        <span class="grv-step-date">${s.completedAt ? "✓ " + fmtDate(s.completedAt) : ""}</span>
      </div>
    </div>
  `;
}

$("#roadmapTracks").addEventListener("click", e => {
  const chip = e.target.closest(".grv-chip");
  if (!chip) return;
  roadmapTrack = chip.dataset.track;
  $$("#roadmapTracks .grv-chip").forEach(c => c.classList.toggle("active", c === chip));
  renderRoadmap();
});

$("#roadmapFilters").addEventListener("click", e => {
  const chip = e.target.closest(".grv-chip");
  if (!chip) return;
  roadmapFilter = chip.dataset.filter;
  $$("#roadmapFilters .grv-chip").forEach(c => c.classList.toggle("active", c === chip));
  renderRoadmap();
});

$("#roadmapGrid").addEventListener("click", e => {
  const card = e.target.closest(".grv-step-card");
  if (!card) return;
  const step = state.roadmap.find(s => s.id === card.dataset.id);
  const act = e.target.closest("[data-act]")?.dataset.act;

  if (act === "toggle-step") {
    const checked = e.target.checked;
    step.status = checked ? "Completed" : "In Progress";
    step.completedAt = checked ? new Date().toISOString().slice(0, 10) : "";
    save(); renderRoadmap(); renderDashboard();
    log(checked ? "edit" : "edit", `Marked "${step.title}" as ${step.status}`);
  } else if (act === "del-step") {
    state.roadmap = state.roadmap.filter(s => s.id !== step.id);
    save(); renderRoadmap(); renderDashboard();
    log("delete", `Deleted roadmap step "${step.title}"`);
    toast("Step removed", "✕");
  } else if (act === "edit-step") {
    stepModal(step);
  }
});

function stepModal(step) {
  const isNew = !step;
  const curTrack = step ? trackOf(step) : (roadmapTrack === "all" ? "Web" : roadmapTrack);
  const sameTrack = state.roadmap.filter(s => trackOf(s) === curTrack);
  const nextNum = sameTrack.length ? Math.max(...sameTrack.map(s => Number(s.step) || 0)) + 1 : 1;
  openModal(isNew ? "Add roadmap step" : "Edit step", [
    { key: "track", label: "Track", type: "select", options: TRACKS, value: curTrack },
    { key: "step", label: "Step number", type: "number", value: isNew ? nextNum : step.step },
    { key: "title", label: "Title", value: step?.title || "" },
    { key: "desc", label: "Description", type: "textarea", value: step?.desc || "" },
    { key: "status", label: "Status", type: "select", options: ["Not Started", "In Progress", "Completed"], value: step?.status || "Not Started" },
    { key: "category", label: "Category", type: "select", options: ["Beginner", "Intermediate", "Advanced"], value: step?.category || "Beginner" },
    { key: "priority", label: "Priority", type: "select", options: ["Normal", "High"], value: step?.priority || "Normal" },
    { key: "completedAt", label: "Completion date (optional)", type: "date", value: step?.completedAt || "" }
  ], v => {
    if (!v.title) return toast("Title is required", "!");
    if (v.status === "Completed" && !v.completedAt) v.completedAt = new Date().toISOString().slice(0, 10);
    if (isNew) {
      state.roadmap.push({ id: uid(), ...v, step: Number(v.step) || nextNum });
      log("add", `Added roadmap step "${v.title}"`);
      toast("Step added");
    } else {
      Object.assign(step, v, { step: Number(v.step) });
      log("edit", `Updated roadmap step "${v.title}"`);
      toast("Step updated");
    }
    save(); renderRoadmap(); renderDashboard(); closeModal();
  });
}
$("#addStepBtn").addEventListener("click", () => stepModal(null));

/* ---------------- projects ---------------- */
function renderProjects() {
  renderDemos();
  const grid = $("#projectGrid");
  grid.innerHTML = state.projects.map(p => `
    <div class="grv-project-card" data-id="${p.id}">
      <div class="grv-project-img">${p.img ? `<img src="${p.img}" alt="">` : esc(p.title[0] || "•")}</div>
      <div class="grv-project-body">
        <h5>${esc(p.title)}</h5>
        <p>${esc(p.desc)}</p>
        <div class="grv-project-tags">
          ${p.category ? `<span class="grv-pill">${esc(p.category)}</span>` : ""}
          ${(p.tags || []).map(t => `<span class="grv-pill">${esc(t)}</span>`).join("")}
        </div>
        <div class="grv-project-foot">
          <span class="grv-project-links">
            ${p.github ? `<a href="${esc(p.github)}" target="_blank" rel="noopener">GitHub ↗</a>` : ""}
            ${(p.demo || p.link) ? `<a href="${esc(p.demo || p.link)}" target="_blank" rel="noopener">Live Demo ↗</a>` : ""}
          </span>
          <div class="grv-card-actions">
            <button class="grv-icon-btn" data-act="edit" title="Edit">✎</button>
            <button class="grv-icon-btn" data-act="del" title="Delete">✕</button>
          </div>
        </div>
      </div>
    </div>
  `).join("");
  $("#projectEmpty").classList.toggle("show", !state.projects.length);
}

$("#projectGrid").addEventListener("click", e => {
  const card = e.target.closest(".grv-project-card");
  const act = e.target.closest("[data-act]")?.dataset.act;
  if (!card || !act) return;
  const proj = state.projects.find(p => p.id === card.dataset.id);
  if (act === "del") {
    state.projects = state.projects.filter(p => p.id !== proj.id);
    save(); renderProjects(); renderDashboard();
    log("delete", `Deleted project "${proj.title}"`);
    toast("Project deleted", "✕");
  } else {
    projectModal(proj);
  }
});

function projectModal(proj) {
  const isNew = !proj;
  openModal(isNew ? "New project" : "Edit project", [
    { key: "img", label: "Cover image", type: "image", value: proj?.img || "" },
    { key: "title", label: "Title", value: proj?.title || "" },
    { key: "desc", label: "Description", type: "textarea", value: proj?.desc || "" },
    { key: "highlights", label: "Key features (one per line)", type: "textarea", value: (Array.isArray(proj?.highlights) ? proj.highlights : []).join("\n") },
    { key: "github", label: "GitHub link", value: proj?.github || "", placeholder: "https://github.com/..." },
    { key: "demo", label: "Live demo link", value: proj?.demo || proj?.link || "", placeholder: "https://" },
    { key: "category", label: "Category", type: "select", options: ["", ...state.categories], value: proj?.category || "" },
    { key: "tags", label: "Tags / technologies (comma separated)", value: (proj?.tags || []).join(", ") },
    { key: "icon", label: "Icon (emoji, used when no image)", value: proj?.icon || "", placeholder: "🌿" },
    { key: "featured", label: "Featured on homepage", type: "select", options: ["No", "Yes"], value: proj?.featured ? "Yes" : "No" }
  ], v => {
    if (!v.title) return toast("Title is required", "!");
    const data = { ...v, featured: v.featured === "Yes", demo: webUrl(v.demo), link: "", tags: v.tags.split(",").map(t => t.trim()).filter(Boolean), highlights: String(v.highlights || "").split("\n").map(t => t.trim()).filter(Boolean) };
    if (isNew) {
      state.projects.unshift({ id: uid(), ...data });
      log("add", `Added project "${v.title}"`);
      toast("Project added");
    } else {
      Object.assign(proj, data);
      log("edit", `Updated project "${v.title}"`);
      toast("Project updated");
    }
    save(); renderProjects(); renderDashboard(); closeModal();
  });
}
$("#addProjectBtn").addEventListener("click", () => projectModal(null));

/* ---------------- certificates ---------------- */
function renderCertificates() {
  $("#certList").innerHTML = state.certificates.map(c => `
    <li data-id="${esc(c.id)}">
      <div class="grv-skill-name">${esc(c.title)}<small>${esc([c.issuer, c.date].filter(Boolean).join(" · "))}</small></div>
      <div class="grv-skill-cat">${!c.data ? "No file" : c.data.startsWith("data:application/pdf") ? "PDF" : "Picture"}</div>
      <div class="grv-skill-right">
        <button class="grv-icon-btn" data-act="up" title="Move up" aria-label="Move ${esc(c.title)} up">↑</button>
        <button class="grv-icon-btn" data-act="edit" title="Edit" aria-label="Edit ${esc(c.title)}">✎</button>
        <button class="grv-icon-btn" data-act="del" title="Delete" aria-label="Delete ${esc(c.title)}">✕</button>
      </div>
    </li>`).join("") || `<li style="border:none;color:var(--grv-ink-soft)">No certificates yet. Press "+ Add certificate".</li>`;
}

$("#certList").addEventListener("click", e => {
  const li = e.target.closest("li[data-id]");
  const act = e.target.closest("[data-act]")?.dataset.act;
  if (!li || !act) return;
  const i = state.certificates.findIndex(c => c.id === li.dataset.id), cert = state.certificates[i];
  if (act === "edit") return certModal(cert);
  if (act === "up") {
    if (i === 0) return;
    state.certificates.splice(i - 1, 0, state.certificates.splice(i, 1)[0]);
  } else {
    state.certificates.splice(i, 1);
    log("delete", `Deleted certificate "${cert.title}"`);
    toast("Certificate removed", "✕");
  }
  save(); renderCertificates();
});

function certModal(cert) {
  openModal(cert ? "Edit certificate" : "Add certificate", [
    { key: "title", label: "Certificate name", value: cert?.title || "" },
    { key: "issuer", label: "Issued by", value: cert?.issuer || "" },
    { key: "date", label: "Date", value: cert?.date || "", placeholder: "Aug 2026" },
    { key: "data", label: "Picture or PDF (public, so cover ID numbers first)", type: "file", value: cert?.data || "" },
    { key: "url", label: "Verify link (optional)", value: cert?.url || "", placeholder: "https://" }
  ], v => {
    if (!v.title) return toast("Certificate name is required", "!");
    v.url = webUrl(v.url);
    if (cert) Object.assign(cert, v); else state.certificates.push({ id: uid(), ...v });
    log(cert ? "edit" : "add", `${cert ? "Updated" : "Added"} certificate "${v.title}"`);
    toast(cert ? "Certificate updated" : "Certificate added");
    save(); renderCertificates(); closeModal();
  });
}
$("#addCertBtn").addEventListener("click", () => certModal(null));

/* ---------------- live demos ----------------
   Stored on the project itself (demo, demoLabel, demoNote, demoVideo, demoHidden),
   so the project and its demo can never get out of step. */
function webUrl(u) {                       // "shop.onrender.com" → "https://shop.onrender.com"
  u = String(u || "").trim();
  return !u || /^https?:\/\//i.test(u) ? u : "https://" + u.replace(/^\/+/, "");
}
const hasDemo = p => !!(p.demo || p.link || p.demoVideo);

function renderDemos() {
  $("#demoList").innerHTML = state.projects.filter(hasDemo).map(p => {
    const url = webUrl(p.demo || p.link || p.demoVideo);
    return `
    <li data-id="${esc(p.id)}">
      <div class="grv-skill-name${p.demoHidden ? " is-off" : ""}">${esc(p.title)}<small><a href="${esc(url)}" target="_blank" rel="noopener">${esc(url)}</a></small></div>
      <div class="grv-skill-cat">${p.demoHidden ? "Hidden" : esc(p.demoLabel || "Live demo")}</div>
      <div class="grv-skill-right">
        <button class="grv-icon-btn" data-act="edit" title="Edit demo" aria-label="Edit ${esc(p.title)} demo">✎</button>
        <button class="grv-icon-btn" data-act="del" title="Remove demo" aria-label="Remove ${esc(p.title)} demo">✕</button>
      </div>
    </li>`;
  }).join("") || `<li style="border:none;color:var(--grv-ink-soft)">No demos yet. Press "+ Add demo".</li>`;
}

$("#demoList").addEventListener("click", e => {
  const li = e.target.closest("li[data-id]");
  const act = e.target.closest("[data-act]")?.dataset.act;
  if (!li || !act) return;
  const proj = state.projects.find(p => p.id === li.dataset.id);
  if (act === "edit") return demoModal(proj);
  Object.assign(proj, { demo: "", link: "", demoLabel: "", demoNote: "", demoVideo: "", demoHidden: false });
  save(); renderProjects();
  log("delete", `Removed the demo of "${proj.title}"`);
  toast("Demo removed", "✕");
});

function demoModal(proj) {
  const free = state.projects.filter(p => !hasDemo(p));
  if (!proj && !free.length) return toast(state.projects.length ? "Every project already has a demo" : "Add a project first", "!");
  openModal(proj ? `Edit demo: ${proj.title}` : "Add demo", [
    ...(proj ? [] : [{ key: "project", label: "Project", type: "select", options: free.map(p => p.title), value: free[0].title }]),
    { key: "demo", label: "Demo link (website, or APK download page)", value: proj?.demo || proj?.link || "", placeholder: "https://" },
    { key: "demoLabel", label: "Button text", value: proj?.demoLabel || "Live demo", placeholder: "Live demo" },
    { key: "demoVideo", label: "Video link (optional)", value: proj?.demoVideo || "", placeholder: "https://youtu.be/..." },
    { key: "show", label: "Show on portfolio", type: "select", options: ["Yes", "No"], value: proj?.demoHidden ? "No" : "Yes" }
  ], v => {
    const target = proj || free.find(p => p.title === v.project);
    const demo = webUrl(v.demo), demoVideo = webUrl(v.demoVideo);
    if (!demo && !demoVideo) return toast("Add a demo link or a video link", "!");
    for (const u of [demo, demoVideo]) {
      if (u) { try { new URL(u); } catch { return toast("That link is not valid", "!"); } }
    }
    Object.assign(target, { demo, link: "", demoLabel: v.demoLabel, demoVideo, demoHidden: v.show === "No" });
    log(proj ? "edit" : "add", `${proj ? "Updated" : "Added"} the demo of "${target.title}"`);
    toast(proj ? "Demo updated" : "Demo added");
    save(); renderProjects(); closeModal();
  });
}
$("#addDemoBtn").addEventListener("click", () => demoModal(null));

/* ---------------- skills ---------------- */
function renderSkills() {
  const sorted = [...state.skills].sort((a, b) => (Number(a.order) || 1e9) - (Number(b.order) || 1e9));
  $("#skillList").innerHTML = sorted.map(s => `
    <li data-id="${s.id}">
      <div class="grv-skill-name">${esc(s.name)}<small>${esc(s.note || "")}</small></div>
      <div class="grv-skill-cat">${esc(s.category || "Other")}</div>
      <div class="grv-skill-right">
        <span class="grv-skill-bar-pct">#${esc(String(s.order ?? "—"))}</span>
        <button class="grv-icon-btn" data-act="edit" title="Edit">✎</button>
        <button class="grv-icon-btn" data-act="del" title="Delete">✕</button>
      </div>
    </li>
  `).join("") || `<li style="border:none;color:var(--grv-ink-soft)">No skills yet.</li>`;
}

$("#skillList").addEventListener("click", e => {
  const li = e.target.closest("li[data-id]");
  const act = e.target.closest("[data-act]")?.dataset.act;
  if (!li || !act) return;
  const skill = state.skills.find(s => s.id === li.dataset.id);
  if (act === "del") {
    state.skills = state.skills.filter(s => s.id !== skill.id);
    save(); renderSkills();
    log("delete", `Deleted skill "${skill.name}"`);
    toast("Skill removed", "✕");
  } else skillModal(skill);
});

function skillModal(skill) {
  const isNew = !skill;
  const nextOrder = state.skills.length ? Math.max(...state.skills.map(s => Number(s.order) || 0)) + 1 : 1;
  openModal(isNew ? "Add skill" : "Edit skill", [
    { key: "name", label: "Skill name", value: skill?.name || "" },
    { key: "category", label: "Category (optional)", value: skill?.category || "", placeholder: "Frontend, Backend, Tools…" },
    { key: "order", label: "Display order (optional)", type: "number", value: skill?.order ?? nextOrder },
    { key: "note", label: "Note (optional)", value: skill?.note || "" }
  ], v => {
    if (!v.name) return toast("Name is required", "!");
    v.order = v.order === "" ? nextOrder : Number(v.order);
    if (isNew) {
      state.skills.push({ id: uid(), ...v });
      log("add", `Added skill "${v.name}"`);
      toast("Skill added");
    } else {
      Object.assign(skill, v);
      log("edit", `Updated skill "${v.name}"`);
      toast("Skill updated");
    }
    save(); renderSkills(); closeModal();
  });
}
$("#addSkillBtn").addEventListener("click", () => skillModal(null));

/* ---------------- experience & education ---------------- */
function renderJourney() {
  const tpl = item => `
    <li data-id="${item.id}" data-kind="${item.kind}">
      <strong>${esc(item.title)}</strong>
      <em>${esc(item.place)}</em>
      <small>${esc(item.period)}</small>
      <div class="grv-tl-actions">
        <button class="grv-icon-btn" data-act="edit">✎</button>
        <button class="grv-icon-btn" data-act="del">✕</button>
      </div>
    </li>`;
  $("#eduList").innerHTML = state.education.map(tpl).join("") || `<li style="border:none;color:var(--grv-ink-soft)">No entries.</li>`;
  $("#expList").innerHTML = state.experience.map(tpl).join("") || `<li style="border:none;color:var(--grv-ink-soft)">No entries yet.</li>`;
}

function journeyClick(e) {
  const li = e.target.closest("li[data-id]");
  const act = e.target.closest("[data-act]")?.dataset.act;
  if (!li || !act) return;
  const kind = li.dataset.kind;
  const arr = kind === "edu" ? state.education : state.experience;
  const item = arr.find(i => i.id === li.dataset.id);
  if (act === "del") {
    if (kind === "edu") state.education = arr.filter(i => i.id !== item.id);
    else state.experience = arr.filter(i => i.id !== item.id);
    save(); renderJourney();
    log("delete", `Deleted ${kind === "edu" ? "education" : "experience"} "${item.title}"`);
    toast("Entry removed", "✕");
  } else journeyModal(item, kind);
}
$("#eduList").addEventListener("click", journeyClick);
$("#expList").addEventListener("click", journeyClick);

function journeyModal(item, kind) {
  const isNew = !item;
  const label = kind === "edu" ? "education" : "experience";
  openModal(isNew ? `Add ${label}` : `Edit ${label}`, [
    { key: "title", label: kind === "edu" ? "Qualification" : "Role", value: item?.title || "" },
    { key: "place", label: kind === "edu" ? "Institution" : "Company", value: item?.place || "" },
    { key: "period", label: "Period", value: item?.period || "", placeholder: "2025 — Present" }
  ], v => {
    if (!v.title) return toast("Title is required", "!");
    if (isNew) {
      (kind === "edu" ? state.education : state.experience).push({ id: uid(), ...v, kind });
      log("add", `Added ${label} "${v.title}"`);
      toast("Entry added");
    } else {
      Object.assign(item, v);
      log("edit", `Updated ${label} "${v.title}"`);
      toast("Entry updated");
    }
    save(); renderJourney(); closeModal();
  });
}
$("#addEduBtn").addEventListener("click", () => journeyModal(null, "edu"));
$("#addExpBtn").addEventListener("click", () => journeyModal(null, "exp"));

/* ---------------- posts ---------------- */
function renderPosts() {
  $("#postList").innerHTML = state.posts.map(p => `
    <div class="grv-post-item" data-id="${p.id}">
      <div>
        <h5>${esc(p.title)}</h5>
        <p>${esc(p.excerpt)} · ${fmtDate(p.date)}</p>
      </div>
      <span class="grv-post-status ${p.status}">${p.status}</span>
      <div class="grv-card-actions">
        <button class="grv-icon-btn" data-act="edit">✎</button>
        <button class="grv-icon-btn" data-act="del">✕</button>
      </div>
    </div>
  `).join("") || `<div class="grv-empty show"><p class="grv-empty-mark">✍</p><p>No posts yet. Write your first article.</p></div>`;
}

$("#postList").addEventListener("click", e => {
  const item = e.target.closest(".grv-post-item");
  const act = e.target.closest("[data-act]")?.dataset.act;
  if (!item || !act) return;
  const post = state.posts.find(p => p.id === item.dataset.id);
  if (act === "del") {
    state.posts = state.posts.filter(p => p.id !== post.id);
    save(); renderPosts();
    log("delete", `Deleted post "${post.title}"`);
    toast("Post deleted", "✕");
  } else postModal(post);
});

function postModal(post) {
  const isNew = !post;
  openModal(isNew ? "New post" : "Edit post", [
    { key: "title", label: "Title", value: post?.title || "" },
    { key: "excerpt", label: "Excerpt", type: "textarea", value: post?.excerpt || "" },
    { key: "status", label: "Status", type: "select", options: ["draft", "published"], value: post?.status || "draft" }
  ], v => {
    if (!v.title) return toast("Title is required", "!");
    if (isNew) {
      state.posts.unshift({ id: uid(), ...v, date: new Date().toISOString().slice(0, 10) });
      log("add", `Created post "${v.title}"`);
      toast("Post created");
    } else {
      Object.assign(post, v);
      log("edit", `Updated post "${v.title}"`);
      toast("Post updated");
    }
    save(); renderPosts(); closeModal();
  });
}
$("#addPostBtn").addEventListener("click", () => postModal(null));

/* ---------------- categories & tags ---------------- */
function renderTaxonomy() {
  $("#catCloud").innerHTML = state.categories.map(c =>
    `<span class="grv-chip">${esc(c)} <b data-cat="${esc(c)}" title="Remove">✕</b></span>`).join("") || `<small class="grv-hint">No categories yet.</small>`;
  $("#tagCloud").innerHTML = state.tags.map(t =>
    `<span class="grv-chip">${esc(t)} <b data-tag="${esc(t)}" title="Remove">✕</b></span>`).join("") || `<small class="grv-hint">No tags yet.</small>`;
}

$("#addCatBtn").addEventListener("click", () => {
  const v = $("#catInput").value.trim();
  if (!v) return;
  if (!state.categories.includes(v)) {
    state.categories.push(v);
    save(); renderTaxonomy();
    log("add", `Added category "${v}"`);
    toast("Category added");
  }
  $("#catInput").value = "";
});
$("#addTagBtn").addEventListener("click", () => {
  const v = $("#tagInput").value.trim();
  if (!v) return;
  if (!state.tags.includes(v)) {
    state.tags.push(v);
    save(); renderTaxonomy();
    log("add", `Added tag "${v}"`);
    toast("Tag added");
  }
  $("#tagInput").value = "";
});
$("#catInput").addEventListener("keydown", e => { if (e.key === "Enter") $("#addCatBtn").click(); });
$("#tagInput").addEventListener("keydown", e => { if (e.key === "Enter") $("#addTagBtn").click(); });

$("#catCloud").addEventListener("click", e => {
  const c = e.target.dataset.cat;
  if (!c) return;
  state.categories = state.categories.filter(x => x !== c);
  save(); renderTaxonomy();
  log("delete", `Removed category "${c}"`);
});
$("#tagCloud").addEventListener("click", e => {
  const t = e.target.dataset.tag;
  if (!t) return;
  state.tags = state.tags.filter(x => x !== t);
  save(); renderTaxonomy();
  log("delete", `Removed tag "${t}"`);
});

/* ---------------- users (real visitors) ---------------- */
function renderUsers() {
  $("#userTable").innerHTML = live.visitors.map(u => `
    <tr data-id="${u.id}">
      <td><span class="grv-user-cell"><span class="grv-avatar">${esc((u.name.match(/[A-Za-z0-9#]/g) || ["?"]).slice(0, 2).join("").toUpperCase())}</span>
        <span>${esc(u.name)}${u.online ? `<em class="grv-online"><i></i>online</em>` : ""}</span></span></td>
      <td>${esc(u.email) || "<span class='grv-muted'>—</span>"}</td>
      <td>${esc(u.device)} · ${esc(u.browser)}${u.timezone ? `<small class="grv-sub">${esc(u.timezone)}</small>` : ""}</td>
      <td>${u.visits}</td>
      <td>${u.online ? "now" : timeAgo(u.lastSeen)}<small class="grv-sub">since ${fmtDate(u.firstSeen)}</small></td>
      <td><button class="grv-icon-btn" data-act="del" title="Remove">✕</button></td>
    </tr>
  `).join("") || `<tr><td colspan="6" style="color:var(--grv-ink-soft)">No visitors yet — they appear here the moment someone opens your portfolio.</td></tr>`;
}

$("#userTable").addEventListener("click", e => {
  if (e.target.closest("[data-act]")?.dataset.act !== "del") return;
  const tr = e.target.closest("tr[data-id]");
  const user = live.visitors.find(u => String(u.id) === tr.dataset.id);
  if (!user || !confirm(`Remove ${user.name} from the list?`)) return;
  act("visitor-delete", { id: user.id });
  toast("Visitor removed", "✕");
});

/* ---------------- messages ---------------- */
function renderMessages() {
  $("#msgList").innerHTML = live.messages.map(m => `
    <div class="grv-msg-item ${m.read ? "read" : ""}" data-id="${m.id}">
      <div class="grv-msg-top">
        <strong>${esc(m.from)}</strong>
        <small>${esc(m.email)} · ${fmtDate(m.ts)} ${new Date(m.ts).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</small>
        <div class="grv-card-actions">
          <button class="grv-icon-btn" data-act="read" title="${m.read ? "Mark unread" : "Mark read"}">${m.read ? "◌" : "✓"}</button>
          <button class="grv-icon-btn" data-act="del" title="Delete">✕</button>
        </div>
      </div>
      ${m.subject ? `<p class="grv-msg-subject">${esc(m.subject)}</p>` : ""}
      <p>${esc(m.body)}</p>
    </div>
  `).join("") || `<div class="grv-empty show"><p class="grv-empty-mark">✉</p><p>Inbox is empty. Messages sent from your portfolio's contact form land here.</p></div>`;
}

$("#msgList").addEventListener("click", e => {
  const item = e.target.closest(".grv-msg-item");
  const btn = e.target.closest("[data-act]");
  if (!item || !btn) return;
  const msg = live.messages.find(m => String(m.id) === item.dataset.id);
  if (!msg) return;
  if (btn.dataset.act === "del") {
    act("msg-delete", { id: msg.id });
    toast("Message deleted", "✕");
  } else {
    act(msg.read ? "msg-unread" : "msg-read", { id: msg.id });
  }
});

/* ---------------- files ---------------- */
function renderFiles() {
  $("#fileGrid").innerHTML = state.files.map(f => `
    <div class="grv-file-item" data-id="${f.id}">
      <img src="${f.data}" alt="">
      <div class="grv-file-info">
        <small title="${esc(f.name)}">${esc(f.name)}</small>
        <button class="grv-icon-btn" data-act="del" title="Remove">✕</button>
      </div>
    </div>
  `).join("");
}

$("#fileInput").addEventListener("change", e => {
  [...e.target.files].forEach(file => {
    const r = new FileReader();
    r.onload = () => {
      state.files.unshift({ id: uid(), name: file.name, data: r.result });
      save(); renderFiles();
    };
    r.readAsDataURL(file);
  });
  log("add", `Added ${e.target.files.length} file(s) to manager`);
  toast("Files added");
  e.target.value = "";
});

$("#fileGrid").addEventListener("click", e => {
  if (e.target.closest("[data-act]")?.dataset.act !== "del") return;
  const item = e.target.closest(".grv-file-item");
  const f = state.files.find(x => x.id === item.dataset.id);
  state.files = state.files.filter(x => x.id !== f.id);
  save(); renderFiles();
  log("delete", `Removed file "${f.name}"`);
});

/* ---------------- resume ---------------- */
function renderCV() {
  const info = $("#cvInfo");
  if (state.cv) {
    info.hidden = false;
    $("#cvName").textContent = state.cv.name;
    $("#cvMeta").textContent = `${(state.cv.size / 1024).toFixed(1)} KB · added ${fmtDate(state.cv.added)}`;
    $("#cvDownload").href = state.cv.data;
    $("#cvDownload").download = state.cv.name;
  } else info.hidden = true;
}

$("#cvInput").addEventListener("change", e => {
  const file = e.target.files[0];
  if (!file) return;
  const r = new FileReader();
  r.onload = () => {
    state.cv = { name: file.name, size: file.size, data: r.result, added: new Date().toISOString() };
    save(); renderCV();
    log("add", `Uploaded CV "${file.name}"`);
    toast("CV uploaded");
  };
  r.readAsDataURL(file);
  e.target.value = "";
});

$("#cvRemove").addEventListener("click", () => {
  log("delete", `Removed CV "${state.cv?.name}"`);
  state.cv = null;
  save(); renderCV();
  toast("CV removed", "✕");
});

/* ---------------- social ---------------- */
function renderSocial() {
  $("#socialList").innerHTML = state.social.map(s => `
    <li data-id="${s.id}">
      <span class="grv-social-ico">${esc(s.platform.slice(0, 2).toUpperCase())}</span>
      <div>
        <strong>${esc(s.platform)}</strong>
        <a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.url)}</a>
      </div>
      <div class="grv-card-actions">
        <button class="grv-icon-btn" data-act="edit">✎</button>
        <button class="grv-icon-btn" data-act="del">✕</button>
      </div>
    </li>
  `).join("") || `<li style="border:none;color:var(--grv-ink-soft)">No links yet.</li>`;
}

$("#socialList").addEventListener("click", e => {
  const li = e.target.closest("li[data-id]");
  const act = e.target.closest("[data-act]")?.dataset.act;
  if (!li || !act) return;
  const link = state.social.find(s => s.id === li.dataset.id);
  if (act === "del") {
    state.social = state.social.filter(s => s.id !== link.id);
    save(); renderSocial();
    log("delete", `Removed ${link.platform} link`);
    toast("Link removed", "✕");
  } else socialModal(link);
});

function socialModal(link) {
  const isNew = !link;
  openModal(isNew ? "Add social link" : "Edit social link", [
    { key: "platform", label: "Platform", value: link?.platform || "", placeholder: "GitHub" },
    { key: "url", label: "URL", value: link?.url || "", placeholder: "https://" }
  ], v => {
    if (!v.platform || !v.url) return toast("Both fields are required", "!");
    if (isNew) {
      state.social.push({ id: uid(), ...v });
      log("add", `Added ${v.platform} link`);
      toast("Link added");
    } else {
      Object.assign(link, v);
      log("edit", `Updated ${v.platform} link`);
      toast("Link updated");
    }
    save(); renderSocial(); closeModal();
  });
}
$("#addSocialBtn").addEventListener("click", () => socialModal(null));

/* ---------------- settings ---------------- */
let pendingPhoto = null;   // null = unchanged · "" = reset to default · string = new image

function renderSettings() {
  $("#setName").value = state.settings.name;
  $("#setBio").value = state.settings.bio;
  $("#setHeadline").value = state.settings.headline;
  const photo = pendingPhoto !== null ? pendingPhoto : state.settings.photo;
  $("#photoPreview").src = photo || DEFAULT_PHOTO;
  $$("#themeSeg button").forEach(b => b.classList.toggle("active", b.dataset.theme === state.settings.theme));
  document.body.dataset.theme = state.settings.theme;
  $("#sideName").textContent = state.settings.name;
  $("#sideAvatar").src = state.settings.photo || SIDE_PHOTO;
}

$("#themeSeg").addEventListener("click", e => {
  const b = e.target.closest("button[data-theme]");
  if (!b) return;
  state.settings.theme = b.dataset.theme;
  renderSettings();
});

function resizeImage(file, max) {
  return new Promise((resolve, reject) => {
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      const g = c.getContext("2d");
      g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height);
      g.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL("image/jpeg", 0.86));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(); };
    img.src = url;
  });
}

$("#photoBtn").addEventListener("click", () => $("#photoInput").click());
$("#photoInput").addEventListener("change", async e => {
  const file = e.target.files[0];
  e.target.value = "";
  if (!file) return;
  try {
    pendingPhoto = await resizeImage(file, 640);
    renderSettings();
    toast("New photo ready — press Save changes");
  } catch { toast("That image could not be read", "!"); }
});
$("#photoReset").addEventListener("click", () => { pendingPhoto = ""; renderSettings(); toast("Default photo — press Save changes"); });

$("#saveSettings").addEventListener("click", async e => {
  const btn = e.currentTarget;
  btn.disabled = true; btn.textContent = "Saving…";
  state.settings.name = $("#setName").value.trim() || "Amaan Naleem";
  state.settings.bio = $("#setBio").value.trim();
  state.settings.headline = $("#setHeadline").value.trim();
  if (pendingPhoto !== null) state.settings.photo = pendingPhoto;
  const ok = await saveNow();
  if (!ok) { btn.disabled = false; btn.textContent = "Save changes"; return; }
  await act("log", { type: "edit", msg: "Updated portfolio settings" });
  sessionStorage.setItem("grv-after", "settings|Settings saved — your portfolio is updated");
  location.reload();
});

/* ---------------- seo ---------------- */
function renderSeo() {
  $("#seoTitle").value = state.seo.title;
  $("#seoDesc").value = state.seo.desc;
  $("#seoKeys").value = state.seo.keys;
  $("#seoTitleCount").textContent = state.seo.title.length;
  $("#seoDescCount").textContent = state.seo.desc.length;
}
$("#seoTitle").addEventListener("input", e => $("#seoTitleCount").textContent = e.target.value.length);
$("#seoDesc").addEventListener("input", e => $("#seoDescCount").textContent = e.target.value.length);
$("#saveSeo").addEventListener("click", () => {
  state.seo = { title: $("#seoTitle").value.trim(), desc: $("#seoDesc").value.trim(), keys: $("#seoKeys").value.trim() };
  save();
  log("edit", "Updated SEO settings");
  toast("SEO saved");
});

/* ---------------- activity ---------------- */
function renderActivity() {
  $("#activityList").innerHTML = live.activity.map(a => `
    <li><span class="grv-act-dot ${esc(a.type)}"></span><div>${esc(a.msg)}<time data-ts="${a.ts}">${timeAgo(a.ts)}</time><small class="grv-sub">${new Date(a.ts).toLocaleString()}</small></div></li>
  `).join("") || `<li><span class="grv-act-dot"></span><div>No activity recorded yet.</div></li>`;
}

$("#clearLogBtn").addEventListener("click", () => {
  if (!confirm("Clear the whole activity log?")) return;
  act("log-clear");
  toast("Activity log cleared", "✕");
});

/* ---------------- backup ---------------- */
function renderBackup() {
  const counts = [
    ["Projects", state.projects.length], ["Skills", state.skills.length],
    ["Posts", state.posts.length], ["Roadmap steps", state.roadmap.length],
    ["Files", state.files.length], ["Visitors", live.stats.visitors],
    ["Messages", live.stats.messages], ["Log entries", live.activity.length]
  ];
  $("#backupStats").innerHTML = counts.map(([k, v]) => `<li><b>${v}</b>${k}</li>`).join("");
}

function exportJSON() {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `amaan-portfolio-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(a.href);
  log("add", "Exported content backup (JSON)");
  toast("Backup exported");
}
$("#exportBtn").addEventListener("click", exportJSON);
$("#exportQuick").addEventListener("click", exportJSON);

$("#importInput").addEventListener("change", e => {
  const file = e.target.files[0];
  if (!file) return;
  const r = new FileReader();
  r.onload = async () => {
    try {
      const data = JSON.parse(r.result);
      state = { ...defaults(), ...data };
      state.settings = { ...defaults().settings, ...(data.settings || {}) };
      state.seo = { ...defaults().seo, ...(data.seo || {}) };
      await saveNow(); renderAll();
      log("add", `Imported backup "${file.name}"`);
      toast("Backup imported");
    } catch {
      toast("Invalid JSON file", "!");
    }
  };
  r.readAsText(file);
  e.target.value = "";
});

$("#resetBtn").addEventListener("click", async () => {
  if (!confirm("Erase all portfolio content (projects, skills, settings…)? Visitors and messages are kept. This cannot be undone.")) return;
  state = defaults();
  await saveNow(); renderAll();
  log("delete", "Reset all portfolio content");
  toast("Content reset", "✕");
});


/* ---------------- starter skills ----------------
   Added to the database ONCE.
   After that, add, edit, reorder and delete them in Skills. */
const STARTER_SKILLS = [
  { name: "Java", category: "Backend" },
  { name: "Jakarta EE (EJB, JMS, CDI)", category: "Backend" },
  { name: "JPA / Hibernate", category: "Backend" },
  { name: "Java Servlets", category: "Backend" },
  { name: "REST APIs & JSON (Gson)", category: "Backend" },
  { name: "MySQL", category: "Backend" },
  { name: "HTML5", category: "Frontend" },
  { name: "CSS3 & responsive design", category: "Frontend" },
  { name: "JavaScript (ES6+)", category: "Frontend" },
  { name: "Fetch API", category: "Frontend" },
  { name: "Canvas & scroll animation", category: "Frontend" },
  { name: "Android SDK (Java)", category: "Mobile" },
  { name: "Android Studio", category: "Mobile" },
  { name: "XML layouts & RecyclerView", category: "Mobile" },
  { name: "Firebase Auth & Firestore", category: "Mobile" },
  { name: "PayHere payment SDK", category: "Mobile" },
  { name: "Git & GitHub", category: "Testing & Tools" },
  { name: "JUnit 5", category: "Testing & Tools" },
  { name: "Arquillian", category: "Testing & Tools" },
  { name: "GlassFish", category: "Testing & Tools" },
  { name: "NetBeans", category: "Testing & Tools" }
];

function seedStarterSkills() {
  if (state.skillsSeeded) return false;
  const have = new Set(state.skills.map(s => String(s.name || "").toLowerCase().trim()));
  let order = state.skills.length ? Math.max(...state.skills.map(s => Number(s.order) || 0)) : 0;
  STARTER_SKILLS.filter(s => !have.has(s.name.toLowerCase()))
    .forEach(s => state.skills.push({ id: uid(), name: s.name, category: s.category, order: ++order, note: "" }));
  state.skillsSeeded = true;
  return true;
}

/* upload projects from a .json file (array of projects, or { "projects": [...] }).
   Saved to the database like projects added with "+ New project";
   a project whose title already exists is updated, not duplicated. */
$("#importProjectsBtn").addEventListener("click", () => {
  if (!loaded) return toast("Wait until the data has loaded", "!");
  $("#projectsFileInput").click();
});

$("#projectsFileInput").addEventListener("change", e => {
  const file = e.target.files[0];
  e.target.value = "";
  if (!file) return;
  const r = new FileReader();
  r.onload = async () => {
    let list;
    try {
      const data = JSON.parse(r.result);
      list = Array.isArray(data) ? data : data.projects;
      if (!Array.isArray(list)) throw 0;
    } catch { return toast("Invalid projects file", "!"); }

    const toArr = v => Array.isArray(v) ? v.map(String) : String(v || "").split(/[\n,]/);
    let added = 0, updated = 0;
    list.forEach(p => {
      const title = String(p.title || "").trim();
      if (!title) return;
      const data = {
        title,
        desc: String(p.desc || ""),
        highlights: toArr(p.highlights).map(t => t.trim()).filter(Boolean),
        github: String(p.github || ""),
        category: String(p.category || ""),
        tags: toArr(p.tags).map(t => t.trim()).filter(Boolean),
        icon: String(p.icon || ""),
        img: String(p.img || ""),
        featured: !!p.featured
      };
      /* demo fields only when the file has them, so an older file never wipes saved demos */
      if (p.demo) { data.demo = webUrl(p.demo); data.link = ""; }
      ["demoLabel", "demoNote", "demoVideo"].forEach(k => { if (p[k]) data[k] = String(p[k]); });
      if (data.category && !state.categories.includes(data.category)) state.categories.push(data.category);
      const old = state.projects.find(x => String(x.title || "").toLowerCase().trim() === title.toLowerCase());
      if (old) { Object.assign(old, data); updated++; }
      else { state.projects.push({ id: uid(), ...data }); added++; }
    });
    if (!added && !updated) return toast("No projects found in the file", "!");

    renderProjects(); renderDashboard(); renderTaxonomy();
    const ok = await saveNow();
    if (ok) {
      log("add", `Uploaded projects from "${file.name}" (${added} added, ${updated} updated)`);
      toast(`${added} added · ${updated} updated — live on the portfolio`);
    }
  };
  r.readAsText(file);
});

/* ---------------- boot ---------------- */
function renderAll() {
  renderDashboard(); renderRoadmap(); renderProjects(); renderSkills(); renderJourney(); renderCertificates();
  renderPosts(); renderTaxonomy(); renderUsers(); renderMessages(); renderFiles();
  renderCV(); renderSocial(); renderSettings(); renderSeo(); renderActivity(); renderBackup();
}

$("#topbarDate").textContent = new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

async function boot() {
  renderAll();                                   // page is visible immediately (empty state)
  let migrated = false;
  try {
    const r = await xfetch("api/admin/site", { cache: "no-store" }, 20000);
    if (r.status === 401) return unauthorised();
    if (!r.ok) throw new Error("Server returned " + r.status + " — check GlassFish log / MySQL connection");
    const data = await r.json();
    const empty = !Object.keys(data).length;
    state = { ...defaults(), ...data };
    state.settings = { ...defaults().settings, ...(data.settings || {}) };
    state.seo = { ...defaults().seo, ...(data.seo || {}) };
    if (empty) migrated = migrateLegacy();
    if (seedStarterSkills()) migrated = true;
    loaded = true;
    if (migrated) saveNow();
    renderAll();
  } catch (err) {
    localMode = true;
    try {
      const saved = JSON.parse(localStorage.getItem(LOCAL_KEY) || "null");
      if (saved) {
        state = { ...defaults(), ...saved };
        state.settings = { ...defaults().settings, ...(saved.settings || {}) };
        state.seo = { ...defaults().seo, ...(saved.seo || {}) };
      } else if (migrateLegacy()) saveLocal();
    } catch {}
    loaded = true;
    renderAll();
    banner("Server not reachable (" + (err.message || err) + ") — working in this browser only.", "api/health");
  }
  await refreshLive();
  setInterval(() => { if (!document.hidden) refreshLive(); }, 5000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) refreshLive(); });

  const after = sessionStorage.getItem("grv-after");
  if (after) {
    sessionStorage.removeItem("grv-after");
    const [sec, msg] = after.split("|");
    goTo(sec);
    toast(msg);
  }
}

boot();

/* ---------------- sign out ---------------- */
document.getElementById("logoutBtn")?.addEventListener("click", async () => {
  if (!demoMode) { try { await saveNow(); } catch {} }
  try { await xfetch("api/admin/logout", { method: "POST", headers: HDR }); } catch {}
  location.replace("Admin-SignIn.html");
});