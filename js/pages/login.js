/* Login page: validation + Supabase Auth. */

import {
  login,
  requestPasswordReset,
  isLoggedIn,
  validateEmail,
  setFieldError,
  showAlert,
  clearAlert,
  bindPasswordToggle,
} from '../auth.js';
import { applyTheme, showToast, initModals } from '../main.js';

applyTheme();
bindPasswordToggle();
initModals();

// Already signed in? Go straight to the dashboard.
if (isLoggedIn()) window.location.href = 'dashboard.html';

const form = document.getElementById('login-form');
const alertBox = document.getElementById('login-alert');
const emailInput = document.getElementById('email');
const passwordInput = document.getElementById('password');
const submitBtn = form.querySelector('button[type="submit"]');

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  clearAlert(alertBox);

  let valid = true;

  if (!validateEmail(emailInput.value)) {
    setFieldError(emailInput, 'Please enter a valid email address.');
    valid = false;
  } else setFieldError(emailInput);

  if (!passwordInput.value) {
    setFieldError(passwordInput, 'Please enter your password.');
    valid = false;
  } else setFieldError(passwordInput);

  if (!valid) return;

  submitBtn.disabled = true;
  const result = await login(emailInput.value, passwordInput.value);
  submitBtn.disabled = false;

  if (!result.ok) {
    showAlert(alertBox, result.error);
    return;
  }

  showToast(`Welcome back, ${result.user.name}!`);
  setTimeout(() => (window.location.href = 'dashboard.html'), 600);
});

/* Forgot password — Supabase emails a reset link. */
document.getElementById('forgot-link').addEventListener('click', async (e) => {
  e.preventDefault();
  clearAlert(alertBox);

  const email = emailInput.value.trim();

  if (!validateEmail(email)) {
    showAlert(
      alertBox,
      'Type your email address in the field above first, then click "Forgot password?" again.',
      'info'
    );
    return;
  }

  const result = await requestPasswordReset(email);

  if (!result.ok) {
    showAlert(alertBox, result.error);
    return;
  }

  showAlert(
    alertBox,
    `If an account exists for ${email}, a password-reset link is on its way. Check your inbox.`,
    'success'
  );
});
