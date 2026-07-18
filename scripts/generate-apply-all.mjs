/**
 * Regenerates supabase/apply-all.sql from every supabase/migrations/*.sql
 * in strict filename order, using the `-- ===== migrations/<file> =====`
 * section header format. Migration contents are copied verbatim, so no
 * global transaction wrapper is added (some migrations manage their own).
 *
 * Usage: node scripts/generate-apply-all.mjs
 */
import { readdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const migrationsDir = join(root, "supabase", "migrations");
const applyAllPath = join(root, "supabase", "apply-all.sql");

const migrations = (await readdir(migrationsDir))
  .filter((name) => name.endsWith(".sql"))
  .sort();

const sections = ["-- WC2026 apply-all\n"];
for (const name of migrations) {
  let sql = await readFile(join(migrationsDir, name), "utf8");
  if (!sql.endsWith("\n")) {
    sql += "\n";
  }
  sections.push(`\n-- ===== migrations/${name} =====\n${sql}`);
}

await writeFile(applyAllPath, sections.join(""));
console.log(`Wrote ${migrations.length} migrations to supabase/apply-all.sql`);
