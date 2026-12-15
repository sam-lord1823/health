/* ============================================
   storage.js — localStorage helper layer
   All demo data for MindCare AI lives here.
   ============================================ */

const PREFIX = 'mindcare_';

/** Read a value (JSON) from localStorage. Returns fallback when missing. */
export function getData(key, fallback = null) {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    return raw === null ? fallback : JSON.parse(raw);
  } catch {
    return fallback;
  }
}

/** Save a value (JSON-serialised) under a key. */
export function saveData(key, value) {
  localStorage.setItem(PREFIX + key, JSON.stringify(value));
}

/** Update part of a stored object (shallow merge). */
export function updateData(key, patch, fallback = {}) {
  const current = getData(key, fallback);
  const next = { ...current, ...patch };
  saveData(key, next);
  return next;
}

/** Remove a key from localStorage. */
export function removeData(key) {
  localStorage.removeItem(PREFIX + key);
}

/** Wipe every MindCare demo key. */
export function clearAllData() {
  Object.keys(localStorage)
    .filter((k) => k.startsWith(PREFIX))
    .forEach((k) => localStorage.removeItem(k));
}

/* ---------- Domain-specific helpers ---------- */

/** Currently signed-in demo user (or null). */
export function getCurrentUser() {
  return getData('session', null);
}

/** Mood entries: array newest-first. */
export function getMoods() {
  return getData('moods', []);
}

export function saveMood(entry) {
  const moods = getMoods();
  moods.unshift(entry);
  saveData('moods', moods);
}

/** Lifestyle entries keyed by date string YYYY-MM-DD. */
export function getLifestyle() {
  return getData('lifestyle', {});
}

export function saveLifestyle(dateKey, entry) {
  const all = getLifestyle();
  all[dateKey] = entry;
  saveData('lifestyle', all);
}

/** Journal entries: array newest-first. */
export function getJournalEntries() {
  return getData('journal', []);
}

export function saveJournalEntries(entries) {
  saveData('journal', entries);
}

/** Chat conversations: array of {id, title, updated, messages: []}. */
export function getConversations() {
  return getData('conversations', []);
}

export function saveConversations(convs) {
  saveData('conversations', convs);
}

/** User profile (name, email, preferences). */
export function getProfile() {
  return getData('profile', null);
}

export function saveProfile(profile) {
  saveData('profile', profile);
}

/** Registered demo accounts: { email: {name, password} } */
export function getAccounts() {
  return getData('accounts', {});
}

export function saveAccounts(accounts) {
  saveData('accounts', accounts);
}

/** App preferences (theme, notifications, privacy). */
export function getPreferences() {
  return getData('preferences', {
    theme: 'light',
    notifications: { daily: true, weekly: true, tips: false },
    privacy: { profileVisible: true, analytics: true },
  });
}

export function savePreferences(prefs) {
  saveData('preferences', prefs);
}

/** Seed a gentle set of demo data for first-run visitors. */
export function seedDemoData(name = 'Samrat') {
  if (getData('seeded', false)) return;

  saveProfile({
    name,
    email: 'samrat@mindcare.demo',
    avatarInitial: name.charAt(0).toUpperCase(),
  });

  // A week of plausible mood entries (past 7 days).
  const moodTypes = ['Happy', 'Calm', 'Neutral', 'Sad', 'Anxious'];
  const moods = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    moods.push({
      id: 'seed-mood-' + i,
      mood: moodTypes[i % moodTypes.length],
      intensity: 4 + ((i * 3) % 6),
      note: '',
      date: d.toISOString(),
    });
  }
  saveData('moods', moods);

  // A week of lifestyle rows.
  const lifestyle = {};
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    lifestyle[d.toISOString().slice(0, 10)] = {
      age: 22,
      sleep: 6 + ((i % 3) * 0.5),
      water: 1.5 + ((i % 4) * 0.3),
      work: 7,
      free: 3,
      stress: (i % 5) + 1,
      activity: 30 + ((i % 3) * 20),
    };
  }
  saveData('lifestyle', lifestyle);

  // Two starter journal entries.
  const now = new Date().toISOString();
  saveData('journal', [
    {
      id: 'seed-j1',
      title: 'A calm start',
      text: 'Woke up early today and had tea by the window. Small quiet moments like this make the day lighter.',
      mood: 'Calm',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'seed-j2',
      title: 'Busy but balanced',
      text: 'Work was hectic, but I went for a walk in the evening. Reminding myself that balance is built, not found.',
      mood: 'Happy',
      createdAt: now,
      updatedAt: now,
    },
  ]);

  saveData('seeded', true);
}
