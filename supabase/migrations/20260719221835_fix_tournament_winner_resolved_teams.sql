-- Award Campeón del Mundial points against resolved Final sides, not placeholder
-- slot teams (Ganador 101 / Ganador 102) stored on matches.home_team_id.

CREATE OR REPLACE VIEW public.v_tournament_winner_summary
WITH (security_invoker = true) AS
SELECT
  fr.winner_team_id,
  t.country AS winner_country,
  t.code AS winner_code
FROM (SELECT 1) AS _singleton
LEFT JOIN LATERAL (
  SELECT public.match_result_winner_team_id(
    m.id_round,
    c.home_team_id,
    c.away_team_id,
    mr.goals_home,
    mr.goals_away,
    mr.goals_home_et,
    mr.goals_away_et,
    mr.pens_home,
    mr.pens_away
  ) AS winner_team_id
  FROM public.matches m
  JOIN public.match_results mr ON mr.id_match = m.id_match
  JOIN public.match_side_resolution_cache c ON c.id_match = m.id_match
  -- Only treat the Final as decided once both sides resolve to real group teams.
  JOIN public.teams th ON th.id_team = c.home_team_id AND th.id_group IS NOT NULL
  JOIN public.teams ta ON ta.id_team = c.away_team_id AND ta.id_group IS NOT NULL
  WHERE m.id_round = 7
) fr ON true
LEFT JOIN public.teams t ON t.id_team = fr.winner_team_id;

GRANT SELECT ON public.v_tournament_winner_summary TO anon, authenticated;

COMMENT ON VIEW public.v_tournament_winner_summary IS
  'World Cup champion from Final match result (id_round = 7), using match_side_resolution_cache sides. Single row; winner_team_id NULL until Final sides resolve to real teams and a winner is decided.';
