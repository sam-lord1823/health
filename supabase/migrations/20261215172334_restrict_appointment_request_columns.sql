/*
# Restrict appointment request columns

1. Modified Tables
- `expert_appointments`: allow the browser to submit only the expert, contact, requested date and time, meeting mode, and optional notes.
- Keep `status` and `created_at` database-controlled so the browser cannot mark requests confirmed, cancelled, or backdate them.

2. Security
- Replace the table-wide INSERT privilege with a column-restricted INSERT grant for `anon` and `authenticated`.
- Preserve the existing validation policy and the hidden SELECT, UPDATE, and DELETE policies.

3. Important Notes
- The frontend does not need to send the protected columns because the database supplies their defaults.
*/

REVOKE INSERT ON public.expert_appointments FROM anon, authenticated;
GRANT INSERT (
  expert_id,
  expert_name,
  client_name,
  client_email,
  appointment_date,
  appointment_time,
  session_mode,
  notes
) ON public.expert_appointments TO anon, authenticated;