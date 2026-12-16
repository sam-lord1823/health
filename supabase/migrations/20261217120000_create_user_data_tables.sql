/*
# Create per-user data tables

1. New Tables
- `mood_entries`
  - `id` (uuid, primary key)
  - `user_id` (uuid, owner — references auth.users)
  - `mood` (text, e.g. Happy / Stressed)
  - `intensity` (integer 1-10)
  - `note` (text, optional)
  - `created_at` (timestamptz)
- `lifestyle_entries`
  - `id` (uuid, primary key)
  - `user_id` (uuid, owner)
  - `entry_date` (date, one row per user per day)
  - `age`, `sleep`, `water`, `work`, `free`, `stress`, `activity`
  - `created_at`, `updated_at` (timestamptz)
- `journal_entries`
  - `id` (uuid, primary key)
  - `user_id` (uuid, owner)
  - `title` (text)
  - `content` (text)
  - `mood` (text)
  - `created_at`, `updated_at` (timestamptz)
- `conversations`
  - `id` (uuid, primary key)
  - `user_id` (uuid, owner)
  - `title` (text)
  - `messages` (jsonb — the full chat transcript)
  - `created_at`, `updated_at` (timestamptz)

2. Security
- Row Level Security is enabled on every table.
- Each row is owned by `auth.uid()`; a signed-in user can only read, insert,
  update or delete their own rows. Anonymous visitors get no access at all.
- Only the minimum Data API privileges are granted, to the `authenticated` role.

3. Important Notes
- Every account stores its own data, so two users on the same browser never
  see each other's moods, lifestyle rows, journal entries or conversations.
- `lifestyle_entries` has a unique (user_id, entry_date) constraint so saving
  the same day twice updates the existing row instead of duplicating it.
*/

CREATE TABLE IF NOT EXISTS public.mood_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  mood text NOT NULL,
  intensity integer NOT NULL DEFAULT 5 CHECK (intensity BETWEEN 1 AND 10),
  note text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.lifestyle_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  entry_date date NOT NULL,
  age integer,
  sleep double precision,
  water double precision,
  work double precision,
  free double precision,
  stress integer,
  activity integer,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, entry_date)
);

CREATE TABLE IF NOT EXISTS public.journal_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL DEFAULT 'Untitled',
  content text NOT NULL DEFAULT '',
  mood text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.conversations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL DEFAULT 'New conversation',
  messages jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS mood_entries_user_created_idx
  ON public.mood_entries (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS lifestyle_entries_user_date_idx
  ON public.lifestyle_entries (user_id, entry_date DESC);

CREATE INDEX IF NOT EXISTS journal_entries_user_created_idx
  ON public.journal_entries (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS conversations_user_updated_idx
  ON public.conversations (user_id, updated_at DESC);

ALTER TABLE public.mood_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lifestyle_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.journal_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.mood_entries TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.lifestyle_entries TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.journal_entries TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.conversations TO authenticated;

DROP POLICY IF EXISTS "Users manage their own mood entries" ON public.mood_entries;
CREATE POLICY "Users manage their own mood entries"
ON public.mood_entries FOR ALL
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users manage their own lifestyle entries" ON public.lifestyle_entries;
CREATE POLICY "Users manage their own lifestyle entries"
ON public.lifestyle_entries FOR ALL
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users manage their own journal entries" ON public.journal_entries;
CREATE POLICY "Users manage their own journal entries"
ON public.journal_entries FOR ALL
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users manage their own conversations" ON public.conversations;
CREATE POLICY "Users manage their own conversations"
ON public.conversations FOR ALL
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);
