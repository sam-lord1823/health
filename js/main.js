/* ============================================
   main.js — shared page behaviour
   Loaded on every page (auth guard for app pages,
   sidebar, toasts, notifications, page heading).
   ============================================ */

import { getCurrentUser, getPreferences, savePreferences, seedDemoData } from './storage.js';
import { logout, refreshSession } from './auth.js';

/* ---------- Theme (applied before paint to avoid flash) ---------- */
export function applyTheme() {
  const prefs = getPreferences();
  document.documentElement.setAttribute('data-theme', prefs.theme);
}

/* ---------- Toast notifications ---------- */
export function showToast(message, type = 'success') {
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    document.body.appendChild(container);
  }
  const icon =
    type === 'success'
      ? 'fa-circle-check'
      : type === 'error'
        ? 'fa-circle-exclamation'
        : 'fa-circle-info';

  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `<i class="fa-solid ${icon}"></i><span></span>`;
  toast.querySelector('span').textContent = message;
  container.appendChild(toast);

  setTimeout(() => {
    toast.classList.add('leaving');
    setTimeout(() => toast.remove(), 320);
  }, 3200);
}

/* ---------- Friendly greeting by time of day ---------- */
export function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

/* ---------- Auth guard for app pages ---------- */
export function requireAuth() {
  const user = getCurrentUser();
  if (!user) {
    window.location.href = 'login.html';
    return null;
  }
  return user;
}

/* ---------- App shell wiring (sidebar, topbar) ---------- */
export function initAppShell(activePage) {
  applyTheme();
  const user = requireAuth();
  if (!user) return null;

  seedDemoData(user.name);

  // Highlight active sidebar link.
  document.querySelectorAll('.sidebar-nav a').forEach((a) => {
    if (a.dataset.page === activePage) a.classList.add('active');
  });

  // Sidebar drawer (mobile).
  const sidebar = document.getElementById('sidebar');
  const backdrop = document.getElementById('sidebar-backdrop');
  const openBtn = document.getElementById('sidebar-toggle');

  const closeDrawer = () => {
    sidebar?.classList.remove('open');
    backdrop?.classList.remove('show');
  };

  openBtn?.addEventListener('click', () => {
    sidebar.classList.add('open');
    backdrop.classList.add('show');
  });
  backdrop?.addEventListener('click', closeDrawer);

  document.querySelectorAll('.sidebar-nav a').forEach((a) => {
    a.addEventListener('click', closeDrawer);
  });

  // Topbar user info.
  const initial = (user.name || 'U').charAt(0).toUpperCase();
  document.querySelectorAll('[data-user-initial]').forEach((el) => {
    el.textContent = initial;
  });
  document.querySelectorAll('[data-user-name]').forEach((el) => {
    el.textContent = user.name;
  });
  document.querySelectorAll('[data-user-email]').forEach((el) => {
    el.textContent = user.email;
  });

  const greetingEl = document.querySelector('[data-greeting]');
  if (greetingEl) greetingEl.textContent = `${getGreeting()}, ${user.name}.`;

  // Notifications panel.
  const notifBtn = document.getElementById('notif-btn');
  const notifPanel = document.getElementById('notification-panel');
  notifBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    notifPanel.classList.toggle('open');
  });
  document.addEventListener('click', (e) => {
    if (notifPanel && !notifPanel.contains(e.target)) {
      notifPanel.classList.remove('open');
    }
  });

  // Logout buttons.
  document.querySelectorAll('[data-logout]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      await logout();
      window.location.href = 'index.html';
    });
  });

  // The local cache said "signed in", but Supabase has the final word.
  refreshSession().then((session) => {
    if (!session) window.location.href = 'login.html';
  });

  // Page fade-in.
  document.body.classList.add('page-enter');

  return user;
}

/* ---------- Public page wiring (nav, drawer, theme) ---------- */
export function initPublicPage() {
  applyTheme();

  const drawer = document.getElementById('mobile-drawer');
  document.getElementById('hamburger')?.addEventListener('click', () => {
    drawer?.classList.add('open');
  });
  document.getElementById('drawer-close')?.addEventListener('click', () => {
    drawer?.classList.remove('open');
  });
  document.querySelector('.drawer-bg')?.addEventListener('click', () => {
    drawer?.classList.remove('open');
  });

  // Theme toggle buttons on public pages.
  document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const prefs = getPreferences();
      prefs.theme = prefs.theme === 'dark' ? 'light' : 'dark';
      savePreferences(prefs);
      applyTheme();
    });
  });

  document.body.classList.add('page-enter');
}

/* ---------- Modal helpers ---------- */
export function openModal(id) {
  document.getElementById(id)?.classList.add('open');
}

export function closeModal(id) {
  document.getElementById(id)?.classList.remove('open');
}

/* Wire close buttons + backdrop click for every modal. */
export function initModals() {
  document.querySelectorAll('.modal-overlay').forEach((overlay) => {
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) overlay.classList.remove('open');
    });
    overlay.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', () => overlay.classList.remove('open'));
    });
  });
}

/* ---------- Format helpers ---------- */
export function formatDate(iso) {
  return new Date(iso).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatTime(iso) {
  return new Date(iso).toLocaleTimeString(undefined, {
    hour: '2-digit',
    minute: '2-digit',
  });
}
