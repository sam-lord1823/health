import { initAppShell, showToast, applyTheme } from '../main.js';
import { getData, saveData } from '../storage.js';
import { supabase } from '../supabase.js';

applyTheme();
const user = initAppShell('experts');

const grid = document.getElementById('experts-grid');
const errorPanel = document.getElementById('expert-error');
const countBadge = document.getElementById('expert-count');
const bookingModal = document.getElementById('booking-modal');
const bookingForm = document.getElementById('booking-form');
const bookingAlert = document.getElementById('booking-alert');
const appointmentsList = document.getElementById('appointments-list');
const dateInput = document.getElementById('appointment-date');
let selectedExpert = null;

const todayKey = () => new Date().toISOString().slice(0, 10);
const appointmentKey = () => `appointments-${user.email.toLowerCase()}`;
const getAppointments = () => getData(appointmentKey(), []);
const saveAppointments = (appointments) => saveData(appointmentKey(), appointments);

const isExpert = (value) =>
  value &&
  typeof value.id === 'string' &&
  typeof value.name === 'string' &&
  typeof value.title === 'string' &&
  typeof value.specialty === 'string' &&
  typeof value.bio === 'string' &&
  typeof value.experience === 'string' &&
  typeof value.languages === 'string' &&
  typeof value.availability === 'string' &&
  typeof value.accent === 'string';

const initials = (name) =>
  name
    .split(' ')
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join('')
    .toUpperCase();

const formatAppointmentDate = (date) =>
  new Date(`${date}T12:00:00`).toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });

const clearBookingAlert = () => {
  bookingAlert.className = 'alert';
  bookingAlert.textContent = '';
};

const showBookingAlert = (message, type = 'error') => {
  bookingAlert.className = `alert alert-${type} show`;
  bookingAlert.textContent = message;
};

const addText = (parent, tag, className, text) => {
  const element = document.createElement(tag);
  element.className = className;
  element.textContent = text;
  parent.appendChild(element);
  return element;
};

const renderExpertCard = (expert) => {
  const card = document.createElement('article');
  card.className = 'card card-hover expert-card';

  const top = document.createElement('div');
  top.className = 'expert-card-top';
  const avatar = addText(top, 'div', `expert-avatar ${expert.accent}`, initials(expert.name));
  avatar.setAttribute('aria-hidden', 'true');
  addText(top, 'span', 'expert-availability', expert.availability);
  card.appendChild(top);

  const heading = document.createElement('div');
  const nameRow = document.createElement('div');
  nameRow.className = 'expert-name-row';
  addText(nameRow, 'h3', '', expert.name);
  const verified = document.createElement('i');
  verified.className = 'fa-solid fa-circle-check expert-verified';
  verified.setAttribute('title', 'Demo expert profile');
  nameRow.appendChild(verified);
  heading.appendChild(nameRow);
  addText(heading, 'div', 'expert-title', expert.title);
  card.appendChild(heading);

  addText(card, 'p', '', expert.bio);

  const meta = document.createElement('div');
  meta.className = 'expert-meta';
  addText(meta, 'span', 'badge', expert.specialty);
  addText(meta, 'span', 'badge', expert.experience);
  addText(meta, 'span', 'badge', expert.languages);
  card.appendChild(meta);

  const footer = document.createElement('div');
  footer.className = 'expert-card-footer';
  const fee = document.createElement('div');
  fee.className = 'expert-fee';
  addText(fee, 'strong', '', `₹${expert.session_fee}`);
  addText(fee, 'span', '', 'per session');
  footer.appendChild(fee);
  const bookButton = document.createElement('button');
  bookButton.className = 'btn btn-primary btn-sm';
  bookButton.type = 'button';
  bookButton.innerHTML = '<i class="fa-solid fa-calendar-plus"></i> Book a time';
  bookButton.addEventListener('click', () => openBooking(expert));
  footer.appendChild(bookButton);
  card.appendChild(footer);

  return card;
};

const renderExperts = (experts) => {
  grid.replaceChildren();
  countBadge.textContent = `${experts.length} care options`;
  experts.forEach((expert) => grid.appendChild(renderExpertCard(expert)));
};

