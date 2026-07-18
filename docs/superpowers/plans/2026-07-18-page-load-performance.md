# Full Page-Load Performance Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Remove the shared database and request-path bottlenecks across all sections, provide immediate navigation feedback, reduce client payloads, and show only the login prompt in unauthenticated `/apuestas` content.

**Architecture:** Preserve the existing knockout resolver as the source of truth, but materialize its two outputs per match in a small trigger-maintained cache so page reads become set-based joins. Centralize verified JWT claims and profile lookup behind a request-cached viewer helper, move app chrome into a shared route-group layout, and keep route filters client-local. Load the large special-bet catalogs only when the authenticated user opens that section.

**Tech Stack:** Next.js 16.2.9 App Router, React 19.2.7, Supabase SSR 0.10.3, PostgreSQL/Supabase migrations, Node built-in test runner.

## Global Constraints

- Preserve all current scoring and knockout-resolution behavior.
- Keep `v_fixture_resolved` and its existing columns as the frontend contract.
- Keep RLS enabled for every new table in `public`.
- Unauthenticated `/apuestas` main content renders only `Inicia sesión para guardar tus pronósticos.` and its login action; it must not fetch tournament datasets.
- Use current project terminology and visual tokens; do not add placeholder copy.
- Do not commit or push unless the user explicitly asks.
- Verify changes with tests, `npm run lint`, `npm run build`, browser checks, and live read-only `EXPLAIN (ANALYZE, BUFFERS)`.

---

### Task 1: Regression harness and baseline

**Files:**
- Create: `tests/performance-contracts.test.mjs`
- Modify: `package.json`

**Interfaces:**
- Produces `npm test`, which verifies migration/view structure, auth routing structure, local filter URL synchronization, font loading, and unauthenticated Apuestas gating.

- [ ] Add Node tests that initially fail because the optimization migration, `getViewer`, shared `(app)` layout, local-history helper, lazy special-bet catalog loader, and guest early return do not exist.
- [ ] Add `"test": "node --test tests/*.test.mjs"` to `package.json`.
- [ ] Run `npm test` and confirm failures identify each missing contract.

### Task 2: Constant-time resolved fixture reads

**Files:**
- Create: `supabase/migrations/20260718000001_cache_resolved_match_sides.sql`
- Regenerate: `supabase/apply-all.sql`

**Interfaces:**
- Produces `public.match_side_resolution_cache(id_match, home_team_id, away_team_id, refreshed_at)`.
- Produces `public.refresh_match_side_resolution_cache()` and statement triggers on `matches`, `match_results`, `rounds`, `knockout_slots`, and `third_place_matrix`.
- Replaces `public.v_fixture_resolved` with the same columns backed by cache joins.

- [ ] Extend the failing test to require two resolver calls only in the cache refresh statement and zero resolver calls in the final view definition.
- [ ] Create a migration that enables RLS on the cache, grants public read access, backfills all matches through the existing resolver, installs statement-level refresh triggers, and recreates `v_fixture_resolved` with `security_invoker = true`.
- [ ] Add `pools(owner_id, id_pool)`, `players(id_team)`, and `match_goals(id_match, minute, id_goal)` indexes using `IF NOT EXISTS`.
- [ ] Regenerate `apply-all.sql` from all migrations so SQL Editor setup includes every migration.
- [ ] Run `npm test`; confirm the SQL contracts pass.

### Task 3: Request-cached viewer and Proxy

**Files:**
- Create: `src/lib/supabase/viewer.ts`
- Rename: `src/middleware.ts` to `src/proxy.ts`
- Modify: `src/lib/supabase/middleware.ts`
- Modify: all main data pages moved in Task 4

**Interfaces:**
- Produces `getViewer(): Promise<{ id: string; email: string | null; isAdmin: boolean } | null>`, wrapped in React `cache`.
- Proxy uses `auth.getClaims()` and matches only routes that need session refresh.

- [ ] Add source-contract tests requiring `getClaims()` and rejecting `auth.getUser()` in Proxy and main pages.
- [ ] Implement `getViewer` using verified claims (`sub`, `email`) plus one profile `is_admin` lookup.
- [ ] Rename middleware to Next 16 `proxy.ts`, replace the unconditional remote user lookup with verified claims, and narrow the matcher away from login/register/auth handlers.
- [ ] Replace page-level auth/profile waterfalls with `getViewer`.
- [ ] Run `npm test` and `npm run lint`.

### Task 4: Shared app shell and streaming navigation

