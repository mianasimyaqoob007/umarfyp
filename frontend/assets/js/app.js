/* ═══════════════════════════════════════════
   app.js — Global JS: nav, toast, utils
═══════════════════════════════════════════ */

const API_BASE = '';

// ─── Nav active link ─────────────────────
document.addEventListener('DOMContentLoaded', () => {
  const page = document.body.dataset.page;
  document.querySelectorAll('.nav-link').forEach(a => {
    if (a.dataset.page === page) a.classList.add('active');
  });

  // Year
  const yr = document.getElementById('year');
  if (yr) yr.textContent = new Date().getFullYear();

  // Mobile nav toggle
  const toggle = document.querySelector('.nav-toggle');
  const links  = document.querySelector('.nav-links');
  if (toggle && links) {
    toggle.addEventListener('click', () => links.classList.toggle('open'));
  }
});

// ─── Toast ───────────────────────────────
function showToast(msg, type = 'info', duration = 3500) {
  let container = document.querySelector('.toast-container');
  if (!container) {
    container = document.createElement('div');
    container.className = 'toast-container';
    document.body.appendChild(container);
  }
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.textContent = msg;
  container.appendChild(toast);
  setTimeout(() => { toast.style.opacity = '0'; toast.style.transition = 'opacity .3s'; setTimeout(() => toast.remove(), 300); }, duration);
}

// ─── Loading overlay ──────────────────────
function showLoading(msg = 'Running AI Analysis...') {
  let ov = document.querySelector('.loading-overlay');
  if (!ov) {
    ov = document.createElement('div');
    ov.className = 'loading-overlay';
    ov.innerHTML = `<div class="spinner"></div><span></span>`;
    document.body.appendChild(ov);
  }
  ov.querySelector('span').textContent = msg;
  ov.classList.add('visible');
}
function hideLoading() {
  const ov = document.querySelector('.loading-overlay');
  if (ov) ov.classList.remove('visible');
}

// ─── Badge class helper ───────────────────
function badgeClass(label) {
  const map = { 'glioma': 'badge-glioma', 'meningioma': 'badge-meningioma', 'no tumor': 'badge-notumor', 'notumor': 'badge-notumor', 'pituitary': 'badge-pituitary' };
  return 'badge ' + (map[label?.toLowerCase()] || 'badge-default');
}

// ─── Score bar color ──────────────────────
function scoreColor(label) {
  const map = { 'glioma': '#ef4444', 'meningioma': '#f59e0b', 'no tumor': '#10b981', 'notumor': '#10b981', 'pituitary': '#8b5cf6' };
  return map[label?.toLowerCase()] || '#3b82f6';
}

// ─── Render confidence bars ───────────────
function renderScoreBars(containerId, allScores) {
  const el = document.getElementById(containerId);
  if (!el || !allScores) return;
  el.innerHTML = Object.entries(allScores).map(([label, pct]) => `
    <div class="score-bar-row">
      <span class="score-bar-label">${label}</span>
      <div class="score-bar-track">
        <div class="score-bar-fill" style="width:${pct}%; background:${scoreColor(label)};"></div>
      </div>
      <span class="score-bar-pct">${pct.toFixed(1)}%</span>
    </div>
  `).join('');
}

// ─── Store last result globally ───────────
window.lastResult = null;
