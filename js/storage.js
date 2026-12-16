/* ============================================
   storage.js — data access layer

   Two kinds of data live here.

   1. Device-level data kept in localStorage:
      the signed-in session cache, the profile,
      app preferences, and the locally-drafted
      expert appointments. These stay synchronous.

   2. Per-user data kept in Supabase, so every
      account only ever sees its own rows:
      moods, lifestyle, journal entries and chat
      conversations. These are asynchronous —
      always `await` them, and wrap them in
      try/catch so a failure can surface a toast.
   ============================================ */

import { supabase } from './supabase.js';

const PREFIX = 'mindcare_';

const NOT_CONFIGURED =
  'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.local, then restart the dev server.';

/* ---------- localStorage helpers ---------- */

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

/** Wipe every MindCare localStorage key. */
export function clearAllData() {
  Object.keys(localStorage)
    .filter((k) => k.startsWith(PREFIX))
    .forEach((k) => localStorage.removeItem(k));
}

/* ---------- Session cache, profile, preferences (localStorage) ---------- */

/** Currently signed-in user as cached at login (or null). */
export function getCurrentUser() {
  return getData('session', null);
}

/** User profile (name, email, preferences). */
export function getProfile() {
  return getData('profile', null);
}

export function saveProfile(profile) {
  saveData('profile', profile);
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

/* ============================================
   Supabase helpers
   ============================================ */

/** Resolve the id of the signed-in Supabase user, or throw a readable error. */
async function requireUserId() {
  if (!supabase) throw new Error(NOT_CONFIGURED);

  const { data, error } = await supabase.auth.getUser();
  if (error) throw new Error('Your session has expired. Please log in again.');

  const id = data?.user?.id;
  if (!id) throw new Error('Please log in to continue.');

  return id;
}

/** Unwrap a Supabase response, turning an error into a thrown Error. */
function unwrap({ data, error }) {
  if (!error) return data;

  // The tables are created by the migration in supabase/migrations.
  // Until that SQL is run, every query fails with PGRST205.
  if (error.code === 'PGRST205' || /could not find the table/i.test(error.message)) {
    throw new Error(
      'The database tables are missing. Run the SQL in supabase/migrations/20261217120000_create_user_data_tables.sql in your Supabase SQL Editor, then reload.'
    );
  }

  throw new Error(error.message);
}

/* ---------- Moods ---------- */

/** Mood entries for the signed-in user, newest first. */
export async function getMoods() {
  const userId = await requireUserId();

  const rows = unwrap(
    await supabase
      .from('mood_entries')
      .select('id, mood, intensity, note, created_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
  );

  return rows.map((r) => ({
    id: r.id,
    mood: r.mood,
    intensity: r.intensity,
    note: r.note,
    date: r.created_at,
  }));
}

/** Insert one mood entry for the signed-in user. */
export async function saveMood(entry) {
  const userId = await requireUserId();

  unwrap(
    await supabase.from('mood_entries').insert({
      user_id: userId,
      mood: entry.mood,
      intensity: Number(entry.intensity) || 5,
      note: entry.note || '',
      created_at: entry.date || new Date().toISOString(),
    })
  );
}

/* ---------- Lifestyle ---------- */

/** Lifestyle rows for the signed-in user, keyed by "YYYY-MM-DD". */
export async function getLifestyle() {
  const userId = await requireUserId();

  const rows = unwrap(
    await supabase
      .from('lifestyle_entries')
      .select('entry_date, age, sleep, water, work, free, stress, activity')
      .eq('user_id', userId)
  );

  const byDate = {};
  rows.forEach((r) => {
    byDate[r.entry_date] = {
      age: r.age,
      sleep: r.sleep,
      water: r.water,
      work: r.work,
      free: r.free,
      stress: r.stress,
      activity: r.activity,
    };
  });
  return byDate;
}

/** Insert or update the signed-in user's row for one day. */
export async function saveLifestyle(dateKey, entry) {
  const userId = await requireUserId();

  unwrap(
    await supabase.from('lifestyle_entries').upsert(
      {
        user_id: userId,
        entry_date: dateKey,
        age: entry.age,
        sleep: entry.sleep,
        water: entry.water,
        work: entry.work,
        free: entry.free,
        stress: entry.stress,
        activity: entry.activity,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id,entry_date' }
    )
  );
}

/* ---------- Journal ---------- */

function mapJournalRow(r) {
  return {
    id: r.id,
    title: r.title,
    text: r.content,
    mood: r.mood,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

/** Journal entries for the signed-in user, newest first. */
export async function getJournalEntries() {
  const userId = await requireUserId();

  const rows = unwrap(
    await supabase
      .from('journal_entries')
      .select('id, title, content, mood, created_at, updated_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
  );

  return rows.map(mapJournalRow);
}

/** Create a journal entry for the signed-in user and return it. */
export async function createJournalEntry({ title, text, mood }) {
  const userId = await requireUserId();

  const row = unwrap(
    await supabase
      .from('journal_entries')
      .insert({
        user_id: userId,
        title: title || 'Untitled',
        content: text || '',
        mood: mood || '',
      })
      .select('id, title, content, mood, created_at, updated_at')
      .single()
  );

  return mapJournalRow(row);
}

/** Update the signed-in user's own journal entry. */
export async function updateJournalEntry(id, { title, text, mood }) {
  const userId = await requireUserId();

  unwrap(
    await supabase
      .from('journal_entries')
      .update({
        title: title || 'Untitled',
        content: text || '',
        mood: mood || '',
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .eq('user_id', userId)
  );
}

/** Delete the signed-in user's own journal entry. */
export async function deleteJournalEntry(id) {
  const userId = await requireUserId();

  unwrap(
    await supabase.from('journal_entries').delete().eq('id', id).eq('user_id', userId)
  );
}

/* ---------- Chat conversations ---------- */

function mapConversationRow(r) {
  return {
    id: r.id,
    title: r.title,
    updated: new Date(r.updated_at).getTime(),
    messages: Array.isArray(r.messages) ? r.messages : [],
  };
}

/** Conversations for the signed-in user, most recently updated first. */
export async function getConversations() {
  const userId = await requireUserId();

  const rows = unwrap(
    await supabase
      .from('conversations')
      .select('id, title, messages, updated_at')
      .eq('user_id', userId)
      .order('updated_at', { ascending: false })
  );

  return rows.map(mapConversationRow);
}

/** Start a new empty conversation and return it. */
export async function createConversation(title) {
  const userId = await requireUserId();

  const row = unwrap(
    await supabase
      .from('conversations')
      .insert({ user_id: userId, title: title || 'New conversation', messages: [] })
      .select('id, title, messages, updated_at')
      .single()
  );

  return mapConversationRow(row);
}

/** Persist the title and full transcript of one conversation. */
export async function saveConversation(conv) {
  const userId = await requireUserId();

  unwrap(
    await supabase
      .from('conversations')
      .update({
        title: conv.title,
        messages: conv.messages,
        updated_at: new Date().toISOString(),
      })
      .eq('id', conv.id)
      .eq('user_id', userId)
  );
}

/** Delete one of the signed-in user's conversations. */
export async function deleteConversation(id) {
  const userId = await requireUserId();

  unwrap(await supabase.from('conversations').delete().eq('id', id).eq('user_id', userId));
}
