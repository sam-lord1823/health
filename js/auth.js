/* ============================================
   auth.js — real authentication via Supabase Auth
   Accounts and sessions live in your Supabase
   project, not only in this browser.
   ============================================ */

import { supabase } from './supabase.js';
import { getCurrentUser, saveProfile, saveData, removeData } from './storage.js';

const NOT_CONFIGURED =
  'Authentication is not configured yet. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.local, then restart the dev server.';

/** Translate Supabase's raw errors into friendly form text. */
function friendly(error) {
  const msg = (error?.message || '').toLowerCase();

  if (msg.includes('invalid login credentials')) return 'Incorrect email or password. Please try again.';
  if (msg.includes('email not confirmed')) return 'Please confirm your email address first — check your inbox for the link.';
  if (msg.includes('already registered')) return 'An account with this email already exists. Try logging in instead.';
  if (msg.includes('password should be at least')) return 'Password must be at least 6 characters.';
  if (msg.includes('unable to validate email') || msg.includes('invalid email')) return 'Please enter a valid email address.';
  if (msg.includes('rate limit') || msg.includes('too many')) return 'Too many attempts. Please wait a moment and try again.';
  if (msg.includes('failed to fetch') || msg.includes('network')) return 'Could not reach Supabase. Check your internet connection.';

  return error?.message || 'Something went wrong. Please try again.';
}

/* ---------- Local cache of the signed-in user ----------
   Supabase keeps the session in this browser. We keep a small
   copy of the name and email so page guards can stay synchronous. */
function cacheUser(user) {
  const email = user.email || '';
  const name = (user.user_metadata?.name || '').trim() || email.split('@')[0];

  saveData('session', { name, email });

  // Rebuild the profile cache from the signed-in account every time, so two
  // accounts sharing a browser never see each other's name or email.
  saveProfile({ name, email, avatarInitial: name.charAt(0).toUpperCase() });

  return { name, email };
}

/* ---------- Email + password ---------- */

/** Create a Supabase account. Returns { ok, user?, error? }. */
export async function register(name, email, password) {
  if (!supabase) return { ok: false, error: NOT_CONFIGURED };

  const { data, error } = await supabase.auth.signUp({
    email: email.trim().toLowerCase(),
    password,
    options: { data: { name: name.trim() } },
  });

  if (error) return { ok: false, error: friendly(error) };

  // With "Confirm email" switched on, Supabase returns a user but no session.
  if (!data.session) {
    return {
      ok: false,
      pendingConfirmation: true,
      error: 'Account created — check your inbox for the confirmation link, then log in.',
    };
  }

  return { ok: true, user: cacheUser(data.session.user) };
}

/** Sign in with email + password. Returns { ok, user?, error? }. */
export async function login(email, password) {
  if (!supabase) return { ok: false, error: NOT_CONFIGURED };

  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim().toLowerCase(),
    password,
  });

  if (error) return { ok: false, error: friendly(error) };

  return { ok: true, user: cacheUser(data.user) };
}

/** Sign out of Supabase and drop the local cache. */
export async function logout() {
  removeData('session');
  if (supabase) await supabase.auth.signOut();
}

/** Ask Supabase to email a password-reset link. */
export async function requestPasswordReset(email) {
  if (!supabase) return { ok: false, error: NOT_CONFIGURED };

  const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
    redirectTo: `${window.location.origin}/login.html`,
  });

  if (error) return { ok: false, error: friendly(error) };

  return { ok: true };
}

/* ---------- Session checks ---------- */

/** Synchronous check used by page guards (reads the local cache). */
export function isLoggedIn() {
  return getCurrentUser() !== null;
}

/**
 * Ask Supabase whether the stored session is still valid, and refresh
 * the local cache. Returns the session, or null when signed out.
 */
export async function refreshSession() {
  if (!supabase) return null;

  const { data } = await supabase.auth.getSession();

  if (!data?.session) {
    removeData('session');
    return null;
  }

  cacheUser(data.session.user);
  return data.session;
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
