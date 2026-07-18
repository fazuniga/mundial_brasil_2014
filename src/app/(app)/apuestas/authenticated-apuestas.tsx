import { createClient } from "@/lib/supabase/server";
import { ensureUserPool } from "@/lib/predictions-utils";
import { MaterialIcon } from "@/components/material-icon";
import { PredictionsClientLazy } from "@/components/predictions/predictions-client-lazy";
import type { FixtureRow, PredictionRow } from "@/lib/predictions-types";
import type { MatchResultDetail, SideBetOutcome } from "@/lib/prediction-scoring";
import { formatPredictionLockWindowLabel } from "@/lib/prediction-lock";

function sortFixtures(fixtures: FixtureRow[]): FixtureRow[] {
  return [...fixtures].sort((a, b) => {
    if (a.predictions_open !== b.predictions_open) {
      return a.predictions_open ? -1 : 1;
    }
    const dateCompare = a.match_date.localeCompare(b.match_date);
    if (dateCompare !== 0) return dateCompare;
    return a.match_time.localeCompare(b.match_time);
  });
}

export async function AuthenticatedApuestas({ viewerId }: { viewerId: string }) {
  const supabase = await createClient();

  const publicDataPromise = Promise.all([
    supabase
      .from("v_fixture_resolved")
      .select(
        "id_match, id_round, name_round, group_code, dow, match_date, match_time, home_code, home_country, away_code, away_country, city, stadium, round_predictions_enabled, predictions_open",
      )
      .order("match_date")
      .order("match_time"),
    supabase.from("scoring_rules").select("id, rule_key, points").order("scoring_rules_order"),
    supabase.from("v_tournament_bet_open").select("tournament_bet_open").single(),
    supabase
      .from("v_results")
      .select(
        "id_match, goals_home, goals_away, goals_home_et, goals_away_et, pens_home, pens_away, first_goal_minute_range",
      ),
  ]);
  const poolPromise = ensureUserPool(supabase, viewerId);
  const userDataPromise = poolPromise.then(async (poolId) => {
    const predictionData = await Promise.all([
      supabase
        .from("predictions")
        .select(
          "id_pool, id_match, goals_home, goals_away, extra_time, first_goal_minute",
        )
        .eq("id_pool", poolId),
      supabase
        .from("tournament_predictions")
        .select("id_pool, winner_team_id, top_scorer_player_id, top_scorer_goals")
        .eq("id_pool", poolId)
        .maybeSingle(),
      supabase
        .from("v_prediction_side_bets")
        .select(
          "id_match, actual_first_goal_range, predicted_first_goal_range, first_goal_minute_hit, extra_time_hit",
        )
        .eq("id_pool", poolId),
    ]);
    return { poolId, predictionData };
  });

  const [publicData, { poolId, predictionData }] = await Promise.all([
    publicDataPromise,
    userDataPromise,
  ]);
  const [
    { data: fixturesRaw },
    { data: scoringRules },
    { data: tournamentBetOpenRaw },
    { data: resultsRaw },
  ] = publicData;
  const [{ data: predictions }, { data: tournamentPred }, { data: sideBets }] =
    predictionData;

  const fixtures = sortFixtures((fixturesRaw ?? []) as FixtureRow[]);
  const tournamentBetOpen = tournamentBetOpenRaw?.tournament_bet_open ?? true;

  const resultsByMatch: Record<number, MatchResultDetail> = {};
  for (const row of resultsRaw ?? []) {
    resultsByMatch[row.id_match] = row as MatchResultDetail;
  }

  const predictionsByMatch: Record<number, PredictionRow> = {};
  const sideBetsByMatch: Record<number, SideBetOutcome> = {};
  for (const row of predictions ?? []) {
    predictionsByMatch[row.id_match] = row;
  }
  for (const row of sideBets ?? []) {
    sideBetsByMatch[row.id_match] = {
      actualFirstGoalRange: row.actual_first_goal_range,
      predictedFirstGoalRange: row.predicted_first_goal_range,
      firstGoalMinuteHit: row.first_goal_minute_hit,
      extraTimeHit: row.extra_time_hit,
    };
  }
  const tournamentPrediction = tournamentPred;

  return (
    <>
      <header className="space-y-2">
        <p className="font-geist text-xs font-semibold uppercase tracking-widest text-accent">
          Apuestas
        </p>
        <h1 className="font-headline text-2xl font-bold text-primary md:text-3xl">
          Ingresa tus pronósticos
        </h1>
        <div className="flex flex-col gap-3">
          <p className="font-geist max-w-2xl text-sm text-on-surface-variant">
            Ingresa tus marcadores y apuestas adicionales en cada partido, y acumula puntos.
            ¿Cuándo es el primer gol? Cuéntanos qué crees tú.
          </p>
          <p className="font-geist max-w-2xl text-sm text-on-surface-variant">
            En <b>Apuestas Especiales</b> pronosticas al principio del mundial qué país será
            el campeón (por 15 puntos), el goleador del torneo (por 10 puntos) y
            sus goles (por 15 puntos).
          </p>
          <div className="flex items-center max-w-2xl gap-3 rounded-md bg-gray-50 p-3">
            <MaterialIcon name="lightbulb" className="mt-0.5 shrink-0 text-xl text-accent" />
            <p className="font-geist text-sm text-black">
              Sólo las fases habilitadas aceptan pronósticos, y tienes hasta{" "}
              <b>{formatPredictionLockWindowLabel()}</b> antes del inicio de cada partido para
              hacerlo.
            </p>
          </div>
        </div>
      </header>

      <PredictionsClientLazy
        key={`${poolId}-${tournamentPrediction?.winner_team_id ?? ""}-${tournamentPrediction?.top_scorer_player_id ?? ""}-${tournamentPrediction?.top_scorer_goals ?? ""}`}
        fixtures={fixtures}
        scoringRules={scoringRules ?? []}
        predictionsByMatch={predictionsByMatch}
        resultsByMatch={resultsByMatch}
        sideBetsByMatch={sideBetsByMatch}
        tournamentPrediction={tournamentPrediction}
        tournamentBetOpen={tournamentBetOpen}
        poolId={poolId}
      />
    </>
  );
}
