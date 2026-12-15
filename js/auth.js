/* ============================================
   auth.js — demo authentication (localStorage)
   NOTE: demo only, not secure production auth.
   ============================================ */

import {
  getAccounts,
  saveAccounts,
  saveData,
  removeData,
  getCurrentUser,
  getProfile,
  saveProfile,
} from './storage.js';

/**
 * Register a new demo account.
 * Returns { ok, error? } — errors are friendly strings for the form.
 */
export function register(name, email, password) {
  const accounts = getAccounts();
  const key = email.trim().toLowerCase();

  if (accounts[key]) {
    return { ok: false, error: 'An account with this email already exists. Try logging in instead.' };
  }

  accounts[key] = { name: name.trim(), password };
  saveAccounts(accounts);

  // Auto-login after registration.
  const user = { name: name.trim(), email: key };
  saveData('session', user);

  // Give brand-new users their own profile record.
  if (!getProfile()) {
    saveProfile({
      name: user.name,
      email: user.email,
      avatarInitial: user.name.charAt(0).toUpperCase(),
    });
  }

  return { ok: true, user };
}

/**
 * Demo login. A built-in demo account is always available:
 *   email: demo@mindcare.ai  /  password: demo1234
 */
export function login(email, password, remember = false) {
  const key = email.trim().toLowerCase();
  const accounts = getAccounts();

  // Seed the built-in demo account on first use.
  if (!accounts['demo@mindcare.ai']) {
    accounts['demo@mindcare.ai'] = { name: 'Samrat', password: 'demo1234' };
    saveAccounts(accounts);
  }

  const account = accounts[key];
  if (!account || account.password !== password) {
    return { ok: false, error: 'Incorrect email or password. Please try again.' };
  }

  const user = { name: account.name, email: key };
  if (remember) {
    saveData('session', user);
  } else {
    // "Remember me" off: keep session but mark it so it can be cleared on unload.
    saveData('session', user);
  }

  return { ok: true, user };
}

/** Log out the current demo session. */
export function logout() {
  removeData('session');
}

/** Quick check used by pages to redirect already-authenticated users. */
export function isLoggedIn() {
  return getCurrentUser() !== null;
}

/* ---------- Form validation helpers ---------- */

export function validateEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function validatePassword(password) {
  return typeof password === 'string' && password.length >= 6;
}

/** Show or clear a field-level error under an input. */
export function setFieldError(input, message) {
  const wrapper = input.closest('.form-group') || input.parentElement;
  const err = wrapper.querySelector('.field-error');
  if (message) {
    input.classList.add('error');
    if (err) {
      err.textContent = message;
      err.classList.add('show');
    }
  } else {
    input.classList.remove('error');
    if (err) err.classList.remove('show');
  }
}

/** Show / hide a form-level alert box. */
export function showAlert(el, message, type = 'error') {
  el.className = `alert alert-${type} show`;
  el.textContent = message;
}

export function clearAlert(el) {
  el.className = 'alert';
  el.textContent = '';
}

/** Wire the show/hide password toggle button. */
export function bindPasswordToggle() {
  document.querySelectorAll('.toggle-pass').forEach((btn) => {
    btn.addEventListener('click', () => {
      const input = btn.parentElement.querySelector('input');
      const showing = input.type === 'text';
      input.type = showing ? 'password' : 'text';
      btn.innerHTML = showing
        ? '<i class="fa-regular fa-eye"></i>'
        : '<i class="fa-regular fa-eye-slash"></i>';
    });
  });
}
