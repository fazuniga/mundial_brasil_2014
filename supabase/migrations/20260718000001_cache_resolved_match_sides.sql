-- Cache resolver output so fixture reads remain set-based while preserving the
-- existing knockout-resolution functions as the source of truth.

CREATE TABLE public.match_side_resolution_cache (
  id_match smallint PRIMARY KEY
    REFERENCES public.matches (id_match) ON DELETE CASCADE,
  home_team_id smallint REFERENCES public.teams (id_team),
  away_team_id smallint REFERENCES public.teams (id_team),
  refreshed_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.match_side_resolution_cache ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public read match side resolution cache"
  ON public.match_side_resolution_cache
  FOR SELECT
  TO anon, authenticated
  USING (true);

REVOKE ALL ON TABLE public.match_side_resolution_cache FROM anon, authenticated;
GRANT SELECT ON TABLE public.match_side_resolution_cache TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.refresh_match_side_resolution_cache()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  WITH resolved AS MATERIALIZED (
    SELECT
      m.id_match,
      public.resolve_match_side_team(m.id_match, 'home', 0) AS home_team_id,
      public.resolve_match_side_team(m.id_match, 'away', 0) AS away_team_id
    FROM public.matches m
  )
  INSERT INTO public.match_side_resolution_cache (
    id_match,
    home_team_id,
    away_team_id,
    refreshed_at
  )
  SELECT
    r.id_match,
    r.home_team_id,
    r.away_team_id,
    pg_catalog.statement_timestamp()
  FROM resolved r
  ON CONFLICT (id_match) DO UPDATE
  SET
    home_team_id = EXCLUDED.home_team_id,
    away_team_id = EXCLUDED.away_team_id,
    refreshed_at = EXCLUDED.refreshed_at;

  DELETE FROM public.match_side_resolution_cache cache
  WHERE NOT EXISTS (
    SELECT 1
    FROM public.matches m
    WHERE m.id_match = cache.id_match
  );
END;
$$;

REVOKE ALL ON FUNCTION public.refresh_match_side_resolution_cache()
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.refresh_match_side_resolution_cache()
  TO service_role;

CREATE OR REPLACE FUNCTION public.trigger_refresh_match_side_resolution_cache()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  PERFORM public.refresh_match_side_resolution_cache();
  RETURN NULL;
END;
$$;

REVOKE ALL ON FUNCTION public.trigger_refresh_match_side_resolution_cache()
  FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_refresh_match_side_cache_matches
  ON public.matches;
CREATE TRIGGER trg_refresh_match_side_cache_matches
  AFTER INSERT OR UPDATE OR DELETE OR TRUNCATE ON public.matches
  FOR EACH STATEMENT
  EXECUTE FUNCTION public.trigger_refresh_match_side_resolution_cache();

DROP TRIGGER IF EXISTS trg_refresh_match_side_cache_results
  ON public.match_results;
CREATE TRIGGER trg_refresh_match_side_cache_results
  AFTER INSERT OR UPDATE OR DELETE OR TRUNCATE ON public.match_results
  FOR EACH STATEMENT
  EXECUTE FUNCTION public.trigger_refresh_match_side_resolution_cache();

DROP TRIGGER IF EXISTS trg_refresh_match_side_cache_rounds
  ON public.rounds;
CREATE TRIGGER trg_refresh_match_side_cache_rounds
  AFTER INSERT OR UPDATE OR DELETE OR TRUNCATE ON public.rounds
  FOR EACH STATEMENT
  EXECUTE FUNCTION public.trigger_refresh_match_side_resolution_cache();

DROP TRIGGER IF EXISTS trg_refresh_match_side_cache_slots
  ON public.knockout_slots;
CREATE TRIGGER trg_refresh_match_side_cache_slots
  AFTER INSERT OR UPDATE OR DELETE OR TRUNCATE ON public.knockout_slots
  FOR EACH STATEMENT
  EXECUTE FUNCTION public.trigger_refresh_match_side_resolution_cache();

DROP TRIGGER IF EXISTS trg_refresh_match_side_cache_third_matrix
  ON public.third_place_matrix;
CREATE TRIGGER trg_refresh_match_side_cache_third_matrix
  AFTER INSERT OR UPDATE OR DELETE OR TRUNCATE ON public.third_place_matrix
  FOR EACH STATEMENT
  EXECUTE FUNCTION public.trigger_refresh_match_side_resolution_cache();

-- Populate all current matches before readers switch to the cache-backed view.
SELECT public.refresh_match_side_resolution_cache();

CREATE OR REPLACE VIEW public.v_fixture_resolved
WITH (security_invoker = true) AS
SELECT
  f.id_match,
  f.id_round,
  f.name_round,
  f.group_code,
  f.dow,
  f.match_date,
  f.match_time,
  COALESCE(th_resolved.code, f.home_code) AS home_code,
  COALESCE(th_resolved.country, f.home_country) AS home_country,
  COALESCE(ta_resolved.code, f.away_code) AS away_code,
  COALESCE(ta_resolved.country, f.away_country) AS away_country,
  f.city,
  f.stadium,
  f.predictions_open,
  f.round_predictions_enabled,
  cache.home_team_id,
  cache.away_team_id,
  ks_home.label AS home_slot_label,
  ks_away.label AS away_slot_label
FROM public.v_fixture f
JOIN public.matches m ON m.id_match = f.id_match
LEFT JOIN public.knockout_slots ks_home ON ks_home.id_slot = m.home_slot_id
LEFT JOIN public.knockout_slots ks_away ON ks_away.id_slot = m.away_slot_id
LEFT JOIN public.match_side_resolution_cache cache
  ON cache.id_match = m.id_match
LEFT JOIN public.teams th_resolved
  ON th_resolved.id_team = cache.home_team_id
LEFT JOIN public.teams ta_resolved
  ON ta_resolved.id_team = cache.away_team_id;

GRANT SELECT ON public.v_fixture_resolved TO anon, authenticated;

COMMENT ON VIEW public.v_fixture_resolved IS
  'Fixture rows with knockout slots resolved incrementally per completed group. '
  'Primero/Segundo resolve when their group is done; composite 3rd slots after all groups; '
  'Ganador/Perdedor when upstream match has a result and that round is enabled.';

CREATE INDEX IF NOT EXISTS idx_pools_owner_id_id_pool
  ON public.pools (owner_id, id_pool);

CREATE INDEX IF NOT EXISTS idx_players_id_team
  ON public.players (id_team);

CREATE INDEX IF NOT EXISTS idx_match_goals_id_match_minute_id_goal
  ON public.match_goals (id_match, minute, id_goal);
