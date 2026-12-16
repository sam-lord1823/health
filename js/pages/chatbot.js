/* Chatbot: sends each user message to the n8n AI webhook (POST) and renders
   the reply that comes back. No canned responses — every answer is generated
   by the workflow. */

import {
  initAppShell,
  showToast,
  applyTheme,
  formatTime,
} from '../main.js';
import {
  getConversations,
  createConversation,
  saveConversation,
  deleteConversation,
} from '../storage.js';

applyTheme();
const user = initAppShell('chatbot');

/* ============================================================
   n8n AI backend
   ============================================================ */
const WEBHOOK_URL =
  'https://srijita.app.n8n.cloud/webhook/00c86dbe-f723-4e31-ab71-0f8d1f9e64ab';

/* An AI model answers behind this webhook, so allow a generous window. */
const REQUEST_TIMEOUT_MS = 60000;

/* Pull the assistant's text out of whatever shape the workflow returns.
   This workflow answers with [{ output: "…" }]. */
function extractReply(data) {
  if (data == null) return null;
  if (typeof data === 'string') return data.trim() || null;

  if (Array.isArray(data)) {
    for (const item of data) {
      const text = extractReply(item);
      if (text) return text;
    }
    return null;
  }

  if (typeof data === 'object') {
    for (const key of ['output', 'text', 'reply', 'message', 'response', 'answer']) {
      const value = data[key];
      if (typeof value === 'string' && value.trim()) return value.trim();
    }
  }
  return null;
}

/* POST the message and resolve with the assistant's reply text.
   Throws a user-readable Error when the webhook can't be used. */
async function requestAIReply(text) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const res = await fetch(WEBHOOK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: text, chatInput: text }),
      signal: controller.signal,
    });

    if (!res.ok) {
      throw new Error(`The AI service replied with an error (HTTP ${res.status}).`);
    }

    const raw = (await res.text()).trim();
    if (!raw) throw new Error('The AI service returned an empty response.');

    let data;
    try {
      data = JSON.parse(raw);
    } catch {
      data = raw;
    }

    const reply = extractReply(data);
    if (!reply) throw new Error('The AI service did not return any reply text.');
    return reply;
  } finally {
    clearTimeout(timer);
  }
}

/* ============================================================
   Markdown → HTML (the AI answers in Markdown)
   ============================================================ */
const escapeHtml = (text) =>
  String(text).replace(
    /[&<>"']/g,
    (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch])
  );

/* Bold, italics and inline code. Input is already HTML-escaped. */
const inlineMarkdown = (text) =>
  text
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*])\*([^*]+)\*/g, '$1<em>$2</em>');

/* Headings, lists, rules and paragraphs. */
function renderMarkdown(markdown) {
  const lines = escapeHtml(markdown).split(/\r?\n/);
  const html = [];
  let listType = null;

  const closeList = () => {
    if (listType) {
      html.push(`</${listType}>`);
      listType = null;
    }
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();

    if (!line) {
      closeList();
      continue;
    }

    // Rule: ***, --- or ___
    if (/^([-*_])\1{2,}$/.test(line)) {
      closeList();
      html.push('<hr />');
      continue;
    }

    // Heading: ### Something
    const heading = /^(#{1,6})\s+(.*)$/.exec(line);
    if (heading) {
      closeList();
      const level = Math.min(heading[1].length + 2, 6);
      html.push(`<h${level}>${inlineMarkdown(heading[2])}</h${level}>`);
      continue;
    }

    // Bullet: * item, - item, + item
    const bullet = /^[-*+]\s+(.*)$/.exec(line);
    if (bullet) {
      if (listType !== 'ul') {
        closeList();
        html.push('<ul>');
        listType = 'ul';
      }
      html.push(`<li>${inlineMarkdown(bullet[1])}</li>`);
      continue;
    }

    // Numbered: 1. item
    const numbered = /^\d+[.)]\s+(.*)$/.exec(line);
    if (numbered) {
      if (listType !== 'ol') {
        closeList();
        html.push('<ol>');
        listType = 'ol';
      }
      html.push(`<li>${inlineMarkdown(numbered[1])}</li>`);
      continue;
    }

    closeList();
    html.push(`<p>${inlineMarkdown(line)}</p>`);
  }

  closeList();
  return html.join('');
}

/* ============================================================
   State
   ============================================================ */
let conversations = [];
let activeId = null;
let sending = false;

const messagesEl = document.getElementById('chat-messages');
const inputEl = document.getElementById('chat-input');
const sendBtn = document.getElementById('send-btn');
const listEl = document.getElementById('conv-list');
const statusTextEl = document.getElementById('chat-status-text');

const activeConv = () => conversations.find((c) => c.id === activeId);
const userInitial = user ? user.name.charAt(0).toUpperCase() : 'U';

/* ============================================================
   Rendering
   ============================================================ */