**Files:**
- Create: `src/app/(app)/layout.tsx`
- Create: `src/app/(app)/loading.tsx`
- Create: `src/components/app-loading.tsx`
- Move: `admin`, `apuestas`, `clasificacion`, `estadisticas`, `partidos`, `perfil`, and `resultados` routes under `src/app/(app)/`
- Modify: `src/components/site-header.tsx`
- Modify: `src/components/mobile-bottom-nav.tsx`

**Interfaces:**
- Shared layout owns `SiteHeader` and `MobileBottomNav`.
- Header and bottom navigation infer active route with `usePathname`.

- [ ] Add tests requiring one shared route-group layout and no per-page header/nav imports.
- [ ] Make navigation components pathname-aware client components.
- [ ] Move app routes without changing URLs and remove repeated chrome from pages.
- [ ] Add a meaningful app loading shell using existing visual tokens.
- [ ] Run `npm test`, `npm run lint`, and `npm run build`; confirm dynamic routes have a shared loading boundary.

### Task 5: Apuestas authentication gate and lazy catalogs

**Files:**
- Create: `src/components/predictions/apuestas-login-prompt.tsx`
- Create: `src/lib/predictions-catalog.ts`
- Modify: `src/app/(app)/apuestas/page.tsx`
- Modify: `src/components/predictions/predictions-client.tsx`
- Modify: `src/components/predictions/special-bets-section.tsx`

**Interfaces:**
- `ApuestasLoginPrompt` contains the exact login prompt and `/login` link.
- `loadPredictionCatalogs()` browser-loads teams and players once when special bets first open.
- `SpecialBetsSection` accepts a catalog loader state and opens only after requesting catalogs.

- [ ] Add tests requiring the guest return before any `.from(...)` dataset query and rejecting `players`/`teams` page props.
- [ ] Implement the unauthenticated early return immediately after `getViewer`.
- [ ] Start public and user-specific authenticated requests as early as dependencies permit; remove the ineffective Suspense wrapper.
- [ ] Remove server-side player/team catalog queries and load them on first special-bet expansion with visible loading/error states.
- [ ] Run `npm test`, `npm run lint`, and browser-check unauthenticated `/apuestas`.

### Task 6: Eliminate filter-driven server rerenders

**Files:**
- Create: `src/lib/client-url.ts`
- Modify: `src/components/partidos-client.tsx`
- Modify: `src/components/predictions/predictions-client.tsx`
- Modify: `src/components/resultados-client.tsx`

**Interfaces:**
- Produces `replaceClientUrl(url: string): void`, implemented with `window.history.replaceState`.

- [ ] Add a source-contract test rejecting `router.replace` in local-filter handlers.
- [ ] Implement the client-history helper and use it for view, round, date, and search filters.
- [ ] Retain `router.refresh()` only after successful database mutations.
- [ ] Run `npm test` and `npm run lint`.

### Task 7: Secondary payload and asset cleanup

**Files:**
- Modify: `src/app/layout.tsx`
- Modify: `src/app/globals.css`
- Modify: `src/components/team-flag.tsx`
- Modify: `src/components/fixture-row-card.tsx`
- Modify: `src/app/(app)/perfil/page.tsx`

**Interfaces:**
- Global layout loads only Plus Jakarta Sans and Geist.
- Flag images use native lazy loading and async decoding.
- Perfil counts participants from `pools` rather than executing `v_pool_rankings` twice.

- [ ] Add tests rejecting Geist Mono/JetBrains Mono initialization and requiring lazy flag attributes.
- [ ] Remove unused global mono fonts, use the system monospace stack, and add `display=swap` to Material Symbols.
- [ ] Add `loading="lazy"` and `decoding="async"` to external flag images.
- [ ] Replace Perfil’s exact count over `v_pool_rankings` with `profiles`/`pools` count that does not run scoring.
- [ ] Run `npm test`, `npm run lint`, and `npm run build`.

### Task 8: Live migration and end-to-end verification

**Files:**
- No new source files.

**Interfaces:**
- Remote project `rmhvjlizczjdnxoldhuc` receives the finalized migration once.

- [ ] Query and save pre-migration resolver output for all 104 matches.
- [ ] Apply the migration once through Supabase MCP.
- [ ] Compare all cached home/away IDs and rendered team codes/countries against the pre-migration output.
- [ ] Run `EXPLAIN (ANALYZE, BUFFERS)` for `v_fixture_resolved` and `v_match_prediction_stats`; require fixture execution under 20ms.
- [ ] Run production `next start`, repeat route TTFB measurements, and browser-check desktop/mobile authenticated and unauthenticated flows.
- [ ] Run fresh `npm test`, `npm run lint`, and `npm run build`.
