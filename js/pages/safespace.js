/* SafeSpace: simulated matching, demo conversation, session controls. */

import { initAppShell, showToast, applyTheme, formatTime } from '../main.js';

applyTheme();
initAppShell('safespace');

/* ---------- Fictional listener profiles ---------- */
const LISTENERS = [
  {
    name: 'QuietRiver',
    initial: 'Q',
    bio: 'Been through rough patches myself. I listen without judgment.',
    topics: ['Anxiety', 'Exams', 'Family'],
    color: 'var(--primary-soft)',
  },
  {
    name: 'CalmWanderer',
    initial: 'C',
    bio: 'Patient ears, gentle questions. Here mostly late evenings.',
    topics: ['Loneliness', 'Burnout', 'Sleep'],
    color: 'var(--lavender-soft)',
  },
  {
    name: 'GentleBreeze',
    initial: 'G',
    bio: 'Believer in small steps. Happy to just sit with you in a hard moment.',
    topics: ['Stress', 'Work', 'Low mood'],
    color: 'var(--peach-soft)',
  },
];

/* ---------- Stage management ---------- */
const stages = {
  intro: document.getElementById('safespace-intro'),
  searching: document.getElementById('safespace-searching'),
  session: document.getElementById('safespace-session'),
};

function showStage(name) {
  Object.entries(stages).forEach(([key, el]) => {
    el.style.display = key === name ? '' : 'none';
  });
}

/* ---------- Listener cards ---------- */
const grid = document.getElementById('listener-grid');
LISTENERS.forEach((l) => {
  const card = document.createElement('div');
  card.className = 'card card-hover listener-card';
  card.innerHTML = `
    <span class="avatar avatar-72" style="margin: 0 auto 14px; background:${l.color}">${l.initial}</span>
    <h3>${l.name}</h3>
    <p style="font-size: 0.88rem; margin-top: 6px">${l.bio}</p>
    <div class="topics">
      ${l.topics.map((t) => `<span class="badge">${t}</span>`).join('')}
    </div>
    <span class="badge lavender"><i class="fa-solid fa-circle-check"></i> Verified listener</span>`;
  grid.appendChild(card);
});

/* ---------- Simulated matching ---------- */
let currentListener = null;
let sessionActive = false;

const ssMessages = document.getElementById('ss-messages');
const ssInput = document.getElementById('ss-input');

function addSSMessage(role, text) {
  const isUser = role === 'user';
  const row = document.createElement('div');
  row.className = `msg-row ${isUser ? 'user' : 'assistant'}`;
  row.innerHTML = isUser
    ? `<div><div class="msg-bubble">${text}</div><div class="msg-time">${formatTime(new Date().toISOString())}</div></div>
       <span class="avatar avatar-36" data-user-initial>U</span>`
    : `<span class="avatar avatar-36" style="background: var(--primary-soft)">${currentListener.initial}</span>
       <div><div class="msg-bubble">${text}</div><div class="msg-time">${formatTime(new Date().toISOString())}</div></div>`;
  ssMessages.appendChild(row);
  ssMessages.scrollTop = ssMessages.scrollHeight;
}

document.getElementById('find-listener-btn').addEventListener('click', () => {
  showStage('searching');
  // Search for 2.5s, then show a simulated match.
  setTimeout(() => {
    currentListener =
      LISTENERS[Math.floor(Math.random() * LISTENERS.length)];
    sessionActive = true;

    document.getElementById('listener-avatar').textContent = currentListener.initial;
    document.getElementById('listener-avatar').style.background =
      currentListener.color;
    document.getElementById('listener-name').textContent = currentListener.name;
    document.getElementById('listener-bio').textContent = currentListener.bio;
    document.getElementById('listener-topics').innerHTML = currentListener.topics
      .map((t) => `<span class="badge">${t}</span>`)
      .join('');

    ssMessages.innerHTML = '';
    addSSMessage(
      'assistant',
      `Hi, I'm ${currentListener.name}. I'm glad you're here. This is a gentle space — take your time. What's been going on?`
    );
    showStage('session');
    showToast('Listener found. This is a simulated demo session.');
  }, 2500);
});

/* ---------- Demo conversation replies ---------- */
const SS_REPLIES = [
  "That sounds like a lot to hold. I'm really glad you shared that with me.",
  'I hear you. It takes courage to say that out loud. How long have you been feeling this way?',
  "Thank you for trusting me with that. You don't have to have the right words — whatever comes out is okay.",
  "That makes complete sense. Anyone carrying that would feel tired. What's helped you get through days like this before?",
  'I may not have all the answers, but I want you to know you were heard today. Truly.',
];

function sendSS() {
  const text = ssInput.value.trim();
  if (!text) return;
  addSSMessage('user', text);
  ssInput.value = '';

  setTimeout(() => {
    addSSMessage(
      'assistant',
      SS_REPLIES[Math.floor(Math.random() * SS_REPLIES.length)]
    );
  }, 1400);
}

document.getElementById('ss-send-btn').addEventListener('click', sendSS);
ssInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') sendSS();
});

/* ---------- Session controls ---------- */
document.getElementById('end-session-btn').addEventListener('click', () => {
  sessionActive = false;
  showStage('intro');
  showToast('Session ended. Take care of yourself.');
});

document.getElementById('report-btn').addEventListener('click', () => {
  showToast('User reported. Our (demo) moderation team has been notified.', 'success');
});

document.getElementById('block-btn').addEventListener('click', () => {
  showToast(`${currentListener?.name || 'User'} has been blocked in this demo.`);
  showStage('intro');
});

/* ---------- Init ---------- */
showStage('intro');
