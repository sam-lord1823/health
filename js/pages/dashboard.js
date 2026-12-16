/* Dashboard: stats, Chart.js charts, quick mood check-in, journal preview. */

import { initAppShell, showToast, applyTheme } from '../main.js';
import {
  getMoods,
  getLifestyle,
  getJournalEntries,
  saveMood,
} from '../storage.js';

applyTheme();
initAppShell('overview');

/* ---------- Shared helpers ---------- */
const last7Days = () => {
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    days.push(d);
  }
  return days;
};

const dayLabel = (d) => d.toLocaleDateString(undefined, { weekday: 'short' });
const todayKey = () => new Date().toISOString().slice(0, 10);

const moodScore = { Happy: 5, Calm: 4, Neutral: 3, Sad: 2, Anxious: 1, Angry: 1, Stressed: 2, Lonely: 2, Tired: 2 };

const chartColors = {
  primary: '#6c8f86',
  secondary: '#a8c8b8',
  peach: '#d9b8a7',
  lavender: '#a89cc8',
  grid: 'rgba(132, 147, 142, 0.15)',
  text: '#84938e',
};

Chart.defaults.font.family = "'Inter', sans-serif";
Chart.defaults.color = chartColors.text;

/* ---------- Data loaded from Supabase (current user only) ---------- */
let moods = [];
let lifestyle = {};
let journalEntries = [];

/* ---------- Stats cards ---------- */
function updateStats() {
  const key = todayKey();
  const today = lifestyle[key];

  // Today's mood (most recent entry from today, else latest).
  const todayMood = moods.find(
    (m) => new Date(m.date).toISOString().slice(0, 10) === key
  );
  document.getElementById('stat-mood').textContent = todayMood
    ? todayMood.mood
    : moods[0]
      ? moods[0].mood + ' *'
      : '—';

  document.getElementById('stat-sleep').textContent = today
    ? today.sleep + ' hrs'
    : '—';
  document.getElementById('stat-water').textContent = today
    ? today.water + ' L'
    : '—';
  document.getElementById('stat-stress').textContent = today
    ? today.stress + ' / 5'
    : '—';
}

