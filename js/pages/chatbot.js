/* Chatbot: predefined supportive responses, typing animation, history. */

import {
  initAppShell,
  showToast,
  applyTheme,
  formatTime,
} from '../main.js';
import {
  getConversations,
  saveConversations,
} from '../storage.js';

applyTheme();
const user = initAppShell('chatbot');

/* ---------- Response engine (keyword matching) ---------- */
const RESPONSES = [
  {
    keywords: ['stress', 'stressed', 'overwhelm', 'pressure', 'burnout'],
    replies: [
      "I'm sorry you're feeling stressed. That sounds heavy to carry. Sometimes naming what's stressing us takes a little of its power away. What's weighing on you most right now?",
      'Stress can build up quietly until it feels like too much. Have you had a real break today, even a short one?',
    ],
  },
  {
    keywords: ['sleep', 'insomnia', 'tired', 'exhausted', 'rest'],
    replies: [
      'Rest matters so much for how we feel. A calm wind-down routine — dim lights, no screens, slow breathing — can gently signal your body it\u2019s safe to rest. What does your evening usually look like?',
      'Being tired all the time is your mind asking for care, not more effort. Try keeping a consistent sleep time for a few nights and notice how you feel.',
    ],
  },
  {
    keywords: ['lonely', 'alone', 'isolated', 'no one', 'nobody'],
    replies: [
      'Feeling lonely can be really painful, and I\u2019m glad you told me. You reached out here, and that took courage. Would you like to write about it in your journal, or visit SafeSpace to feel a bit more connected?',
      'Loneliness is something so many of us feel but rarely say out loud. Thank you for sharing it with me. What would feeling a little more connected look like for you?',
    ],
  },
  {
    keywords: ['anxious', 'anxiety', 'worry', 'worried', 'nervous', 'panic'],
    replies: [
      'Anxiety can make everything feel urgent. Let\u2019s slow down together: try breathing in for 4 seconds, holding for 7, and out for 8. Even two rounds can help your body settle.',
      'It sounds like your mind is working hard to protect you. What\u2019s one small thing within your control right now that might bring a little ease?',
    ],
  },
  {
    keywords: ['sad', 'down', 'unhappy', 'depress', 'cry', 'low'],
    replies: [
      'I\u2019m really sorry you\u2019re feeling this way. Your feelings are valid, and it\u2019s okay to not be okay. Would you like to put some of it into words? I\u2019m listening.',
      'Thank you for trusting me with that. Low days are hard. Be gentle with yourself today — small comforts count.',
    ],
  },
  {
    keywords: ['happy', 'good', 'great', 'excited', 'grateful', 'wonderful'],
    replies: [
      'That\u2019s wonderful to hear! I\u2019d love to hear more — what made today feel good?',
      'Love that energy. Maybe capture this moment in your journal so future-you can look back on it.',
    ],
  },
  {
    keywords: ['angry', 'mad', 'furious', 'frustrated', 'annoyed'],
    replies: [
      'Anger often shows up when something important to us feels threatened. It\u2019s okay to feel it. What do you think triggered it?',
      'That sounds frustrating. Sometimes naming the feeling out loud — like you just did — takes a little heat out of it.',
    ],
  },
  {
    keywords: ['talk', 'listen', 'share', 'someone', 'about something'],
    replies: [
      'Of course you can talk to me. This is your space — no judgment, no rushing. What\u2019s on your mind?',
      'I\u2019m here and I\u2019m listening. Take your time; start wherever feels right.',
    ],
  },
  {
    keywords: ['journal', 'write', 'writing'],
    replies: [
      'Journaling is a beautiful way to untangle thoughts. Even three sentences can help. You can open My Journal from the sidebar whenever you\u2019re ready.',
    ],
  },
  {
    keywords: ['hello', 'hi', 'hey', 'good morning', 'good evening'],
    replies: [
      `Hello${user ? ' ' + user.name : ''}! It\u2019s good to see you. How are you feeling today?`,
      'Hi there! I\u2019m glad you stopped by. What\u2019s on your mind?',
    ],
  },
  {
    keywords: ['thank', 'thanks'],
    replies: [
      'You\u2019re very welcome. Taking time for your mind is something to be proud of.',
    ],
  },
];

const FALLBACKS = [
  'I hear you. Tell me a little more about that — I\u2019m listening.',
  'That sounds important. How has it been affecting your day?',
  'Thank you for sharing that with me. What would feel most helpful right now — talking it through, or finding a moment of calm?',
];

const CRISIS_REPLY =
  'I\u2019m really glad you told me. Please remember: you deserve support from people who can truly help. If you are in immediate danger or having thoughts of harming yourself, please reach out to your local emergency services or a crisis helpline right now. You matter.';

const hasCrisisSignals = (text) =>
  /(suicide|kill myself|end it all|self[- ]?harm|hurt myself|don'?t want to (live|be here))/i.test(
    text
  );

function generateReply(text) {
  const lower = text.toLowerCase();
  if (hasCrisisSignals(lower)) return CRISIS_REPLY;

  const matches = RESPONSES.filter((r) =>
    r.keywords.some((k) => lower.includes(k))
  );
  if (matches.length) {
    const pick = matches[Math.floor(Math.random() * matches.length)];
    return pick.replies[Math.floor(Math.random() * pick.replies.length)];
  }
  return FALLBACKS[Math.floor(Math.random() * FALLBACKS.length)];
}

/* ---------- State ---------- */
let conversations = getConversations();
let activeId = conversations[0]?.id || null;

const messagesEl = document.getElementById('chat-messages');
const inputEl = document.getElementById('chat-input');
const listEl = document.getElementById('conv-list');