const renderAppointments = () => {
  const appointments = getAppointments();
  appointmentsList.replaceChildren();

  if (!appointments.length) {
    const empty = document.createElement('div');
    empty.className = 'appointments-empty';
    empty.innerHTML = '<i class="fa-regular fa-calendar"></i>';
    addText(empty, 'p', '', 'Your requested conversations will appear here.');
    appointmentsList.appendChild(empty);
    return;
  }

  appointments.forEach((appointment) => {
    const item = document.createElement('div');
    item.className = 'appointment-item';
    addText(item, 'h3', '', appointment.expertName);
    addText(item, 'p', '', `${formatAppointmentDate(appointment.date)} · ${appointment.time}`);
    addText(item, 'p', '', appointment.mode);
    addText(item, 'span', 'badge', 'Request sent');
    appointmentsList.appendChild(item);
  });
};

const openBooking = (expert) => {
  selectedExpert = expert;
  bookingForm.reset();
  clearBookingAlert();
  dateInput.min = todayKey();
  dateInput.value = todayKey();
  document.getElementById('booking-specialty').textContent = expert.specialty;
  const expertWrap = document.getElementById('booking-expert');
  expertWrap.replaceChildren();
  const avatar = addText(expertWrap, 'div', `expert-avatar ${expert.accent}`, initials(expert.name));
  avatar.setAttribute('aria-hidden', 'true');
  const copy = document.createElement('div');
  addText(copy, 'strong', '', expert.name);
  addText(copy, 'span', '', expert.title);
  expertWrap.appendChild(copy);
  bookingModal.classList.add('open');
};

const closeBooking = () => {
  bookingModal.classList.remove('open');
  selectedExpert = null;
};

const loadExperts = async () => {
  grid.innerHTML = '<div class="card expert-loading"><i class="fa-solid fa-circle-notch fa-spin"></i> Finding available experts...</div>';
  errorPanel.hidden = true;

  if (!supabase) {
    throw new Error('The expert directory is not connected.');
  }

  const { data, error } = await supabase
    .from('mental_health_experts')
    .select('id, name, title, specialty, bio, experience, languages, session_fee, availability, accent')
    .order('name');

  if (error) throw error;
  const experts = Array.isArray(data) ? data.filter(isExpert) : [];
  if (!experts.length) throw new Error('No expert profiles are available.');
  renderExperts(experts);
};

document.querySelectorAll('[data-close-booking]').forEach((button) => {
  button.addEventListener('click', closeBooking);
});
bookingModal.addEventListener('click', (event) => {
  if (event.target === bookingModal) closeBooking();
});

document.getElementById('retry-experts').addEventListener('click', () => {
  loadExperts().catch(() => {
    errorPanel.hidden = false;
    grid.replaceChildren();
    countBadge.textContent = 'Unavailable';
  });
});

bookingForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  clearBookingAlert();

  if (!selectedExpert || !user) return;
  const date = dateInput.value;
  const time = document.getElementById('appointment-time').value;
  const mode = document.getElementById('session-mode').value;
  const notes = document.getElementById('appointment-notes').value.trim();
  const submitButton = document.getElementById('submit-booking');

  if (!date || date < todayKey() || !time) {
    showBookingAlert('Please choose a valid date and time.');
    return;
  }

  if (!supabase) {
    showBookingAlert('Booking is temporarily unavailable. Please try again shortly.');
    return;
  }

  submitButton.disabled = true;
  submitButton.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin"></i> Sending request';

  const { error } = await supabase.from('expert_appointments').insert({
    expert_id: selectedExpert.id,
    expert_name: selectedExpert.name,
    client_name: user.name,
    client_email: user.email,
    appointment_date: date,
    appointment_time: time,
    session_mode: mode,
    notes,
  });

  submitButton.disabled = false;
  submitButton.innerHTML = '<i class="fa-solid fa-calendar-plus"></i> Request appointment';

  if (error) {
    showBookingAlert('We couldn’t send that request. Please try again.');
    return;
  }

  const appointments = getAppointments();
  appointments.unshift({
    id: `local-${Date.now()}`,
    expertName: selectedExpert.name,
    date,
    time,
    mode,
  });
  saveAppointments(appointments.slice(0, 5));
  renderAppointments();
  closeBooking();
  showToast(`Your request for ${selectedExpert.name} was sent.`);
});

if (user) {
  renderAppointments();
  loadExperts().catch(() => {
    grid.replaceChildren();
    errorPanel.hidden = false;
    countBadge.textContent = 'Unavailable';
  });
}
