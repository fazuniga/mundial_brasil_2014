import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const root = new URL("../", import.meta.url);

async function source(path) {
  return readFile(new URL(path, root), "utf8");
}

test("login and register submit through server actions", async () => {
  const loginAction = await source("src/app/login/actions.ts");
  assert.match(loginAction, /^"use server";/);
  assert.match(loginAction, /signInWithPassword\s*\(/);
  assert.match(loginAction, /redirect\(["']\/["']\)/);

  const registerAction = await source("src/app/register/actions.ts");
  assert.match(registerAction, /^"use server";/);
  assert.match(registerAction, /auth\.signUp\s*\(/);
  assert.match(registerAction, /redirect\(["']\/["']\)/);

  for (const [page, action] of [
    ["src/app/login/page.tsx", "login"],
    ["src/app/register/page.tsx", "register"],
  ]) {
    const component = await source(page);
    // A form without an action falls back to a GET navigation that leaks the
    // credentials in the URL whenever it is submitted before hydration.
    assert.match(component, /useActionState\s*\(/);
    assert.match(component, /<form action=\{formAction\}/);
    assert.doesNotMatch(component, /onSubmit=/);
    assert.doesNotMatch(component, /from ["']@\/lib\/supabase\/client["']/);
    assert.ok(component.includes(action));
  }
});

test("selecting a tournament phase clears the today-only filter", async () => {
  const filterParams = await source("src/lib/filter-url-params.ts");
  assert.match(
    filterParams,
    /selectedRound === null \? defaults\.todayOnly : false/,
  );

  for (const file of [
    "src/components/partidos-client.tsx",
    "src/components/predictions/predictions-client.tsx",
  ]) {
    const component = await source(file);
    assert.match(
      component,
      /const nextTodayOnly = roundId === null \? todayOnly : false;/,
    );
  }

  const resultados = await source("src/components/resultados-client.tsx");
  assert.match(resultados, /if \(roundId != null\) setTodayOnly\(false\);/);
  assert.match(
    resultados,
    /useState\(\(\) => initialRoundId == null\)/,
  );
});
