import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import test from "node:test";

const root = new URL("../", import.meta.url);

async function source(path) {
  return readFile(new URL(path, root), "utf8");
}

test("resolved fixture reads use a trigger-maintained cache", async () => {
  const sql = await source(
    "supabase/migrations/20260718000001_cache_resolved_match_sides.sql",
  );
  assert.match(sql, /CREATE TABLE public\.match_side_resolution_cache/i);
  assert.match(sql, /CREATE OR REPLACE FUNCTION public\.refresh_match_side_resolution_cache/i);

  assert.match(
    sql,
    /ALTER TABLE public\.match_side_resolution_cache ENABLE ROW LEVEL SECURITY/i,
  );
  assert.match(
    sql,
    /CREATE POLICY "[^"]+"\s+ON public\.match_side_resolution_cache\s+FOR SELECT\s+TO anon, authenticated/i,
  );
  assert.match(
    sql,
    /GRANT SELECT ON TABLE public\.match_side_resolution_cache TO anon, authenticated/i,
  );

  const refreshStart = sql.indexOf(
    "CREATE OR REPLACE FUNCTION public.refresh_match_side_resolution_cache",
  );
  const viewStart = sql.lastIndexOf("CREATE OR REPLACE VIEW public.v_fixture_resolved");
  assert.notEqual(refreshStart, -1);
  assert.notEqual(viewStart, -1);
  const refreshSql = sql.slice(refreshStart, viewStart);
  assert.equal(
    refreshSql.match(/resolve_match_side_team\s*\(/gi)?.length,
    2,
  );
  assert.match(
    refreshSql,
    /resolve_match_side_team\s*\([^;]*'home'[^;]*\)/i,
  );
  assert.match(
    refreshSql,
    /resolve_match_side_team\s*\([^;]*'away'[^;]*\)/i,
  );
  assert.doesNotMatch(sql.slice(viewStart), /resolve_match_side_team\s*\(/i);

  const backfillCall = sql.indexOf(
    "SELECT public.refresh_match_side_resolution_cache();",
  );
  assert.notEqual(backfillCall, -1);
  assert.ok(backfillCall < viewStart);

  for (const table of [
    "matches",
    "match_results",
    "rounds",
    "knockout_slots",
    "third_place_matrix",
  ]) {
    assert.match(
      sql,
      new RegExp(
        String.raw`CREATE TRIGGER \S+\s+AFTER INSERT OR UPDATE OR DELETE OR TRUNCATE ON public\.${table}\s+FOR EACH STATEMENT`,
        "i",
      ),
    );
  }

  assert.match(
    sql,
    /CREATE INDEX IF NOT EXISTS \S+\s+ON public\.pools \(owner_id, id_pool\)/i,
  );
  assert.match(
    sql,
    /CREATE INDEX IF NOT EXISTS \S+\s+ON public\.players \(id_team\)/i,
  );
  assert.match(
    sql,
    /CREATE INDEX IF NOT EXISTS \S+\s+ON public\.match_goals \(id_match, minute, id_goal\)/i,
  );

  const migrations = (await readdir(new URL("supabase/migrations/", root)))
    .filter((name) => name.endsWith(".sql"))
    .sort();
  const applyAll = await source("supabase/apply-all.sql");
  const headers = [...applyAll.matchAll(/^-- ===== migrations\/(.+\.sql) =====$/gm)]
    .map((match) => match[1]);
  assert.deepEqual(headers, migrations);
  assert.equal(new Set(headers).size, headers.length);
});

test("viewer and proxy validate claims without auth getUser", async () => {
  const viewer = await source("src/lib/supabase/viewer.ts");
  const proxy = await source("src/proxy.ts");
  const middleware = await source("src/lib/supabase/middleware.ts");

  assert.match(viewer, /cache\s*\(/);
  assert.match(viewer, /auth\.getClaims\s*\(/);
  assert.doesNotMatch(viewer, /auth\.getUser\s*\(/);
  assert.match(proxy, /export async function proxy/);
  assert.match(middleware, /auth\.getClaims\s*\(/);
  assert.doesNotMatch(middleware, /auth\.getUser\s*\(/);
  assert.match(middleware, /setAll\s*\(\s*cookiesToSet\s*,\s*headers\s*\)/);
  assert.match(middleware, /supabaseResponse\.headers\.set/);

  for (const route of [
    "admin",
    "apuestas",
    "clasificacion",
    "estadisticas",
    "partidos",
    "perfil",
    "resultados",
  ]) {
    const page = await source(`src/app/(app)/${route}/page.tsx`);
    assert.match(page, /getViewer\s*\(/);
    assert.doesNotMatch(page, /auth\.getUser\s*\(/);
    assert.doesNotMatch(page, /\.select\(["']is_admin["']\)/);
  }
});

test("main routes share app chrome and a loading boundary", async () => {
  const layout = await source("src/app/(app)/layout.tsx");
  const loading = await source("src/app/(app)/loading.tsx");
  const navHelper = await source("src/lib/app-navigation.ts");
  const siteHeader = await source("src/components/site-header.tsx");
  const mobileNav = await source("src/components/mobile-bottom-nav.tsx");

  assert.match(layout, /SiteHeader/);
  assert.match(layout, /MobileBottomNav/);
  assert.match(loading, /AppLoading/);

  assert.match(navHelper, /export function appSectionFromPathname/);
  assert.match(navHelper, /pathname\.startsWith\(["']\/admin["']\)/);
  assert.match(navHelper, /return ["']admin["']/);
  assert.match(navHelper, /pathname\.startsWith\(["']\/predictions["']\)/);
  assert.match(navHelper, /pathname\.startsWith\(["']\/profile["']\)/);
  assert.match(navHelper, /pathname\.startsWith\(["']\/resultados["']\)/);
  assert.match(navHelper, /pathname\.startsWith\(["']\/grupos["']\)/);
  assert.match(
    navHelper,
    /pathname\.startsWith\(["']\/apuestas["']\).*pathname\.startsWith\(["']\/predictions["']\)/s,
  );
  assert.match(
    navHelper,
    /pathname\.startsWith\(["']\/perfil["']\).*pathname\.startsWith\(["']\/profile["']\)/s,
  );
  assert.match(
    navHelper,
    /pathname\.startsWith\(["']\/partidos["']\).*pathname\.startsWith\(["']\/resultados["']\).*pathname\.startsWith\(["']\/grupos["']\)/s,
  );

  assert.match(siteHeader, /from ["']@\/lib\/app-navigation["']/);
  assert.match(siteHeader, /appSectionFromPathname\s*\(/);
  assert.match(siteHeader, /section === ["']admin["']\s*\?\s*["']perfil["']/);
  assert.match(siteHeader, /aria-current=\{activeNav ===/);
  assert.match(siteHeader, /aria-current=\{section === ["']admin["']/);

  assert.match(mobileNav, /from ["']@\/lib\/app-navigation["']/);
  assert.match(mobileNav, /appSectionFromPathname\s*\(/);
  assert.match(mobileNav, /aria-current=\{active === ["']admin["']/);
  assert.doesNotMatch(mobileNav, /section === ["']admin["']\s*\?\s*["']perfil["']/);

  for (const route of [
    "admin",
    "apuestas",
    "clasificacion",
    "estadisticas",
    "partidos",
    "perfil",
    "resultados",
  ]) {
    const page = await source(`src/app/(app)/${route}/page.tsx`);
    assert.doesNotMatch(page, /SiteHeader|MobileBottomNav/);
  }
});

test("guest apuestas returns before tournament queries", async () => {
  const page = await source("src/app/(app)/apuestas/page.tsx");
  const viewerAwait = page.indexOf("await getViewer()");
  const guestGuard = page.indexOf("if (!viewer)");
  const dynamicImport = page.search(/await import\(["']\.\/authenticated-apuestas["']\)/);

  assert.notEqual(viewerAwait, -1);
  assert.notEqual(guestGuard, -1);
  assert.notEqual(dynamicImport, -1);
  assert.ok(viewerAwait < guestGuard);
  assert.ok(guestGuard < dynamicImport);
  assert.match(page, /ApuestasLoginPrompt/);
  assert.doesNotMatch(page, /\.from\(/);
  assert.doesNotMatch(page, /from ["']@\/components\/predictions\/predictions-client["']/);
  assert.doesNotMatch(page, /^import[^\n]*authenticated-apuestas/m);
  assert.doesNotMatch(page, /players=\{players\}|teams=\{teams\}/);
  assert.doesNotMatch(page, /\bSuspense\b/);

  const authenticated = await source(
    "src/app/(app)/apuestas/authenticated-apuestas.tsx",
  );
  assert.match(authenticated, /PredictionsClientLazy/);
  assert.doesNotMatch(
    authenticated,
    /from ["']@\/components\/predictions\/predictions-client["']/,
  );
  assert.match(authenticated, /\.from\(["']v_fixture_resolved["']\)/);
  assert.doesNotMatch(authenticated, /\.from\(["']v_players["']\)/);
  assert.doesNotMatch(authenticated, /\.from\(["']teams["']\)/);
  assert.doesNotMatch(authenticated, /^["']use client["']/);

  // Server-side dynamic import of a client component does not code-split in
  // Next 16; only next/dynamic inside a client boundary keeps the heavy
  // PredictionsClient chunk out of the guest page entry.
  const lazy = await source(
    "src/components/predictions/predictions-client-lazy.tsx",
  );
  assert.match(lazy, /^"use client";/);
  assert.match(lazy, /from ["']next\/dynamic["']/);
  assert.match(
    lazy,
    /import\(["']@\/components\/predictions\/predictions-client["']\)/,
  );

  const prompt = await source(
    "src/components/predictions/apuestas-login-prompt.tsx",
  );
  assert.match(prompt, /Inicia sesión para guardar tus pronósticos\./);
  assert.match(prompt, /href="\/login"/);

  const client = await source(
    "src/components/predictions/predictions-client.tsx",
  );
  assert.doesNotMatch(client, /\bisAuthenticated\b/);
  assert.doesNotMatch(client, /\bensureUserPool\b/);
  assert.doesNotMatch(client, /Inicia sesión para guardar tus pronósticos\./);
  assert.doesNotMatch(client, /\bplayers:\s*PlayerRow\[\]|\bteams:\s*TeamRow\[\]/);
  assert.doesNotMatch(client, /players=\{players\}|teams=\{teams\}/);

  for (const file of [
    "src/components/predictions/group-predictions-table.tsx",
    "src/components/predictions/match-prediction-card.tsx",
  ]) {
    const component = await source(file);
    assert.doesNotMatch(component, /\bisAuthenticated\b/);
  }
});

test("tournament winner summary scores resolved Final sides", async () => {
  const sql = await source(
    "supabase/migrations/20260719221835_fix_tournament_winner_resolved_teams.sql",
  );
  assert.match(sql, /CREATE OR REPLACE VIEW public\.v_tournament_winner_summary/i);
  assert.match(sql, /match_side_resolution_cache/i);
  assert.match(sql, /th\.id_group IS NOT NULL/i);
  assert.match(sql, /ta\.id_group IS NOT NULL/i);
  assert.match(sql, /match_result_winner_team_id\s*\(/i);
  assert.doesNotMatch(
    sql,
    /FROM public\.matches m\s+JOIN public\.match_results mr[^\n]*\n\s+WHERE m\.id_round = 7/i,
  );
});

test("special bet catalogs load lazily once and can retry errors", async () => {
  const catalog = await source("src/lib/predictions-catalog.ts");
  assert.match(catalog, /from ["']@\/lib\/supabase\/client["']/);
  assert.match(catalog, /Promise\.all\s*\(/);
  assert.match(catalog, /let\s+catalogPromise\b/);
  assert.match(catalog, /catalogPromise\s*\?\?=/);
  assert.match(catalog, /catalogPromise\s*=\s*null/);
  assert.match(catalog, /\.from\(["']v_players["']\)/);
  assert.match(catalog, /\.from\(["']teams["']\)/);
  assert.match(catalog, /Array\.isArray\s*\(\s*nested\s*\)/);

  const specialBets = await source(
    "src/components/predictions/special-bets-section.tsx",
  );
  assert.match(specialBets, /loadPredictionCatalogs\s*\(/);
  assert.match(specialBets, /aria-busy/);
  assert.match(specialBets, /role=["']alert["']/);
  assert.match(specialBets, /Reintentar/);
  assert.doesNotMatch(specialBets, /useEffect\s*\(/);
});

test("local filters update history without a server navigation", async () => {
  const helper = await source("src/lib/client-url.ts");
  assert.match(helper, /typeof window === ["']undefined["']/);
  assert.match(
    helper,
    /window\.history\.replaceState\s*\(\s*window\.history\.state\s*,\s*["']{2}\s*,\s*url\s*\)/,
  );

  const files = [
    "src/components/partidos-client.tsx",
    "src/components/predictions/predictions-client.tsx",
    "src/components/resultados-client.tsx",
  ];

  for (const file of files) {
    const component = await source(file);
    assert.match(component, /from ["']@\/lib\/client-url["']/);
    assert.match(component, /replaceClientUrl\s*\(/);
    assert.doesNotMatch(component, /router\.replace\s*\(/);
  }

  const partidos = await source(files[0]);
  const predictions = await source(files[1]);
  const resultados = await source(files[2]);

  assert.doesNotMatch(partidos, /\buseRouter\b/);
  assert.match(predictions, /\buseRouter\b/);
  assert.doesNotMatch(resultados, /\buseRouter\b/);
  assert.doesNotMatch(partidos, /router\.refresh\s*\(/);
  assert.match(predictions, /router\.refresh\s*\(/);
  assert.doesNotMatch(resultados, /router\.refresh\s*\(/);
  assert.doesNotMatch(
    partidos,
    /useEffect\s*\(\s*\(\)\s*=>\s*\{[^}]*setView\s*\(/s,
  );
  assert.doesNotMatch(
    resultados,
    /useEffect\s*\(\s*\(\)\s*=>\s*\{[^}]*setSelectedRound\s*\(/s,
  );
  assert.doesNotMatch(predictions, /\btournamentSnapshot\b/);
});

test("global fonts and external flags keep the critical path small", async () => {
  const layout = await source("src/app/layout.tsx");
  const css = await source("src/app/globals.css");

  assert.match(
    layout,
    /import\s*\{\s*Geist\s*,\s*Plus_Jakarta_Sans\s*\}\s*from\s*["']next\/font\/google["']/,
  );
  assert.doesNotMatch(layout, /Geist_Mono|JetBrains_Mono/);
  assert.doesNotMatch(layout, /--font-(?:geist-mono|jetbrains-mono)/);
  assert.match(layout, /Material\+Symbols\+Outlined[^"']*&display=swap/);
  assert.match(
    css,
    /--font-mono:\s*ui-monospace,\s*SFMono-Regular,\s*Menlo,\s*Monaco,\s*Consolas,\s*"Liberation Mono",\s*"Courier New",\s*monospace\s*;/,
  );
  assert.match(css, /--font-geist:\s*var\(--font-geist-sans\)/);

  for (const file of [
    "src/components/team-flag.tsx",
    "src/components/fixture-row-card.tsx",
    "src/components/standings-table.tsx",
    "src/components/predictions/match-prediction-fields.tsx",
    "src/components/admin/admin-match-section.tsx",
  ]) {
    const component = await source(file);
    assert.match(component, /loading="lazy"/);
    assert.match(component, /decoding="async"/);
  }

  const profile = await source("src/app/(app)/perfil/page.tsx");
  assert.equal(profile.match(/\.from\(["']v_pool_rankings["']\)/g)?.length, 1);
  assert.match(
    profile,
    /\.from\(["']v_pool_rankings["']\)[\s\S]*?\.eq\(["']owner_id["'],\s*viewer\.id\)[\s\S]*?\.maybeSingle\(\)/,
  );
  assert.doesNotMatch(
    profile,
    /\.from\(["']v_pool_rankings["']\)[\s\S]*?count:\s*["']exact["'][\s\S]*?head:\s*true/,
  );
  assert.match(
    profile,
    /\.from\(["']pools["']\)\s*\.select\(["']owner_id["']\)/,
  );
  assert.match(
    profile,
    /new Set\(\s*\(participantOwners\s*\?\?\s*\[\]\)\.map\(\(pool\)\s*=>\s*pool\.owner_id\),?\s*\)\.size/,
  );
});
