"use client";

import { createClient } from "@/lib/supabase/client";
import type { PlayerRow, TeamRow } from "@/lib/predictions-types";

export type PredictionCatalogs = {
  players: PlayerRow[];
  teams: TeamRow[];
};

type TeamCatalogRow = {
  id_team: number;
  country: string;
  code: string;
  groups: { group_code: string } | { group_code: string }[] | null;
};

let catalogPromise: Promise<PredictionCatalogs> | null = null;

async function fetchPredictionCatalogs(): Promise<PredictionCatalogs> {
  const supabase = createClient();
  const [playersResult, teamsResult] = await Promise.all([
    supabase
      .from("v_players")
      .select(
        "id_player, name, position, club, club_country, id_team, team_code, team_country, group_code",
      )
      .order("team_country")
      .order("name"),
    supabase
      .from("teams")
      .select("id_team, country, code, groups(group_code)")
      .not("id_group", "is", null)
      .order("country"),
  ]);

  if (playersResult.error) {
    throw new Error(
      `No se pudo cargar el catálogo de jugadores: ${playersResult.error.message}`,
    );
  }
  if (teamsResult.error) {
    throw new Error(
      `No se pudo cargar el catálogo de equipos: ${teamsResult.error.message}`,
    );
  }

  const teams = ((teamsResult.data ?? []) as TeamCatalogRow[]).map((row) => {
    const nested = row.groups;
    const groupCode = Array.isArray(nested) ? nested[0]?.group_code : nested?.group_code;
    return {
      id_team: row.id_team,
      country: row.country,
      code: row.code,
      group_code: groupCode ?? null,
    };
  });

  return {
    players: (playersResult.data ?? []) as PlayerRow[],
    teams,
  };
}

export function loadPredictionCatalogs(): Promise<PredictionCatalogs> {
  catalogPromise ??= fetchPredictionCatalogs().catch((error: unknown) => {
    catalogPromise = null;
    throw error;
  });
  return catalogPromise;
}
