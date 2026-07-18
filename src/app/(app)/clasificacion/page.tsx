import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { PoolRankingsTable } from "@/components/pool-rankings-table";
import type { PoolRankingRow } from "@/lib/pool-rankings-types";
import { getViewer } from "@/lib/supabase/viewer";

export default async function ClasificacionPage() {
  const viewer = await getViewer();

  if (!viewer) {
    redirect("/login");
  }

  const supabase = await createClient();
  const { data: rankingsRaw, error } = await supabase
    .from("v_pool_rankings")
    .select(
      "id_pool, owner_id, display_name, username, is_paid_group_phase, is_paid_knockout, bets_placed, match_points, exact_hits, goal_diff_hits, winner_hits, extra_time_hits, first_goal_hits, side_bet_points, tournament_points, total_points, rank_position",
    )
    .order("rank_position");

  const rankings = (rankingsRaw ?? []) as PoolRankingRow[];

  return (
    <main id="main-content" className="mx-auto flex w-full max-w-7xl flex-col gap-section-gap px-gutter-md py-24 md:pb-8">
      <header className="space-y-2">
        <p className="font-geist text-xs font-semibold uppercase tracking-widest text-accent">
          Polla Mundial 2026
        </p>
        <h1 className="font-headline text-2xl font-bold text-primary md:text-3xl">
          Clasificación
        </h1>
        <p className="font-geist max-w-2xl text-sm text-on-surface-variant">
          Ranking de jugadores por puntos acumulados en pronósticos de partidos, apuestas
          laterales y goleador del torneo.
        </p>
      </header>

      <div className="light-surface-panel flex flex-col gap-stack-gap">
        {error ? (
          <div className="rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 font-geist text-sm text-destructive">
            No se pudo cargar la clasificación. Vuelve a intentar más tarde.
          </div>
        ) : null}

        {!error ? (
          <PoolRankingsTable rows={rankings} currentUserId={viewer.id} />
        ) : null}
      </div>
    </main>
  );
}
