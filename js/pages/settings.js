/* Settings: theme, notifications, privacy, logout. */

import {
  initAppShell,
  showToast,
  applyTheme,
} from '../main.js';
import {
  getPreferences,
  savePreferences,
} from '../storage.js';
import { logout } from '../auth.js';

applyTheme();
initAppShell('settings');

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

/* ---------- Logout ---------- */
document.getElementById('logout-btn').addEventListener('click', async () => {
  await logout();
  window.location.href = 'index.html';
});
