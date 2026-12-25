-- ============================================================================
-- Coffee is My Best Friend (v2 Web App) — Safe Idempotent Supabase Migration
-- Run once in: Supabase Dashboard -> SQL Editor -> New Query -> Run
--
-- 100% backwards-compatible with the existing Streamlit app. Zero data loss.
-- ============================================================================

-- 1. Ensure `clicks` has JSONB `location` column (country + city stamps)
ALTER TABLE IF EXISTS public.clicks
  ADD COLUMN IF NOT EXISTS location JSONB DEFAULT NULL;

-- 2. Ensure `coin_transactions` has JSONB `metadata` column
--    Stores: click_id, cafe_name, cafe_lat, cafe_lon, rating (1-5),
--            note, caffeine_mg, backdated, reactions (emoji + active), themes
ALTER TABLE IF EXISTS public.coin_transactions
  ADD COLUMN IF NOT EXISTS metadata JSONB DEFAULT '{}'::jsonb;

-- 3. Ensure `user_preferences` table and all required columns exist
--    Stores: theme, ui_style, emoji, title, default_country, default_city,
--            and metadata.{daily_caffeine_limit_mg, sleep_threshold_mg, ambient_intensity}
CREATE TABLE IF NOT EXISTS public.user_preferences (
  user_name TEXT PRIMARY KEY,
  theme TEXT DEFAULT 'Latte (Light)',
  ui_style TEXT DEFAULT 'Modern Flat',
  emoji TEXT DEFAULT '☕',
  title TEXT DEFAULT '',
  default_country TEXT DEFAULT 'ES',
  default_city TEXT DEFAULT 'Madrid',
  metadata JSONB DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Upgrade older pre-existing `user_preferences` tables idempotently
ALTER TABLE IF EXISTS public.user_preferences
  ADD COLUMN IF NOT EXISTS theme TEXT DEFAULT 'Latte (Light)',
  ADD COLUMN IF NOT EXISTS ui_style TEXT DEFAULT 'Modern Flat',
  ADD COLUMN IF NOT EXISTS emoji TEXT DEFAULT '☕',
  ADD COLUMN IF NOT EXISTS title TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS default_country TEXT DEFAULT 'ES',
  ADD COLUMN IF NOT EXISTS default_city TEXT DEFAULT 'Madrid',
  ADD COLUMN IF NOT EXISTS metadata JSONB DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT now();

-- 4. Helpful indexes for fast initial loads, café reviews & reactions
CREATE INDEX IF NOT EXISTS idx_clicks_created_at
  ON public.clicks (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_clicks_user_name
  ON public.clicks (user_name);

CREATE INDEX IF NOT EXISTS idx_coin_tx_type
  ON public.coin_transactions (transaction_type);

CREATE INDEX IF NOT EXISTS idx_coin_tx_user_name
  ON public.coin_transactions (user_name);

-- 5. Row Level Security (RLS) Policies for Browser `anon` Key
--    Required so the web app can SELECT, INSERT, UPDATE preferences,
--    and DELETE rows for the 8-second Undo button.
--    (Scoped to Cris, Bea, Fer — keep using your public `anon` key in Vercel!)

ALTER TABLE public.clicks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coin_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_preferences ENABLE ROW LEVEL SECURITY;

-- clicks policies
DROP POLICY IF EXISTS "crew_clicks_select" ON public.clicks;
CREATE POLICY "crew_clicks_select"
  ON public.clicks FOR SELECT TO anon USING (true);

DROP POLICY IF EXISTS "crew_clicks_insert" ON public.clicks;
CREATE POLICY "crew_clicks_insert"
  ON public.clicks FOR INSERT TO anon
  WITH CHECK (user_name IN ('Cris', 'Bea', 'Fer'));

DROP POLICY IF EXISTS "crew_clicks_delete" ON public.clicks;
CREATE POLICY "crew_clicks_delete"
  ON public.clicks FOR DELETE TO anon
  USING (user_name IN ('Cris', 'Bea', 'Fer'));

-- coin_transactions policies
DROP POLICY IF EXISTS "crew_tx_select" ON public.coin_transactions;
CREATE POLICY "crew_tx_select"
  ON public.coin_transactions FOR SELECT TO anon USING (true);

DROP POLICY IF EXISTS "crew_tx_insert" ON public.coin_transactions;
CREATE POLICY "crew_tx_insert"
  ON public.coin_transactions FOR INSERT TO anon
  WITH CHECK (user_name IN ('Cris', 'Bea', 'Fer'));

DROP POLICY IF EXISTS "crew_tx_delete" ON public.coin_transactions;
CREATE POLICY "crew_tx_delete"
  ON public.coin_transactions FOR DELETE TO anon
  USING (user_name IN ('Cris', 'Bea', 'Fer'));

-- user_preferences policies
DROP POLICY IF EXISTS "crew_prefs_select" ON public.user_preferences;
CREATE POLICY "crew_prefs_select"
  ON public.user_preferences FOR SELECT TO anon USING (true);

DROP POLICY IF EXISTS "crew_prefs_insert" ON public.user_preferences;
CREATE POLICY "crew_prefs_insert"
  ON public.user_preferences FOR INSERT TO anon
  WITH CHECK (user_name IN ('Cris', 'Bea', 'Fer'));

DROP POLICY IF EXISTS "crew_prefs_update" ON public.user_preferences;
CREATE POLICY "crew_prefs_update"
  ON public.user_preferences FOR UPDATE TO anon
  USING (user_name IN ('Cris', 'Bea', 'Fer'))
  WITH CHECK (user_name IN ('Cris', 'Bea', 'Fer'));
