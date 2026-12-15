/*
# Create expert directory and appointment intake

1. New Tables
- `mental_health_experts`
  - `id` (uuid, primary key)
  - `slug` (text, unique stable identifier)
  - `name` (text, display name)
  - `title` (text, professional title)
  - `specialty` (text, primary focus)
  - `bio` (text, short introduction)
  - `experience` (text, experience label)
  - `languages` (text, supported languages)
  - `session_fee` (integer, demo fee in INR)
  - `availability` (text, availability label)
  - `accent` (text, visual accent token)
  - `created_at` (timestamp)
- `expert_appointments`
  - `id` (uuid, primary key)
  - `expert_id` (uuid, selected expert)
  - `expert_name` (text, snapshot for the booking record)
  - `client_name` (text, person requesting the appointment)
  - `client_email` (text, contact email)
  - `appointment_date` (date, requested date)
  - `appointment_time` (text, requested time)
  - `session_mode` (text, online or in-person)
  - `notes` (text, optional context)
  - `status` (text, initial status is requested)
  - `created_at` (timestamp)

2. Seed Data
- Add five fictional, clearly labelled demo experts for the appointment showcase.

3. Security
- Enable row-level security on both tables.
- Allow anyone to read the intentionally public expert directory.
- Allow appointment requests to be inserted by the frontend, but do not expose submitted appointment rows for public reading, editing, or deletion.
- Grant only the minimum Data API privileges needed by the frontend.

4. Important Notes
- This is a demonstration directory. The experts and availability are fictional.
- The frontend shows submitted appointments locally for the signed-in demo user while the appointment request is also stored for future staff workflows.
*/

CREATE TABLE IF NOT EXISTS public.mental_health_experts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  title text NOT NULL,
  specialty text NOT NULL,
  bio text NOT NULL,
  experience text NOT NULL,
  languages text NOT NULL,
  session_fee integer NOT NULL DEFAULT 0 CHECK (session_fee >= 0),
  availability text NOT NULL,
  accent text NOT NULL DEFAULT 'sage',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.expert_appointments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  expert_id uuid NOT NULL REFERENCES public.mental_health_experts(id),
  expert_name text NOT NULL,
  client_name text NOT NULL,
  client_email text NOT NULL,
  appointment_date date NOT NULL,
  appointment_time text NOT NULL,
  session_mode text NOT NULL CHECK (session_mode IN ('Online video', 'Phone call', 'In person')),
  notes text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'requested' CHECK (status IN ('requested', 'confirmed', 'cancelled')),
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.mental_health_experts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expert_appointments ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON public.mental_health_experts TO anon, authenticated;
GRANT INSERT ON public.expert_appointments TO anon, authenticated;

DROP POLICY IF EXISTS "Anyone can view demo experts" ON public.mental_health_experts;
CREATE POLICY "Anyone can view demo experts"
ON public.mental_health_experts FOR SELECT
TO anon, authenticated
USING (true);

DROP POLICY IF EXISTS "No public expert inserts" ON public.mental_health_experts;
CREATE POLICY "No public expert inserts"
ON public.mental_health_experts FOR INSERT
TO anon, authenticated
WITH CHECK (false);

DROP POLICY IF EXISTS "No public expert updates" ON public.mental_health_experts;
CREATE POLICY "No public expert updates"
ON public.mental_health_experts FOR UPDATE
TO anon, authenticated
USING (false)
WITH CHECK (false);

DROP POLICY IF EXISTS "No public expert deletes" ON public.mental_health_experts;
CREATE POLICY "No public expert deletes"
ON public.mental_health_experts FOR DELETE
TO anon, authenticated
USING (false);

DROP POLICY IF EXISTS "Anyone can request an appointment" ON public.expert_appointments;
CREATE POLICY "Anyone can request an appointment"
ON public.expert_appointments FOR INSERT
TO anon, authenticated
WITH CHECK (
  char_length(trim(client_name)) >= 2
  AND position('@' in client_email) > 1
  AND appointment_date >= current_date
  AND char_length(trim(appointment_time)) > 0
);

DROP POLICY IF EXISTS "Appointments are not publicly readable" ON public.expert_appointments;
CREATE POLICY "Appointments are not publicly readable"
ON public.expert_appointments FOR SELECT
TO anon, authenticated
USING (false);

DROP POLICY IF EXISTS "Appointments cannot be publicly changed" ON public.expert_appointments;
CREATE POLICY "Appointments cannot be publicly changed"
ON public.expert_appointments FOR UPDATE
TO anon, authenticated
USING (false)
WITH CHECK (false);

DROP POLICY IF EXISTS "Appointments cannot be publicly deleted" ON public.expert_appointments;
CREATE POLICY "Appointments cannot be publicly deleted"
ON public.expert_appointments FOR DELETE
TO anon, authenticated
USING (false);

INSERT INTO public.mental_health_experts (slug, name, title, specialty, bio, experience, languages, session_fee, availability, accent)
VALUES
  ('dr-meera-shah', 'Dr. Meera Shah', 'Clinical Psychologist', 'Anxiety & stress', 'A calm, practical space to understand anxious thoughts and build steadier routines.', '10+ years experience', 'English, Hindi', 1200, 'Today · 4 slots left', 'sage'),
  ('aarav-menon', 'Aarav Menon', 'Counselling Psychologist', 'Student wellbeing', 'Warm, non-judgmental support for academic pressure, transitions, and self-confidence.', '7 years experience', 'English, Malayalam', 900, 'Tomorrow · 6 slots left', 'peach'),
  ('sana-kapoor', 'Sana Kapoor', 'Mindfulness Therapist', 'Mindfulness & burnout', 'Gentle guided conversations for people feeling overwhelmed, disconnected, or burned out.', '8 years experience', 'English, Hindi, Punjabi', 1000, 'Wed · 3 slots left', 'blue'),
  ('kabir-rao', 'Kabir Rao', 'Trauma-informed Counsellor', 'Life transitions', 'A patient, strengths-based approach for navigating change, grief, and difficult seasons.', '12 years experience', 'English, Hindi', 1400, 'Thu · 5 slots left', 'amber'),
  ('nisha-fernandes', 'Nisha Fernandes', 'Wellness Coach', 'Habits & emotional wellbeing', 'Support to turn small daily intentions into sustainable habits that feel like your own.', '6 years experience', 'English, Marathi', 800, 'Fri · 8 slots left', 'rose')
ON CONFLICT (slug) DO NOTHING;