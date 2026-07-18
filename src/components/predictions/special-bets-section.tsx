"use client";

import { useState } from "react";
import { MaterialIcon } from "@/components/material-icon";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { TopScorerBet } from "@/components/predictions/top-scorer-bet";
import { WorldCupWinnerBet } from "@/components/predictions/world-cup-winner-bet";
import {
  loadPredictionCatalogs,
  type PredictionCatalogs,
} from "@/lib/predictions-catalog";
import type { ScoringRuleRow } from "@/lib/predictions-types";
import type { TopScorerDraft, WinnerDraft } from "@/lib/predictions-utils";
import { formatPredictionLockWindowShort } from "@/lib/prediction-lock";

type SpecialBetsSectionProps = {
  scoringRules: ScoringRuleRow[];
  winnerDraft: WinnerDraft;
  topScorerDraft: TopScorerDraft;
  onWinnerChange: (field: keyof WinnerDraft, value: string) => void;
  onTopScorerChange: (field: keyof TopScorerDraft, value: string) => void;
  disabled: boolean;
  winnerSaved: boolean;
  topScorerSaved: boolean;
};

function rulePoints(rules: ScoringRuleRow[], ruleKey: string, fallback: number): number {
  return rules.find((r) => r.rule_key === ruleKey)?.points ?? fallback;
}

export function SpecialBetsSection({
  scoringRules,
  winnerDraft,
  topScorerDraft,
  onWinnerChange,
  onTopScorerChange,
  disabled,
  winnerSaved,
  topScorerSaved,
}: SpecialBetsSectionProps) {
  const [open, setOpen] = useState(false);
  const [catalogs, setCatalogs] = useState<PredictionCatalogs | null>(null);
  const [catalogLoading, setCatalogLoading] = useState(false);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const winnerPoints = rulePoints(scoringRules, "tournament_winner", 15);
  const topScorerPlayerPoints = rulePoints(scoringRules, "top_scorer_player", 10);
  const topScorerGoalsPoints = rulePoints(scoringRules, "top_scorer_goals", 15);

  async function requestCatalogs() {
    if (catalogs || catalogLoading) return;
    setCatalogLoading(true);
    setCatalogError(null);
    try {
      setCatalogs(await loadPredictionCatalogs());
    } catch (error) {
      setCatalogError(
        error instanceof Error
          ? error.message
          : "No se pudieron cargar los catálogos de apuestas especiales.",
      );
    } finally {
      setCatalogLoading(false);
    }
  }

  function handleToggle() {
    if (open) {
      setOpen(false);
      return;
    }
    setOpen(true);
    void requestCatalogs();
  }

  return (
    <section
      className="overflow-hidden rounded-xl border border-outline-variant/60 bg-card shadow-sm"
      aria-busy={catalogLoading}
    >
      <button
        type="button"
        onClick={handleToggle}
        className="flex w-full items-center justify-between gap-3 border-b border-outline-variant/50 bg-surface-container-lowest px-4 py-3 text-left transition-colors hover:bg-surface-container-low/80"
        aria-expanded={open}
        aria-label={open ? "Ocultar Apuestas Especiales" : "Mostrar Apuestas Especiales"}
      >
        <div className="flex min-w-0 items-center gap-2">
          <MaterialIcon name="stars" className="text-xl text-accent" />
          <div>
            <h2 className="font-geist text-sm font-semibold text-on-surface">
              Apuestas Especiales
            </h2>
            <p className="font-geist text-xs text-on-surface-variant">
              Pronósticos del torneo completo. Se cierran {formatPredictionLockWindowShort()} antes del primer partido.
            </p>
          </div>
        </div>
        <MaterialIcon
          name={open ? "expand_less" : "expand_more"}
          className="shrink-0 text-xl text-on-surface-variant"
        />
      </button>

      {open ? (
        <div className="flex flex-col gap-6 p-4">
          {catalogLoading ? (
            <p role="status" aria-live="polite" className="font-geist text-sm text-on-surface-variant">
              Cargando equipos y jugadores…
            </p>
          ) : catalogError ? (
            <div role="alert" className="flex flex-col items-start gap-3">
              <p className="font-geist text-sm text-destructive">{catalogError}</p>
              <Button type="button" variant="outline" size="sm" onClick={() => void requestCatalogs()}>
                Reintentar
              </Button>
            </div>
          ) : catalogs ? (
            <>
              <WorldCupWinnerBet
                teams={catalogs.teams}
                draft={winnerDraft}
                onDraftChange={onWinnerChange}
                disabled={disabled}
                isSaved={winnerSaved}
                points={winnerPoints}
              />

              <div className="border-t border-outline-variant/40 pt-6">
                <TopScorerBet
                  players={catalogs.players}
                  draft={topScorerDraft}
                  onDraftChange={onTopScorerChange}
                  disabled={disabled}
                  isSaved={topScorerSaved}
                  playerPoints={topScorerPlayerPoints}
                  goalsPoints={topScorerGoalsPoints}
                />
              </div>
            </>
          ) : null}
        </div>
      ) : null}

      <div
        className={cn(
          "border-t border-outline-variant/40 px-4 py-2",
          disabled
            ? winnerSaved || topScorerSaved
              ? "bg-primary/10"
              : "bg-surface-container-low/50"
            : winnerSaved && topScorerSaved
              ? "bg-primary/10"
              : "bg-surface-container-low/30",
        )}
      >
        {disabled ? (
          <div className="flex flex-col gap-1">
            <p className="flex items-center gap-1 font-geist text-xs text-on-surface-variant">
              <MaterialIcon name="lock" className="text-sm" />
              Cerrado ({formatPredictionLockWindowShort()} antes del primer partido)
            </p>
            {winnerSaved || topScorerSaved ? (
              <p className="flex items-center gap-1 font-geist text-xs text-primary">
                <MaterialIcon name="check_circle" className="text-sm" />
                {winnerSaved && topScorerSaved
                  ? "Apuestas especiales guardadas"
                  : winnerSaved
                    ? "Campeón guardado"
                    : "Goleador guardado"}
              </p>
            ) : null}
          </div>
        ) : winnerSaved && topScorerSaved ? (
          <p className="flex items-center gap-1 font-geist text-xs text-primary">
            <MaterialIcon name="check_circle" className="text-sm" />
            Apuestas especiales guardadas
          </p>
        ) : (
          <p className="font-geist text-xs text-on-surface-variant">
            Se guardan con &quot;Guardar todo&quot;.
          </p>
        )}
      </div>
    </section>
  );
}
