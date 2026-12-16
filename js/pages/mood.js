/* Mood tracker: pick, save, history, calendar, weekly chart. */

import { initAppShell, showToast, formatDate } from '../main.js';
import { getMoods, saveMood } from '../storage.js';

const user = initAppShell('mood');
if (user) {
  /* ---------- Mood catalogue ---------- */
  const MOODS = [
    { key: 'Happy', icon: 'fa-face-laugh-beam' },
    { key: 'Calm', icon: 'fa-face-smile-beam' },
    { key: 'Neutral', icon: 'fa-face-meh' },
    { key: 'Sad', icon: 'fa-face-frown' },
    { key: 'Anxious', icon: 'fa-face-tired' },
    { key: 'Angry', icon: 'fa-face-angry' },
    { key: 'Stressed', icon: 'fa-face-flushed' },
    { key: 'Lonely', icon: 'fa-face-meh-blank' },
  ];
  const TIRED = { key: 'Tired', icon: 'fa-bed' };
  MOODS.push(TIRED);

  let selectedMood = null;
  let moods = [];

  /* ---------- Render mood picker ---------- */
  const grid = document.getElementById('mood-grid');
  MOODS.forEach(({ key, icon }) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `mood-option m-${key.toLowerCase()}`;
    btn.innerHTML = `<i class="fa-solid ${icon}"></i><span>${key}</span>`;
    btn.addEventListener('click', () => {
      grid
        .querySelectorAll('.mood-option')
        .forEach((b) => b.classList.remove('selected'));
      btn.classList.add('selected');
      selectedMood = key;
    });
    grid.appendChild(btn);
  });

  /* ---------- Intensity slider ---------- */
  const intensity = document.getElementById('intensity');
  const intensityValue = document.getElementById('intensity-value');
  const paintSlider = (el) => {
    const pct =
      ((el.value - el.min) / (el.max - el.min)) * 100;
    el.style.setProperty('--fill', pct + '%');
  };
  intensity.addEventListener('input', () => {
    intensityValue.textContent = intensity.value;
    paintSlider(intensity);
  });
  paintSlider(intensity);

  /* ---------- Save mood ---------- */
  document.getElementById('save-mood-btn').addEventListener('click', async () => {
    if (!selectedMood) {
      showToast('Please choose a mood first.', 'error');
      return;
    }
    try {
      await saveMood({
        mood: selectedMood,
        intensity: Number(intensity.value),
        note: document.getElementById('mood-note').value.trim(),
        date: new Date().toISOString(),
      });
      showToast(`Mood "${selectedMood}" saved. Thank you for checking in.`);
      document.getElementById('mood-note').value = '';
      selectedMood = null;
      grid
        .querySelectorAll('.mood-option')
        .forEach((b) => b.classList.remove('selected'));
      await refresh();
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  /* ---------- History ---------- */
  function renderHistory() {
    const wrap = document.getElementById('mood-history');

    if (!moods.length) {
      wrap.innerHTML = `
        <div class="empty-state">
          <i class="fa-regular fa-face-smile"></i>
          <h3>No mood entries yet</h3>
          <p>Pick a mood above to start your history.</p>
        </div>`;
      return;
    }

    wrap.innerHTML = moods
      .map(
        (m) => `
        <div class="row-item">
          <span class="mood-chip m-${m.mood.toLowerCase()}">
            ${m.mood}
          </span>
          <div style="flex: 1; min-width: 0">
            <div class="row-title">Intensity ${m.intensity}/10 ${m.note ? '&middot; ' + m.note.slice(0, 60) : ''}</div>
            <div class="row-sub">${formatDate(m.date)} &middot; ${new Date(m.date).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}</div>
          </div>
        </div>`
      )
      .join('');
  }

  /* ---------- Calendar (current month) ---------- */
  const MOOD_DOT = {
    Happy: '#e0a458', Calm: '#6c8f86', Neutral: '#84938e', Sad: '#7a9cc6',
    Anxious: '#a89cc8', Angry: '#d97b6c', Stressed: '#c98a5e',
    Lonely: '#9c8aa5', Tired: '#8aaea4',
  };

  function renderCalendar() {
    const cal = document.getElementById('calendar');
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();
    document.getElementById('cal-month').textContent = now.toLocaleDateString(
      undefined,
      { month: 'long', year: 'numeric' }
    );

    const moodByDay = {};
    moods.forEach((m) => {
      moodByDay[m.date.slice(0, 10)] = m.mood;
    });
    const firstDow = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const todayDate = now.getDate();

    let html = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']
      .map((d) => `<div class="cal-weekday">${d}</div>`)
      .join('');

    for (let i = 0; i < firstDow; i++) {
      html += '<div class="cal-day dim"></div>';
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const key = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const mood = moodByDay[key];
      const dot = mood
        ? `<span class="dot m-${mood.toLowerCase()}" style="background:${MOOD_DOT[mood] || '#84938e'}"></span>`
        : '';
      html += `<div class="cal-day ${d === todayDate ? 'today' : ''}" title="${mood || ''}">${d}${dot}</div>`;
    }
    cal.innerHTML = html;

    // Legend under calendar.
    const legend = document.getElementById('cal-legend') || document.createElement('div');
    legend.className = 'cal-legend';
    legend.id = 'cal-legend';
    legend.innerHTML = Object.entries(MOOD_DOT)
      .map(([k, c]) => `<span><i style="background:${c}"></i>${k}</span>`)
      .join('');
    if (!legend.parentElement) {
      cal.parentElement.appendChild(legend);
    }
  }

  /* ---------- Weekly trend chart ---------- */
  function renderTrendChart() {
    const existing = Chart.getChart('mood-trend-chart');
    if (existing) existing.destroy();

    const score = { Happy: 5, Calm: 4, Neutral: 3, Sad: 2, Anxious: 1, Angry: 1, Stressed: 2, Lonely: 2, Tired: 2 };
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      days.push(d);
    }
    const data = days.map((d) => {
      const key = d.toISOString().slice(0, 10);
      const dayMoods = moods.filter((m) => m.date.slice(0, 10) === key);
      if (!dayMoods.length) return null;
      const avg = dayMoods.reduce((s, m) => s + (score[m.mood] || 3), 0) / dayMoods.length;
      return Math.round(avg * 10) / 10;
    });

    Chart.defaults.font.family = "'Inter', sans-serif";
    new Chart(document.getElementById('mood-trend-chart'), {
      type: 'line',
      data: {
        labels: days.map((d) => d.toLocaleDateString(undefined, { weekday: 'short' })),
        datasets: [
          {
            data,
            borderColor: '#6c8f86',
            backgroundColor: 'rgba(108,143,134,0.15)',
            fill: true,
            tension: 0.4,
            borderWidth: 3,
            pointRadius: 4,
            pointBackgroundColor: '#6c8f86',
            spanGaps: true,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          y: { min: 0, max: 5, ticks: { stepSize: 1 }, grid: { color: 'rgba(132,147,142,0.15)' } },
          x: { grid: { display: false } },
        },
        plugins: { legend: { display: false } },
      },
    });
  }

  /* ---------- Load from Supabase and render ---------- */
  async function refresh() {
    moods = await getMoods();
    renderHistory();
    renderCalendar();
    renderTrendChart();
  }

  refresh().catch((err) => showToast(err.message, 'error'));
}