/* ---------- Weekly mood chart ---------- */
function renderMoodChart() {
  const existing = Chart.getChart('mood-chart');
  if (existing) existing.destroy();

  const days = last7Days();
  const data = days.map((d) => {
    const key = d.toISOString().slice(0, 10);
    const dayMoods = moods.filter((m) => m.date.slice(0, 10) === key);
    if (!dayMoods.length) return null;
    const avg =
      dayMoods.reduce((sum, m) => sum + (moodScore[m.mood] || 3), 0) /
      dayMoods.length;
    return Math.round(avg * 10) / 10;
  });

  new Chart(document.getElementById('mood-chart'), {
    type: 'line',
    data: {
      labels: days.map(dayLabel),
      datasets: [
        {
          label: 'Mood level',
          data,
          borderColor: chartColors.primary,
          backgroundColor: 'rgba(108, 143, 134, 0.15)',
          fill: true,
          tension: 0.4,
          borderWidth: 3,
          pointRadius: 4,
          pointBackgroundColor: chartColors.primary,
          spanGaps: true,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        y: {
          min: 0,
          max: 5,
          ticks: {
            stepSize: 1,
            callback: (v) =>
              ['', 'Low', 'Off', 'Okay', 'Good', 'Great'][v] || v,
          },
          grid: { color: chartColors.grid },
        },
        x: { grid: { display: false } },
      },
      plugins: { legend: { display: false } },
    },
  });
}

/* ---------- Sleep chart ---------- */
function renderSleepChart() {
  const existing = Chart.getChart('sleep-chart');
  if (existing) existing.destroy();

  const days = last7Days();
  const data = days.map(
    (d) => lifestyle[d.toISOString().slice(0, 10)]?.sleep ?? null
  );

  new Chart(document.getElementById('sleep-chart'), {
    type: 'bar',
    data: {
      labels: days.map(dayLabel),
      datasets: [
        {
          label: 'Hours slept',
          data,
          backgroundColor: chartColors.lavender,
          borderRadius: 8,
          maxBarThickness: 26,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        y: {
          beginAtZero: true,
          suggestedMax: 9,
          grid: { color: chartColors.grid },
        },
        x: { grid: { display: false } },
      },
      plugins: { legend: { display: false } },
    },
  });
}

/* ---------- Lifestyle overview (radar) ---------- */
function renderLifestyleChart() {
  const existing = Chart.getChart('lifestyle-chart');
  if (existing) existing.destroy();

  const today = lifestyle[todayKey()] || { sleep: 0, water: 0, activity: 0, free: 0 };

  new Chart(document.getElementById('lifestyle-chart'), {
    type: 'radar',
    data: {
      labels: ['Sleep (of 8h)', 'Water (of 3L)', 'Activity (of 60m)', 'Free time (of 6h)'],
      datasets: [
        {
          label: 'Today',
          data: [
            Math.min(today.sleep / 8, 1) * 100,
            Math.min(today.water / 3, 1) * 100,
            Math.min((today.activity || 0) / 60, 1) * 100,
            Math.min((today.free || 0) / 6, 1) * 100,
          ],
          borderColor: chartColors.primary,
          backgroundColor: 'rgba(108, 143, 134, 0.2)',
          pointBackgroundColor: chartColors.primary,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        r: {
          min: 0,
          max: 100,
          ticks: { display: false },
          pointLabels: { font: { size: 11 } },
          grid: { color: chartColors.grid },
        },
      },
      plugins: { legend: { display: false } },
    },
  });
}

/* ---------- Quick mood check-in ---------- */
const QUICK_MOODS = ['Happy', 'Calm', 'Neutral', 'Sad', 'Anxious'];
const QUICK_ICONS = {
  Happy: 'fa-face-laugh-beam',
  Calm: 'fa-face-smile-beam',
  Neutral: 'fa-face-meh',
  Sad: 'fa-face-frown',
  Anxious: 'fa-face-tired',
};

function renderQuickMoods() {
  const wrap = document.getElementById('quick-moods');
  wrap.innerHTML = '';
  QUICK_MOODS.forEach((mood) => {
    const btn = document.createElement('button');
    btn.className = 'mood-chip';
    btn.innerHTML = `<i class="fa-solid ${QUICK_ICONS[mood]}"></i> ${mood}`;
    btn.style.border = 'none';
    btn.style.cursor = 'pointer';
    btn.addEventListener('click', async () => {
      try {
        await saveMood({
          mood,
          intensity: 5,
          note: 'Quick check-in from dashboard',
          date: new Date().toISOString(),
        });
        showToast(`Mood "${mood}" saved. Glad you checked in!`);
        moods = await getMoods();
        updateStats();
        renderMoodChart();
        renderSuggestion();
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
    wrap.appendChild(btn);
  });
}

/* ---------- Daily suggestion (simple rule-based) ---------- */
function renderSuggestion() {
  const today = lifestyle[todayKey()];
  const latestMood = moods[0]?.mood;

  let title = 'Pause & breathe';
  let text = 'Take three slow, deep breaths and notice how you feel.';

  if (today && today.sleep < 6) {
    title = 'Prioritise rest tonight';
    text = 'You have been sleeping under 6 hours. Try winding down 30 minutes earlier tonight.';
  } else if (today && today.water < 1.5) {
    title = 'Hydration check';
    text = 'Your water intake is low today. Keep a bottle nearby and take small, frequent sips.';
  } else if (['Anxious', 'Stressed'].includes(latestMood)) {
    title = 'A moment of calm';
    text = 'You have been feeling tense. Try the 4-7-8 breathing technique for two minutes.';
  } else if (latestMood === 'Sad' || latestMood === 'Lonely') {
    title = 'Reach out gently';
    text = 'Consider writing a few lines in your journal, or visiting SafeSpace to feel heard.';
  } else if (today && today.activity < 30) {
    title = 'Move a little';
    text = 'A short 10-minute walk can lift your mood more than you expect.';
  }

  document.getElementById('suggestion-title').textContent = title;
  document.getElementById('suggestion-text').textContent = text;
}

/* ---------- Recent journal entries ---------- */
function renderRecentJournal() {
  const wrap = document.getElementById('recent-journal');
  const entries = journalEntries.slice(0, 4);

  if (!entries.length) {
    wrap.innerHTML = `
      <div class="empty-state" style="padding: 24px">
        <i class="fa-solid fa-feather"></i>
        <h3>No entries yet</h3>
        <p>Your reflections will appear here.</p>
        <a href="journal.html" class="btn btn-soft btn-sm" style="margin-top: 14px">Write your first entry</a>
      </div>`;
    return;
  }

  wrap.innerHTML = entries
    .map(
      (e) => `
      <div class="row-item">
        <span class="avatar avatar-36">${(e.mood || '?').charAt(0)}</span>
        <div style="flex: 1; min-width: 0">
          <div class="row-title">${e.title}</div>
          <div class="row-sub">${new Date(e.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} &middot; ${e.mood || 'No mood'}</div>
        </div>
        <a href="journal.html" class="icon-btn" aria-label="Open journal"><i class="fa-solid fa-arrow-right"></i></a>
      </div>`
    )
    .join('');
}

/* ---------- Global search routes to journal ---------- */
document.getElementById('global-search').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    const q = e.target.value.trim();
    window.location.href = q
      ? `journal.html?search=${encodeURIComponent(q)}`
      : 'journal.html';
  }
});

/* ---------- Init: load this user's data, then render ---------- */
async function init() {
  [moods, lifestyle, journalEntries] = await Promise.all([
    getMoods(),
    getLifestyle(),
    getJournalEntries(),
  ]);

  updateStats();
  renderMoodChart();
  renderSleepChart();
  renderLifestyleChart();
  renderQuickMoods();
  renderSuggestion();
  renderRecentJournal();
}

init().catch((err) => showToast(err.message, 'error'));
