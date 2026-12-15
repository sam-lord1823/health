/*
# Restrict expert directory and appointment privileges

1. Modified Tables
- `mental_health_experts`: keep SELECT for the public directory and remove public INSERT, UPDATE, and DELETE privileges.
- `expert_appointments`: keep INSERT for appointment requests and remove public SELECT, UPDATE, and DELETE privileges.

2. Security
- Preserve the existing row-level security policies.
- Align table grants with the intended browser actions so appointment details cannot be read or modified through the Data API.

3. Important Notes
- Appointment requests remain available for future staff-side workflows through a trusted server process.
- No user-submitted appointment rows are exposed to the public browser client.
*/

REVOKE INSERT, UPDATE, DELETE ON public.mental_health_experts FROM anon, authenticated;
GRANT SELECT ON public.mental_health_experts TO anon, authenticated;

REVOKE SELECT, UPDATE, DELETE ON public.expert_appointments FROM anon, authenticated;
GRANT INSERT ON public.expert_appointments TO anon, authenticated;