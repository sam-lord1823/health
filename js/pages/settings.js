/* Settings: theme, notifications, privacy, clear data, logout. */

import {
  initAppShell,
  showToast,
  applyTheme,
  initModals,
  closeModal,
} from '../main.js';
import {
  getPreferences,
  savePreferences,
  clearAllData,
} from '../storage.js';
import { logout } from '../auth.js';

applyTheme();
initAppShell('settings');
initModals();

const prefs = getPreferences();

/* ---------- Theme toggle ---------- */
const themeToggle = document.getElementById('theme-toggle');
themeToggle.checked = prefs.theme === 'dark';
themeToggle.addEventListener('change', () => {
  prefs.theme = themeToggle.checked ? 'dark' : 'light';
  savePreferences(prefs);
  applyTheme();
  showToast(`${themeToggle.checked ? 'Dark' : 'Light'} theme enabled.`);
});

/* ---------- Notification toggles ---------- */
const bindNotif = (id, key, label) => {
  const el = document.getElementById(id);
  el.checked = prefs.notifications[key];
  el.addEventListener('change', () => {
    prefs.notifications[key] = el.checked;
    savePreferences(prefs);
    showToast(`${label} ${el.checked ? 'enabled' : 'disabled'}.`);
  });
};

bindNotif('notif-daily', 'daily', 'Daily check-in reminder');
bindNotif('notif-weekly', 'weekly', 'Weekly summary');
bindNotif('notif-tips', 'tips', 'Wellness tips');

/* ---------- Privacy toggles ---------- */
const bindPrivacy = (id, key, label) => {
  const el = document.getElementById(id);
  el.checked = prefs.privacy[key];
  el.addEventListener('change', () => {
    prefs.privacy[key] = el.checked;
    savePreferences(prefs);
    showToast(`${label} ${el.checked ? 'enabled' : 'disabled'}.`);
  });
};

bindPrivacy('privacy-profile', 'profileVisible', 'SafeSpace profile visibility');
bindPrivacy('privacy-analytics', 'analytics', 'Usage analytics');

/* ---------- Clear demo data ---------- */
document.getElementById('clear-data-btn').addEventListener('click', () => {
  document.getElementById('clear-modal').classList.add('open');
});

document.getElementById('confirm-clear-btn').addEventListener('click', async () => {
  clearAllData();
  closeModal('clear-modal');
  await logout();
  showToast('All demo data cleared.', 'success');
  setTimeout(() => (window.location.href = 'index.html'), 900);
});

/* ---------- Logout ---------- */
document.getElementById('logout-btn').addEventListener('click', async () => {
  await logout();
  window.location.href = 'index.html';
});
