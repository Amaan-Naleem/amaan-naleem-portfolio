/* ═══════════════════════════════════════
   ADMIN SIGN-IN
   Cursor + leaves come from motion.js.
═══════════════════════════════════════ */

/* ---------- show / hide password ---------- */
const togglePass = document.getElementById('togglePass');
const passwordInput = document.getElementById('password');

togglePass.addEventListener('click', () => {
  const show = passwordInput.type === 'password';
  passwordInput.type = show ? 'text' : 'password';
  togglePass.classList.toggle('show', show);
  togglePass.setAttribute('aria-pressed', String(show));
  togglePass.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
});

/* ---------- sign in ---------- */
const form = document.getElementById('signinForm');
const btn = document.getElementById('signinBtn');

form.addEventListener('submit', async e => {
  e.preventDefault();
  const email = document.getElementById('email').value.trim();
  const password = passwordInput.value;

  if (!email) return showPremiumError('Please enter your email address.');
  if (!password) return showPremiumError('Please enter your password.');

  btn.classList.add('loading');
  try {
    const r = await fetch('AdminSignIn', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
      body: JSON.stringify({ email, password })
    });
    const j = await r.json().catch(() => ({}));
    if (r.ok && j.status) {
      document.getElementById('successOverlay').classList.add('show');
      setTimeout(() => location.replace('Admin-Page.html'), 900);
      return;
    }
    showPremiumError(j.message || 'Sign in failed. Please try again.');
  } catch {
    showPremiumError('Could not reach the server. Please try again.');
  }
  btn.classList.remove('loading');
});

/* ---------- read-only demo (shown only when the server has DEMO_MODE=true) ---------- */
const demoBox = document.getElementById('demoBox');
const demoBtn = document.getElementById('demoBtn');

fetch('AdminSignIn', { cache: 'no-store' })
  .then(r => r.json())
  .then(j => {
    if (!j.demo) return;
    demoBox.hidden = false;
    if (new URLSearchParams(location.search).has('demo')) demoBtn.focus();
  })
  .catch(() => {});

demoBtn.addEventListener('click', async () => {
  demoBtn.disabled = true;
  try {
    const r = await fetch('AdminSignIn', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
      body: JSON.stringify({ demo: true })
    });
    const j = await r.json().catch(() => ({}));
    if (r.ok && j.status) {
      document.getElementById('successTitle').textContent = 'Welcome to the demo';
      document.getElementById('successOverlay').classList.add('show');
      setTimeout(() => location.replace('Admin-Page.html'), 900);
      return;
    }
    showPremiumError(j.message || 'The demo is not available right now.');
  } catch {
    showPremiumError('Could not reach the server. Please try again.');
  }
  demoBtn.disabled = false;
});

/* ---------- error toast ---------- */
function showPremiumError(message) {
  let n = document.getElementById('premium-error-notification');
  if (!n) {
    n = document.createElement('div');
    n.id = 'premium-error-notification';
    n.className = 'error-notification';
    n.setAttribute('role', 'alert');
    n.innerHTML = `
      <div class="notification-border"></div>
      <div class="notification-content">
        <div class="error-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24"><path fill="currentColor" d="M11,15H13V17H11V15M11,7H13V13H11V7M12,2C6.47,2 2,6.5 2,12A10,10 0 0,0 12,22A10,10 0 0,0 22,12A10,10 0 0,0 12,2M12,20A8,8 0 0,1 4,12A8,8 0 0,1 12,4A8,8 0 0,1 20,12A8,8 0 0,1 12,20Z"/></svg>
        </div>
        <div class="error-content">
          <div class="error-header">
            <h3 class="error-title">Sign-in problem</h3>
            <span class="error-time">Just now</span>
          </div>
          <p class="error-message"></p>
        </div>
        <button class="close-btn" type="button" aria-label="Close">
          <svg viewBox="0 0 24 24"><path fill="currentColor" d="M19,6.41L17.59,5L12,10.59L6.41,5L5,6.41L10.59,12L5,17.59L6.41,19L12,13.41L17.59,19L19,17.59L13.41,12L19,6.41Z"/></svg>
        </button>
      </div>
      <div class="error-progress"></div>`;
    document.body.appendChild(n);
    n.querySelector('.close-btn').addEventListener('click', hidePremiumError);
  } else {
    const p = n.querySelector('.error-progress');
    p.style.animation = 'none';
    p.offsetHeight;                       // restart the progress bar
    p.style.animation = '';
  }
  n.querySelector('.error-message').textContent = message;   // textContent → no HTML injection
  n.classList.remove('hide-notification');
  n.classList.add('show-notification');
  clearTimeout(n.hideTimer);
  n.hideTimer = setTimeout(hidePremiumError, 5000);
}

function hidePremiumError() {
  const n = document.getElementById('premium-error-notification');
  if (!n) return;
  n.classList.remove('show-notification');
  n.classList.add('hide-notification');
  setTimeout(() => n.remove(), 300);
}