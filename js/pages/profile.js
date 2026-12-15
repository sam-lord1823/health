/* Profile page: view and edit demo profile + preferences. */

import {
  initAppShell,
  showToast,
  applyTheme,
} from '../main.js';
import { getProfile, saveProfile, getPreferences, savePreferences, saveData } from '../storage.js';
import { supabase } from '../supabase.js';
import { validateEmail, setFieldError, showAlert, clearAlert } from '../auth.js';

applyTheme();
const user = initAppShell('profile');

if (user) {
  const profile = getProfile() || {
    name: user.name,
    email: user.email,
    avatarInitial: user.name.charAt(0).toUpperCase(),
  };

  const prefs = getPreferences();
  const alertBox = document.getElementById('profile-alert');

  /* ---------- Fill display + form ---------- */
  const fillProfile = () => {
    document.getElementById('profile-avatar').textContent = profile.avatarInitial;
    document.getElementById('profile-name').textContent = profile.name;
    document.getElementById('profile-email').textContent = profile.email;
    document.getElementById('pf-name').value = profile.name;
    document.getElementById('pf-email').value = profile.email;
  };

  document.getElementById('pf-pref-morning').value = prefs.checkInTime || 'morning';
  document.getElementById('pf-pref-goal').value = prefs.wellnessGoal || 'Track my mood daily';

  fillProfile();

  /* ---------- Save ---------- */
  document.getElementById('profile-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    clearAlert(alertBox);

    const name = document.getElementById('pf-name').value.trim();
    const email = document.getElementById('pf-email').value.trim();
    let valid = true;

    if (name.length < 2) {
      setFieldError(document.getElementById('pf-name'), 'Please enter your name.');
      valid = false;
    } else setFieldError(document.getElementById('pf-name'));

    if (!validateEmail(email)) {
      setFieldError(document.getElementById('pf-email'), 'Please enter a valid email.');
      valid = false;
    } else setFieldError(document.getElementById('pf-email'));

    if (!valid) return;

    // Keep the Supabase user record in step with the profile name.
    if (supabase) await supabase.auth.updateUser({ data: { name } });

    const updated = {
      ...profile,
      name,
      email: email.toLowerCase(),
      avatarInitial: name.charAt(0).toUpperCase(),
    };
    saveProfile(updated);
    saveData('session', { name, email: email.toLowerCase() });

    // Persist the personal preferences too.
    const newPrefs = {
      ...prefs,
      checkInTime: document.getElementById('pf-pref-morning').value,
      wellnessGoal: document.getElementById('pf-pref-goal').value,
    };
    savePreferences(newPrefs);

    Object.assign(profile, updated);
    fillProfile();
    initAppShell('profile'); // refresh sidebar/topbar labels
    showToast('Profile updated.');
  });
}
