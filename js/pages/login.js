/* Login page: validation + demo authentication. */

import {
  login,
  validateEmail,
  setFieldError,
  showAlert,
  clearAlert,
  bindPasswordToggle,
} from '../auth.js';
import { applyTheme, showToast, initModals } from '../main.js';
import { isLoggedIn } from '../auth.js';

applyTheme();
bindPasswordToggle();
initModals();

// Already signed in? Go straight to the dashboard.
if (isLoggedIn()) window.location.href = 'dashboard.html';

const form = document.getElementById('login-form');
const alertBox = document.getElementById('login-alert');
const emailInput = document.getElementById('email');
const passwordInput = document.getElementById('password');

form.addEventListener('submit', (e) => {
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

  const remember = document.getElementById('remember').checked;
  const result = login(emailInput.value, passwordInput.value, remember);

  if (!result.ok) {
    showAlert(alertBox, result.error);
    return;
  }

  showToast(`Welcome back, ${result.user.name}!`);
  setTimeout(() => (window.location.href = 'dashboard.html'), 600);
});

/* Forgot password — friendly demo interaction. */
document.getElementById('forgot-link').addEventListener('click', (e) => {
  e.preventDefault();
  showAlert(
    alertBox,
    'This is a demo — password recovery is not available. Use the demo account: demo@mindcare.ai / demo1234.',
    'info'
  );
});
