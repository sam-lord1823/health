/* Register page: validation + Supabase Auth sign-up. */

import {
  register,
  validateEmail,
  validatePassword,
  setFieldError,
  showAlert,
  clearAlert,
  bindPasswordToggle,
  isLoggedIn,
} from '../auth.js';
import { applyTheme, showToast, initModals } from '../main.js';

applyTheme();
bindPasswordToggle();
initModals();

if (isLoggedIn()) window.location.href = 'dashboard.html';

const form = document.getElementById('register-form');
const alertBox = document.getElementById('register-alert');
const nameInput = document.getElementById('name');
const emailInput = document.getElementById('email');
const passwordInput = document.getElementById('password');
const confirmInput = document.getElementById('confirm');
const agreeInput = document.getElementById('agree');

document.getElementById('agree-privacy').addEventListener('click', (e) => {
  e.preventDefault();
  document.getElementById('privacy-modal').classList.add('open');
});

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  clearAlert(alertBox);

  let valid = true;

  if (nameInput.value.trim().length < 2) {
    setFieldError(nameInput, 'Please enter your full name.');
    valid = false;
  } else setFieldError(nameInput);

  if (!validateEmail(emailInput.value)) {
    setFieldError(emailInput, 'Please enter a valid email address.');
    valid = false;
  } else setFieldError(emailInput);

  if (!validatePassword(passwordInput.value)) {
    setFieldError(passwordInput, 'Password must be at least 6 characters.');
    valid = false;
  } else setFieldError(passwordInput);

  if (confirmInput.value !== passwordInput.value || !confirmInput.value) {
    setFieldError(confirmInput, 'Passwords do not match.');
    valid = false;
  } else setFieldError(confirmInput);

  if (!agreeInput.checked) {
    setFieldError(agreeInput, 'Please agree to the Privacy Policy to continue.');
    valid = false;
  } else setFieldError(agreeInput);

  if (!valid) return;

  const submitBtn = form.querySelector('button[type="submit"]');
  submitBtn.disabled = true;
  const result = await register(nameInput.value, emailInput.value, passwordInput.value);
  submitBtn.disabled = false;

  if (!result.ok) {
    // Still an account, just one that needs an email confirmation first.
    showAlert(alertBox, result.error, result.pendingConfirmation ? 'info' : 'error');
    return;
  }

  showToast('Account created. Welcome to MindCare AI!');
  setTimeout(() => (window.location.href = 'dashboard.html'), 700);
});
