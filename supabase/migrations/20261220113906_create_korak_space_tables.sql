/*
# Korak Space — persistence tables (single-tenant, no auth)

1. New Tables
- `dispatch_log`: alert delivery tracking entries (channel, sector, recipient zone, status, timestamps).
- `model_versions`: saved trained model versions from Dataset Studio (name, algorithm, metrics JSON, dataset info).
- `app_assets`: uploaded image / GeoJSON assets (name, kind, data URL or GeoJSON text, metadata JSON).
- `training_runs`: optional records of training runs with metrics and configuration.

2. Security
- RLS enabled on all tables.
- Single-tenant, no sign-in: all policies target `anon, authenticated` and are intentionally public (data is shared command-center state).
- Grants: full CRUD to anon + authenticated; sequences where needed.

3. Notes
- Large payload columns (data_url, payload) use text; frontend compresses/resizes images before upload.
- No user_id columns: the app has no authentication by design.
*/

CREATE TABLE IF NOT EXISTS dispatch_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  channel text NOT NULL,
  sector text NOT NULL,
  zone text NOT NULL,
  message text NOT NULL,
  severity text NOT NULL DEFAULT 'advisory',
  status text NOT NULL DEFAULT 'queued',
  recipients integer NOT NULL DEFAULT 0,
  delivered_at timestamptz,
  acked_at timestamptz,
  retries integer NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS model_versions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  name text NOT NULL,
  algorithm text NOT NULL,
  dataset_name text,
  rows_count integer,
  features jsonb NOT NULL DEFAULT '[]'::jsonb,
  metrics jsonb NOT NULL DEFAULT '{}'::jsonb,
  config jsonb NOT NULL DEFAULT '{}'::jsonb,
  status text NOT NULL DEFAULT 'trained'
);

CREATE TABLE IF NOT EXISTS app_assets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  name text NOT NULL,
  kind text NOT NULL,
  mime text,
  size_bytes integer,
  data_url text,
  payload jsonb,
  meta jsonb NOT NULL DEFAULT '{}'::jsonb
);

CREATE TABLE IF NOT EXISTS training_runs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  model_name text NOT NULL,
  algorithm text NOT NULL,
  metrics jsonb NOT NULL DEFAULT '{}'::jsonb,
  log_lines jsonb NOT NULL DEFAULT '[]'::jsonb,
  duration_ms integer
);

ALTER TABLE dispatch_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE model_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE app_assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE training_runs ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON dispatch_log TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON model_versions TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON app_assets TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON training_runs TO anon, authenticated;

DROP POLICY IF EXISTS "dispatch_log_public_select" ON dispatch_log;
CREATE POLICY "dispatch_log_public_select" ON dispatch_log FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "dispatch_log_public_insert" ON dispatch_log;
CREATE POLICY "dispatch_log_public_insert" ON dispatch_log FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "dispatch_log_public_update" ON dispatch_log;
CREATE POLICY "dispatch_log_public_update" ON dispatch_log FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "dispatch_log_public_delete" ON dispatch_log;
CREATE POLICY "dispatch_log_public_delete" ON dispatch_log FOR DELETE TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "model_versions_public_select" ON model_versions;
CREATE POLICY "model_versions_public_select" ON model_versions FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "model_versions_public_insert" ON model_versions;
CREATE POLICY "model_versions_public_insert" ON model_versions FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "model_versions_public_update" ON model_versions;
CREATE POLICY "model_versions_public_update" ON model_versions FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "model_versions_public_delete" ON model_versions;
CREATE POLICY "model_versions_public_delete" ON model_versions FOR DELETE TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "app_assets_public_select" ON app_assets;
CREATE POLICY "app_assets_public_select" ON app_assets FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "app_assets_public_insert" ON app_assets;
CREATE POLICY "app_assets_public_insert" ON app_assets FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "app_assets_public_update" ON app_assets;
CREATE POLICY "app_assets_public_update" ON app_assets FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "app_assets_public_delete" ON app_assets;
CREATE POLICY "app_assets_public_delete" ON app_assets FOR DELETE TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "training_runs_public_select" ON training_runs;
CREATE POLICY "training_runs_public_select" ON training_runs FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "training_runs_public_insert" ON training_runs;
CREATE POLICY "training_runs_public_insert" ON training_runs FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "training_runs_public_update" ON training_runs;
CREATE POLICY "training_runs_public_update" ON training_runs FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "training_runs_public_delete" ON training_runs;
CREATE POLICY "training_runs_public_delete" ON training_runs FOR DELETE TO anon, authenticated USING (true);
