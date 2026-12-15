/* Journal: create, edit, delete, search, filter entries. */

import {
  initAppShell,
  showToast,
  applyTheme,
  initModals,
  closeModal,
  formatDate,
  formatTime,
} from '../main.js';
import {
  getJournalEntries,
  saveJournalEntries,
} from '../storage.js';

applyTheme();
initAppShell('journal');
initModals();

let entries = getJournalEntries();
let editingId = null;
let deleteTargetId = null;

/* ---------- Elements ---------- */
const listEl = document.getElementById('journal-list');
const searchEl = document.getElementById('journal-search');
const moodFilterEl = document.getElementById('journal-mood-filter');
const titleEl = document.getElementById('entry-title');
const textEl = document.getElementById('entry-text');
const moodEl = document.getElementById('entry-mood');
const metaEl = document.getElementById('entry-meta');
const saveBtn = document.getElementById('save-entry-btn');

/* ---------- Filtering ---------- */
function filteredEntries() {
  const q = searchEl.value.trim().toLowerCase();
  const mood = moodFilterEl.value;
  return entries.filter((e) => {
    const matchesQ =
      !q || e.title.toLowerCase().includes(q) || e.text.toLowerCase().includes(q);
    const matchesMood = !mood || e.mood === mood;
    return matchesQ && matchesMood;
  });
}

/* ---------- Render list ---------- */
function renderList() {
  const visible = filteredEntries();

  if (!visible.length) {
    const anyAtAll = entries.length > 0;
    listEl.innerHTML = `
      <div class="empty-state">
        <i class="fa-solid ${anyAtAll ? 'fa-magnifying-glass' : 'fa-feather'}"></i>
        <h3>${anyAtAll ? 'No matches found' : 'Your journal is empty'}</h3>
        <p>${
          anyAtAll
            ? 'Try a different search or mood filter.'
            : 'Write your first entry — your future self will thank you.'
        }</p>
      </div>`;
    return;
  }

  listEl.innerHTML = visible
    .map(
      (e) => `
      <div class="journal-item ${e.id === editingId ? 'active' : ''}" data-id="${e.id}">
        <div class="j-title">${e.title || 'Untitled'}</div>
        <div class="j-preview">${e.text.slice(0, 70) || 'No content'}</div>
        <div class="j-meta">
          <span class="mood-chip" style="padding: 3px 10px; font-size: 0.72rem">${e.mood || 'No mood'}</span>
          <span>${formatDate(e.createdAt)}</span>
        </div>
      </div>`
    )
    .join('');

  listEl.querySelectorAll('.journal-item').forEach((item) => {
    item.addEventListener('click', () => loadEntry(item.dataset.id));
  });
}

/* ---------- Editor ---------- */
function clearEditor() {
  editingId = null;
  titleEl.value = '';
  textEl.value = '';
  moodEl.value = '';
  metaEl.textContent = 'Not editing — start a new entry or pick one from the list.';
  renderList();
}

function loadEntry(id) {
  const entry = entries.find((e) => e.id === id);
  if (!entry) return;
  editingId = id;
  titleEl.value = entry.title;
  textEl.value = entry.text;
  moodEl.value = entry.mood || '';
  metaEl.textContent = `Created ${formatDate(entry.createdAt)} at ${formatTime(entry.createdAt)}${entry.updated !== entry.createdAt ? ' — edited' : ''}`;
  renderList();
}

/* ---------- Save ---------- */
saveBtn.addEventListener('click', () => {
  const title = titleEl.value.trim();
  const text = textEl.value.trim();

  if (!title && !text) {
    showToast('Write a title or some text before saving.', 'error');
    return;
  }

  const now = new Date().toISOString();
  if (editingId) {
    const entry = entries.find((e) => e.id === editingId);
    entry.title = title || 'Untitled';
    entry.text = text;
    entry.mood = moodEl.value;
    entry.updated = now;
    showToast('Entry updated.');
  } else {
    entries.unshift({
      id: 'j-' + Date.now(),
      title: title || 'Untitled',
      text,
      mood: moodEl.value,
      createdAt: now,
      updatedAt: now,
    });
    showToast('Entry saved to your journal.');
  }

  saveJournalEntries(entries);
  const savedId = editingId;
  clearEditor();
  if (savedId) {
    // Keep highlight logic simple after save.
    renderList();
  }
});

document.getElementById('cancel-entry-btn').addEventListener('click', clearEditor);

/* ---------- New entry ---------- */
document.getElementById('new-entry-btn').addEventListener('click', () => {
  clearEditor();
  titleEl.focus();
  metaEl.textContent = 'New entry — started just now.';
});

/* ---------- Delete ---------- */
listEl.addEventListener('dblclick', (e) => {
  // Double-click a list item to open delete confirmation quickly.
  const item = e.target.closest('.journal-item');
  if (item) requestDelete(item.dataset.id);
});

// Also expose delete via editor: shift+click trash icon isn't built in;
// double-click is the delete gesture, documented in the empty state tip.

function requestDelete(id) {
  deleteTargetId = id;
  document.getElementById('delete-modal').classList.add('open');
}

document.getElementById('confirm-delete-btn').addEventListener('click', () => {
  entries = entries.filter((e) => e.id !== deleteTargetId);
  saveJournalEntries(entries);
  if (editingId === deleteTargetId) clearEditor();
  else renderList();
  closeModal('delete-modal');
  showToast('Entry deleted.');
});

/* ---------- Filters ---------- */
searchEl.addEventListener('input', renderList);
moodFilterEl.addEventListener('change', renderList);

/* ---------- URL search param (from dashboard search) ---------- */
const urlQ = new URLSearchParams(window.location.search).get('search');
if (urlQ) searchEl.value = urlQ;

/* ---------- Init ---------- */
renderList();
