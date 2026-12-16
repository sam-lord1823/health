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
  createJournalEntry,
  updateJournalEntry,
  deleteJournalEntry,
} from '../storage.js';

applyTheme();
initAppShell('journal');
initModals();

let entries = [];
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
  metaEl.textContent = `Created ${formatDate(entry.createdAt)} at ${formatTime(entry.createdAt)}${entry.updatedAt !== entry.createdAt ? ' — edited' : ''}`;
  renderList();
}

/* ---------- Save ---------- */
saveBtn.addEventListener('click', async () => {
  const title = titleEl.value.trim();
  const text = textEl.value.trim();

  if (!title && !text) {
    showToast('Write a title or some text before saving.', 'error');
    return;
  }

  try {
    if (editingId) {
      await updateJournalEntry(editingId, { title, text, mood: moodEl.value });
      showToast('Entry updated.');
    } else {
      await createJournalEntry({ title, text, mood: moodEl.value });
      showToast('Entry saved to your journal.');
    }
    entries = await getJournalEntries();
    clearEditor();
  } catch (err) {
    showToast(err.message, 'error');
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

document.getElementById('confirm-delete-btn').addEventListener('click', async () => {
  try {
    await deleteJournalEntry(deleteTargetId);
    entries = await getJournalEntries();
    if (editingId === deleteTargetId) clearEditor();
    else renderList();
    closeModal('delete-modal');
    showToast('Entry deleted.');
  } catch (err) {
    showToast(err.message, 'error');
  }
});

/* ---------- Filters ---------- */
searchEl.addEventListener('input', renderList);
moodFilterEl.addEventListener('change', renderList);

/* ---------- URL search param (from dashboard search) ---------- */
const urlQ = new URLSearchParams(window.location.search).get('search');
if (urlQ) searchEl.value = urlQ;

/* ---------- Init: load only this user's entries ---------- */
getJournalEntries()
  .then((rows) => {
    entries = rows;
    renderList();
  })
  .catch((err) => showToast(err.message, 'error'));
