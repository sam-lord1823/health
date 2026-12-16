/* Lifestyle tracker: sliders, progress bars, rule-based tips, weekly charts. */

import { initAppShell, showToast } from '../main.js';
import { getLifestyle, saveLifestyle } from '../storage.js';

const user = initAppShell('lifestyle');
if (user) {
  /* ---------- Field definitions ---------- */
  const FIELDS = [
    { key: 'age', label: 'Age', icon: 'fa-cake-candles', min: 10, max: 100, step: 1, unit: ' yrs', def: 22 },
    { key: 'sleep', label: 'Sleep hours', icon: 'fa-bed', min: 0, max: 12, step: 0.5, unit: ' hrs', def: 7 },
    { key: 'water', label: 'Water intake', icon: 'fa-droplet', min: 0, max: 5, step: 0.1, unit: ' L', def: 2 },
    { key: 'work', label: 'Working hours', icon: 'fa-briefcase', min: 0, max: 16, step: 0.5, unit: ' hrs', def: 8 },
    { key: 'free', label: 'Free hours', icon: 'fa-couch', min: 0, max: 12, step: 0.5, unit: ' hrs', def: 4 },
    { key: 'stress', label: 'Stress level', icon: 'fa-gauge-high', min: 1, max: 5, step: 1, unit: ' / 5', def: 3 },
    { key: 'activity', label: 'Physical activity', icon: 'fa-person-walking', min: 0, max: 120, step: 5, unit: ' min', def: 30 },
  ];

  const todayKey = () => new Date().toISOString().slice(0, 10);
  const values = {};

  const paintSlider = (el) => {
    const pct = ((el.value - el.min) / (el.max - el.min)) * 100;
    el.style.setProperty('--fill', pct + '%');
  };

  /* ---------- Build sliders from the saved row (if any) ---------- */
  function buildSliders(saved) {
    const inputsWrap = document.getElementById('lifestyle-inputs');
    inputsWrap.innerHTML = '';

    FIELDS.forEach((f) => {
      values[f.key] = saved ? saved[f.key] ?? f.def : f.def;

      const group = document.createElement('div');
      group.className = 'form-group';
      group.innerHTML = `
        <label for="fld-${f.key}">
          <i class="fa-solid ${f.icon}" style="color: var(--primary)"></i>
          ${f.label}: <strong id="val-${f.key}"></strong>
        </label>
        <input type="range" class="range-slider" id="fld-${f.key}"
          min="${f.min}" max="${f.max}" step="${f.step}" value="${values[f.key]}" />`;
      inputsWrap.appendChild(group);

      const slider = group.querySelector('input');
      const valEl = group.querySelector(`#val-${f.key}`);
      const show = () => {
        valEl.textContent = slider.value + f.unit;
        paintSlider(slider);
      };
      slider.addEventListener('input', () => {
        values[f.key] = Number(slider.value);
        show();
        updateSummary(); // live preview
      });
      show();
    });
  }

  /* ---------- Summary + rule-based suggestions ---------- */
  function updateSummary() {
    const v = values;

    const setBar = (id, pct, label) => {
      document.getElementById('bar-' + id).style.width = Math.min(pct, 100) + '%';
      document.getElementById('sum-' + id).textContent = label;
    };

    setBar('sleep', (v.sleep / 8) * 100, `${v.sleep} hrs of 8`);
    setBar('water', (v.water / 3) * 100, `${v.water} L of 3`);
    setBar('activity', (v.activity / 60) * 100, `${v.activity} min of 60`);

    const balance =
      v.work + v.free > 0 ? (v.free / (v.work + v.free)) * 100 : 0;
    setBar('balance', balance, `${Math.round(balance)}% free time`);

    // First matching rule wins.
    let tip = 'Your day looks reasonably balanced. Keep listening to your body.';
    if (v.sleep < 6)
      tip = 'Sleep is under 6 hours. Try a consistent wind-down routine tonight — screens off 30 minutes before bed.';
    else if (v.water < 1.5)
      tip = 'Hydration is low. Keep a bottle of water within reach and sip regularly through the day.';
    else if (v.stress >= 4)
      tip = 'Your stress level is high. Consider a short walk, slow breathing, or a journaling break.';
    else if (v.work > 9 && v.free < 3)
      tip = 'Long work hours with little free time. Even 20 minutes of something you enjoy can rebalance the day.';
    else if (v.activity < 20)
      tip = 'A little movement helps — try a 10-minute stretch or walk to reset your energy.';
    else if (v.sleep >= 7 && v.water >= 2 && v.activity >= 30)
      tip = 'Great routine today — solid sleep, hydration, and movement. Keep it going!';

    document.getElementById('lifestyle-suggestion').textContent = tip;
  }

  /* ---------- Weekly charts ---------- */
  async function renderCharts() {
    const lifestyle = await getLifestyle();
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      days.push(d);
    }
    const labels = days.map((d) => d.toLocaleDateString(undefined, { weekday: 'short' }));
    const pick = (key) => days.map((d) => lifestyle[d.toISOString().slice(0, 10)]?.[key] ?? null);

    Chart.defaults.font.family = "'Inter', sans-serif";
    Chart.defaults.color = '#84938e';

    const sw = Chart.getChart('sleep-water-chart');
    if (sw) sw.destroy();
    new Chart(document.getElementById('sleep-water-chart'), {
      type: 'bar',
      data: {
        labels,
        datasets: [
          { label: 'Sleep (hrs)', data: pick('sleep'), backgroundColor: '#a89cc8', borderRadius: 6, maxBarThickness: 20 },
          { label: 'Water (L)', data: pick('water'), backgroundColor: '#7a9cc6', borderRadius: 6, maxBarThickness: 20 },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: { y: { beginAtZero: true, grid: { color: 'rgba(132,147,142,0.15)' } }, x: { grid: { display: false } } },
        plugins: { legend: { position: 'bottom', labels: { boxWidth: 12 } } },
      },
    });

    const sa = Chart.getChart('stress-activity-chart');
    if (sa) sa.destroy();
    new Chart(document.getElementById('stress-activity-chart'), {
      type: 'line',
      data: {
        labels,
        datasets: [
          {
            label: 'Stress (1-5)',
            data: pick('stress'),
            borderColor: '#d9b8a7',
            backgroundColor: 'rgba(217,184,167,0.2)',
            fill: true,
            tension: 0.4,
            borderWidth: 3,
            pointRadius: 3,
          },
          {
            label: 'Activity (min)',
            data: pick('activity'),
            borderColor: '#6c8f86',
            tension: 0.4,
            borderWidth: 3,
            pointRadius: 3,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: { y: { beginAtZero: true, grid: { color: 'rgba(132,147,142,0.15)' } }, x: { grid: { display: false } } },
        plugins: { legend: { position: 'bottom', labels: { boxWidth: 12 } } },
      },
    });
  }

  /* ---------- Non-blocking warning banner ---------- */
  function showLoadWarning(message) {
    const inputsWrap = document.getElementById('lifestyle-inputs');
    const card = inputsWrap?.closest('.card');
    if (!card) return;

    let banner = document.getElementById('lifestyle-data-warning');
    if (!banner) {
      banner = document.createElement('div');
      banner.id = 'lifestyle-data-warning';
      banner.className = 'alert alert-error show';
      card.insertBefore(banner, inputsWrap);
    }
    banner.textContent = message;
  }

  /* ---------- Render defaults first, then hydrate from the database ---------- */
  async function init() {
    // Render the Today's Inputs card immediately with default values, so the
    // page is usable even while (or if) the database call fails.
    buildSliders(null);
    updateSummary();

    // Saving always reports the real outcome — never a faked success.
    document.getElementById('save-lifestyle-btn').addEventListener('click', async () => {
      try {
        await saveLifestyle(todayKey(), { ...values });
        showToast("Today's lifestyle data saved.");
        await renderCharts();
      } catch (err) {
        showToast(err.message, 'error');
      }
    });

    // Load this user's saved row for today. On failure, keep the defaults
    // visible and warn — we never fall back to another user's data.
    try {
      const saved = (await getLifestyle())[todayKey()];
      if (saved) {
        buildSliders(saved);
        updateSummary();
      }
    } catch (err) {
      showLoadWarning(
        'Could not load your saved lifestyle data — the connection to the database failed. The sliders below show defaults and will not be saved until the connection is restored.'
      );
      console.error('Failed to load lifestyle data:', err);
    }

    // Charts are best-effort and must never blank the page.
    try {
      await renderCharts();
    } catch (err) {
      console.error('Failed to render lifestyle charts:', err);
    }
  }

  init();
}
