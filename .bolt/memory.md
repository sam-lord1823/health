# Project memory

## Product intent & audience

- MindCare AI: a frontend-first mental wellness platform (college hackathon demo), not production software.
- Audience: hackathon judges/demo viewers; national-level hackathon-grade presentation is the success bar.
- Features: dashboard, mood tracker, lifestyle tracker, AI companion chatbot, journal, anonymous peer support (SafeSpace), profile/settings, Expert Care (therapist directory + appointment booking, post-login).
- Statically generated multi-page site built with Vite; plain HTML/CSS/vanilla JS; built as 12 pages (multi-page list is explicit — new pages must be added to it); easy future migration to a Python Flask backend.

## Brand personality & voice

- Calm, supportive, warm; wellness-startup tone.
- Personalized user greeting ("Good morning, Samrat." / "Take a moment for yourself today.").
- Honest framing throughout: demo/testimonial/disclaimer labels are explicit requirements, not optional.

## Visual design & UX direction

- Peaceful, premium aesthetic; calm diary-style journal design; beautiful visual mood cards.
- Landing: hero with photo, feature cards (AI Companion, Mood Tracking, Lifestyle Insights, Journal, SafeSpace, Expert Care), How It Works, Why MindCare AI, labelled fictional testimonials, FAQ, footer with privacy-policy modal and mental-health disclaimer.
- Dashboard: sidebar (Overview, Mood Tracker, Lifestyle, AI Companion, My Journal, SafeSpace, Expert Care, Profile, Settings), top navbar (search, notifications, avatar), 4 stat cards, Chart.js charts (mood line, sleep bars, lifestyle radar), recent journal entries, daily suggestion, quick mood check-in.
- Expert Care page: polished directory of fictional expert profiles with specialties, availability, session pricing; booking flow requests date, time, meeting method, optional notes; user's requested appointments listed on-page. Accessible only after login; promoted from landing page and dashboard.
- Chat UI: bubbles, avatars, typing indicator, timestamps, conversation history sidebar, conversation starters.
- SafeSpace: animated searching screen → simulated match → demo chat with report/block/end controls.
- Animations: page transitions, card hover, modals, toasts, typing indicators, sidebar drawer; every button must be functional.
- Responsive: sidebar drawer + hamburger on mobile, single-column cards, responsive charts, touch-friendly targets.
- Dark/light theme toggle; preferences persist.

## Decisions, constraints & rationale

- Traditionally frontend-only with localStorage, but Expert Care uses a remote secure-data layer: public read-only expert directory table and insert-only appointment requests (browser restricted to booking fields; no client-set status/timestamps). Booking is an intake record for future staff workflows, not a confirmed backend system.
- JS module split: storage, auth, dashboard, mood, lifestyle, chatbot, journal, safespace, profile, settings, plus Expert Care logic.
- Chatbot uses keyword detection + predefined responses with typing simulation; crisis-safety message included.
- Lifestyle suggestions are rule-based; no medical diagnosis or depression-prediction claims.
- Demo authentication is stored locally and explicitly flagged as insecure/not production auth; warning must be shown. Never store or display real credentials in memory or UI. (Demo credential values must not be persisted in memory.)
- Journal: full CRUD + search + mood filter + empty states; delete uses confirmation.
- Chart.js is the only external library; no console errors, no dead links/buttons.
- Lightweight syntax-check script added for all app scripts; build + syntax check both run for verification.
- All mock data seeds the dashboard and updates live from user inputs.

## Open questions & assumptions

- Assume single demo user (name "Samrat") for personalized greeting; future multi-user behavior unknown.
- Expert booking currently has no staff-side approval flow — appointment status handling after submission is unresolved.
- Flask backend integration is future work — data layer kept isolated in storage.js for that purpose; relationship between remote secure-data tables and future backend is undefined.
- Visual click-through of all pages was not fully verified by the assistant; user should manually review the preview.