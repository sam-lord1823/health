/* Landing page interactions: FAQ accordion, count-up stats, modals. */

import { initPublicPage, initModals } from '../main.js';

initPublicPage();
initModals();

/* FAQ accordion */
document.querySelectorAll('.faq-item').forEach((item) => {
  const q = item.querySelector('.faq-q');
  const a = item.querySelector('.faq-a');
  q.addEventListener('click', () => {
    const isOpen = item.classList.contains('open');
    // Close others for a tidy look.
    document.querySelectorAll('.faq-item.open').forEach((other) => {
      other.classList.remove('open');
      other.querySelector('.faq-a').style.maxHeight = null;
    });
    if (!isOpen) {
      item.classList.add('open');
      a.style.maxHeight = a.scrollHeight + 'px';
    }
  });
});

/* Count-up hero stats */
const counters = document.querySelectorAll('[data-count]');
const animateCount = (el) => {
  const target = Number(el.dataset.count);
  const suffix = target >= 1000 ? '+' : '';
  const duration = 1400;
  const start = performance.now();
  const tick = (now) => {
    const p = Math.min((now - start) / duration, 1);
    const eased = 1 - Math.pow(1 - p, 3);
    el.textContent = Math.round(target * eased).toLocaleString() + suffix;
    if (p < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
};

const observer = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        animateCount(entry.target);
        observer.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.6 }
);
counters.forEach((c) => observer.observe(c));

/* Privacy / disclaimer modals */
const privacyModal = document.getElementById('privacy-modal');
['privacy-link', 'privacy-link-2', 'disclaimer-link'].forEach((id) => {
  document.getElementById(id)?.addEventListener('click', (e) => {
    e.preventDefault();
    privacyModal.classList.add('open');
  });
});