const activeConv = () => conversations.find((c) => c.id === activeId);

/* ---------- Rendering ---------- */
function messageHTML(msg, isUser) {
  return `
    <div class="msg-row ${isUser ? 'user' : 'assistant'}">
      ${
        isUser
          ? `<div><div class="msg-bubble">${msg.text}</div><div class="msg-time">${msg.time}</div></div>
             <span class="avatar avatar-36" data-user-initial>${msg.initial}</span>`
          : `<span class="avatar avatar-36" style="background: var(--grad-primary); color: #fff"><i class="fa-solid fa-robot"></i></span>
             <div><div class="msg-bubble">${msg.text}</div><div class="msg-time">${msg.time}</div></div>`
      }
    </div>`;
}

function renderMessages() {
  const conv = activeConv();
  const msgs = conv ? conv.messages : [];
  if (!msgs.length) {
    messagesEl.innerHTML = `
      <div class="empty-state">
        <i class="fa-solid fa-comments"></i>
        <h3>Say hello</h3>
        <p>Your conversation with the companion will appear here.</p>
      </div>`;
    return;
  }
  messagesEl.innerHTML = msgs
    .map((m) => messageHTML(m, m.role === 'user'))
    .join('');
  messagesEl.scrollTop = messagesEl.scrollHeight;
}

function renderConvList() {
  if (!conversations.length) {
    listEl.innerHTML = `<p class="muted" style="font-size: 0.86rem; padding: 8px">No conversations yet. Start talking to create one.</p>`;
    return;
  }
  listEl.innerHTML = conversations
    .map(
      (c) => `
      <div class="chat-history-item ${c.id === activeId ? 'active' : ''}" data-id="${c.id}">
        <i class="fa-regular fa-message"></i>
        <span style="flex:1; overflow:hidden; text-overflow:ellipsis; white-space:nowrap">${c.title}</span>
        <button class="del" data-del="${c.id}" aria-label="Delete conversation"><i class="fa-solid fa-xmark"></i></button>
      </div>`
    )
    .join('');

  listEl.querySelectorAll('.chat-history-item').forEach((item) => {
    item.addEventListener('click', (e) => {
      if (e.target.closest('[data-del]')) return;
      activeId = item.dataset.id;
      renderConvList();
      renderMessages();
    });
  });

  listEl.querySelectorAll('[data-del]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      conversations = conversations.filter((c) => c.id !== btn.dataset.del);
      if (activeId === btn.dataset.del) activeId = conversations[0]?.id || null;
      saveConversations(conversations);
      renderConvList();
      renderMessages();
    });
  });
}

/* ---------- Sending flow ---------- */
function ensureConversation(firstText) {
  if (activeId) return;
  const conv = {
    id: 'conv-' + Date.now(),
    title: firstText.slice(0, 34) || 'New conversation',
    updated: Date.now(),
    messages: [],
  };
  conversations.unshift(conv);
  activeId = conv.id;
}

function pushMessage(role, text) {
  ensureConversation(text);
  const conv = activeConv();
  conv.messages.push({
    role,
    text,
    time: formatTime(new Date().toISOString()),
    initial: user ? user.name.charAt(0).toUpperCase() : 'U',
  });
  conv.updated = Date.now();
  saveConversations(conversations);
  renderMessages();
  renderConvList();
}

function showTyping() {
  const row = document.createElement('div');
  row.className = 'msg-row assistant';
  row.id = 'typing-row';
  row.innerHTML = `
    <span class="avatar avatar-36" style="background: var(--grad-primary); color: #fff"><i class="fa-solid fa-robot"></i></span>
    <div class="msg-bubble typing-indicator"><span></span><span></span><span></span></div>`;
  messagesEl.appendChild(row);
  messagesEl.scrollTop = messagesEl.scrollHeight;
}

function hideTyping() {
  document.getElementById('typing-row')?.remove();
}

function sendMessage() {
  const text = inputEl.value.trim();
  if (!text) return;

  inputEl.value = '';
  pushMessage('user', text);

  // Simulated thinking delay with typing indicator.
  setTimeout(() => {
    showTyping();
    const reply = generateReply(text);
    setTimeout(() => {
      hideTyping();
      pushMessage('assistant', reply);
    }, 1200 + Math.random() * 900);
  }, 350);
}

document.getElementById('send-btn').addEventListener('click', sendMessage);
inputEl.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') sendMessage();
});

/* ---------- New / clear conversation ---------- */
document.getElementById('new-conv-btn').addEventListener('click', () => {
  activeId = null;
  renderConvList();
  renderMessages();
  inputEl.focus();
});

document.getElementById('clear-conv-btn').addEventListener('click', () => {
  if (!activeConv()) {
    showToast('No active conversation to clear.', 'error');
    return;
  }
  conversations = conversations.filter((c) => c.id !== activeId);
  activeId = null;
  saveConversations(conversations);
  renderConvList();
  renderMessages();
  showToast('Conversation cleared.');
});

/* ---------- Conversation starters ---------- */
const STARTERS = [
  "I've been feeling stressed lately.",
  'I want to improve my sleep.',
  'Can I talk about something?',
  'I feel lonely.',
];
const startersEl = document.getElementById('starters');
STARTERS.forEach((s) => {
  const btn = document.createElement('button');
  btn.className = 'mood-chip';
  btn.style.border = 'none';
  btn.style.cursor = 'pointer';
  btn.textContent = s;
  btn.addEventListener('click', () => {
    inputEl.value = s;
    sendMessage();
  });
  startersEl.appendChild(btn);
});

/* ---------- Init ---------- */
renderConvList();
renderMessages();