function messageHTML(msg) {
  const time = `<div class="msg-time">${escapeHtml(msg.time)}</div>`;

  if (msg.role === 'user') {
    return `
      <div class="msg-row user">
        <div>
          <div class="msg-bubble">${escapeHtml(msg.text)}</div>
          ${time}
        </div>
        <span class="avatar avatar-36" data-user-initial>${escapeHtml(msg.initial)}</span>
      </div>`;
  }

  const body = msg.error
    ? `<div class="msg-bubble error-bubble"><i class="fa-solid fa-triangle-exclamation"></i> ${escapeHtml(msg.text)}</div>`
    : `<div class="msg-bubble md-body">${renderMarkdown(msg.text)}</div>`;

  return `
    <div class="msg-row assistant">
      <span class="avatar avatar-36" style="background: var(--grad-primary); color: #fff"><i class="fa-solid fa-robot"></i></span>
      <div>
        ${body}
        ${time}
      </div>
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

  messagesEl.innerHTML = msgs.map(messageHTML).join('');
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
      <div class="chat-history-item ${c.id === activeId ? 'active' : ''}" data-id="${escapeHtml(c.id)}">
        <i class="fa-regular fa-message"></i>
        <span style="flex:1; overflow:hidden; text-overflow:ellipsis; white-space:nowrap">${escapeHtml(c.title)}</span>
        <button class="del" data-del="${escapeHtml(c.id)}" aria-label="Delete conversation"><i class="fa-solid fa-xmark"></i></button>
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
    btn.addEventListener('click', async (e) => {
      e.stopPropagation();
      const id = btn.dataset.del;
      try {
        await deleteConversation(id);
      } catch (err) {
        showToast(err.message, 'error');
        return;
      }
      conversations = conversations.filter((c) => c.id !== id);
      if (activeId === id) activeId = conversations[0]?.id || null;
      renderConvList();
      renderMessages();
    });
  });
}

/* ============================================================
   Sending flow
   ============================================================ */
async function ensureConversation(firstText) {
  if (activeId) return;
  const conv = await createConversation(firstText.slice(0, 34) || 'New conversation');
  conversations.unshift(conv);
  activeId = conv.id;
}

async function pushMessage(role, text, extra = {}) {
  await ensureConversation(text);
  const conv = activeConv();
  conv.messages.push({
    role,
    text,
    time: formatTime(new Date().toISOString()),
    initial: userInitial,
    ...extra,
  });
  conv.updated = Date.now();
  try {
    await saveConversation(conv);
  } catch (err) {
    showToast('Could not save this conversation.', 'error');
    console.error('[chatbot] failed to save conversation:', err);
  }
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

function setSending(isSending) {
  sending = isSending;
  sendBtn.disabled = isSending;
  sendBtn.style.opacity = isSending ? '0.6' : '';
  sendBtn.style.cursor = isSending ? 'not-allowed' : '';
  statusTextEl.textContent = isSending ? 'Thinking…' : 'Always here to listen';
}

async function sendMessage() {
  if (sending) return;

  const text = inputEl.value.trim();
  if (!text) return;

  inputEl.value = '';
  setSending(true);

  try {
    await pushMessage('user', text);
  } catch (err) {
    setSending(false);
    showToast(err.message, 'error');
    return;
  }

  showTyping();

  try {
    const reply = await requestAIReply(text);
    hideTyping();
    await pushMessage('assistant', reply);
  } catch (err) {
    hideTyping();
    const message =
      err.name === 'AbortError'
        ? 'The AI service took too long to respond. Please try again.'
        : err.message || 'Something went wrong while contacting the AI service.';

    await pushMessage('assistant', message, { error: true });
    showToast('Could not reach the AI service.', 'error');
    console.error('[chatbot] webhook request failed:', err);
  } finally {
    setSending(false);
    inputEl.focus();
  }
}

sendBtn.addEventListener('click', sendMessage);
inputEl.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    sendMessage();
  }
});

/* ============================================================
   New / clear conversation
   ============================================================ */
document.getElementById('new-conv-btn').addEventListener('click', () => {
  activeId = null;
  renderConvList();
  renderMessages();
  inputEl.focus();
});

document.getElementById('clear-conv-btn').addEventListener('click', async () => {
  const conv = activeConv();
  if (!conv) {
    showToast('No active conversation to clear.', 'error');
    return;
  }
  try {
    await deleteConversation(conv.id);
  } catch (err) {
    showToast(err.message, 'error');
    return;
  }
  conversations = conversations.filter((c) => c.id !== activeId);
  activeId = null;
  renderConvList();
  renderMessages();
  showToast('Conversation cleared.');
});

/* ============================================================
   Conversation starters
   ============================================================ */
const STARTERS = [
  "I've been feeling stressed lately.",
  'I want to improve my sleep.',
  'Can I talk about something?',
  'I feel lonely.',
];

const startersEl = document.getElementById('starters');
STARTERS.forEach((text) => {
  const btn = document.createElement('button');
  btn.className = 'mood-chip';
  btn.style.border = 'none';
  btn.style.cursor = 'pointer';
  btn.textContent = text;
  btn.addEventListener('click', () => {
    if (sending) return;
    inputEl.value = text;
    sendMessage();
  });
  startersEl.appendChild(btn);
});

/* ============================================================
   Init
   ============================================================ */
async function init() {
  try {
    conversations = await getConversations();
  } catch (err) {
    showToast(err.message, 'error');
  }
  activeId = conversations[0]?.id || null;
  renderConvList();
  renderMessages();
}

init();
