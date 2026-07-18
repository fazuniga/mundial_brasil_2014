"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { MaterialIcon } from "@/components/material-icon";
import { appSectionFromPathname } from "@/lib/app-navigation";
import { cn } from "@/lib/utils";

type MobileBottomNavProps = {
  isAdmin?: boolean;
};

const itemClass =
  "flex min-w-0 flex-1 flex-col items-center justify-center rounded-lg transition-colors";

export function MobileBottomNav({ isAdmin = false }: MobileBottomNavProps) {
  const pathname = usePathname();
  const active = appSectionFromPathname(pathname);
  const compact = true;

  return (
    <nav
      className={cn(
        "fixed bottom-0 left-0 z-50 flex w-full items-center justify-around rounded-t-xl border-t border-outline-variant/40 bg-surface shadow-[0_-2px_10px_rgba(0,0,0,0.08)] md:hidden",
        compact ? "gap-0 px-1 py-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]" : "px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]",
      )}
    >
      <Link
        href="/partidos"
        aria-current={active === "partidos" ? "page" : undefined}
        className={cn(
          itemClass,
          compact ? "p-1" : "p-2",
          active === "partidos" ? "text-primary" : "text-on-surface-variant",
        )}
      >
        <MaterialIcon
          name="grid_view"
          filled={active === "partidos"}
          className={cn("mb-0.5", compact ? "text-xl" : "mb-1 text-2xl")}
        />
        <span
          className={cn(
            compact ? "text-[10px] leading-tight" : "text-xs",
            active === "partidos" ? "font-bold" : "font-medium",
          )}
        >
          Partidos
        </span>
      </Link>

      <Link
        href="/apuestas"
        aria-current={active === "apuestas" ? "page" : undefined}
        className={cn(
          itemClass,
          compact ? "p-1" : "p-2",
          active === "apuestas" ? "text-primary" : "text-on-surface-variant",
        )}
      >
        <MaterialIcon
          name="event_note"
          filled={active === "apuestas"}
          className={cn("mb-0.5", compact ? "text-xl" : "mb-1 text-2xl")}
        />
        <span
          className={cn(
            compact ? "text-[10px] leading-tight" : "text-xs",
            active === "apuestas" ? "font-bold" : "font-medium",
          )}
        >
          Apuestas
        </span>
      </Link>

      <Link
        href="/estadisticas"
        aria-current={active === "estadisticas" ? "page" : undefined}
        className={cn(
          itemClass,
          compact ? "p-1" : "p-2",
          active === "estadisticas" ? "text-primary" : "text-on-surface-variant",
        )}
      >
        <MaterialIcon
          name="query_stats"
          filled={active === "estadisticas"}
          className={cn("mb-0.5", compact ? "text-xl" : "mb-1 text-2xl")}
        />
        <span
          className={cn(
            compact ? "text-[10px] leading-tight" : "text-xs",
            active === "estadisticas" ? "font-bold" : "font-medium",
          )}
        >
          Estadísticas
        </span>
      </Link>

      <Link
        href="/clasificacion"
        aria-current={active === "clasificacion" ? "page" : undefined}
        className={cn(
          itemClass,
          compact ? "p-1" : "p-2",
          active === "clasificacion" ? "text-primary" : "text-on-surface-variant",
        )}
      >
        <MaterialIcon
          name="leaderboard"
          filled={active === "clasificacion"}
          className={cn("mb-0.5", compact ? "text-xl" : "mb-1 text-2xl")}
        />
        <span
          className={cn(
            compact ? "text-[10px] leading-tight" : "text-xs",
            active === "clasificacion" ? "font-bold" : "font-medium",
          )}
        >
          Clasificación
        </span>
      </Link>

      <Link
        href="/perfil"
        aria-current={active === "perfil" ? "page" : undefined}
        className={cn(
          itemClass,
          compact ? "p-1" : "p-2",
          active === "perfil" ? "text-primary" : "text-on-surface-variant",
        )}
      >
        <MaterialIcon
          name="person"
          filled={active === "perfil"}
          className={cn("mb-0.5", compact ? "text-xl" : "mb-1 text-2xl")}
        />
        <span
          className={cn(
            compact ? "text-[10px] leading-tight" : "text-xs",
            active === "perfil" ? "font-bold" : "font-medium",
          )}
        >
          Perfil
        </span>
      </Link>

      {isAdmin ? (
        <Link
          href="/admin"
          aria-current={active === "admin" ? "page" : undefined}
          className={cn(
            itemClass,
            "p-1",
            active === "admin" ? "text-primary" : "text-on-surface-variant",
          )}
        >
          <MaterialIcon
            name="admin_panel_settings"
            filled={active === "admin"}
            className="mb-0.5 text-xl"
          />
          <span
            className={cn(
              "max-w-full truncate text-[10px] leading-tight",
              active === "admin" ? "font-bold" : "font-medium",
            )}
          >
            Admin
          </span>
        </Link>
      ) : null}
    </nav>
  );
}
