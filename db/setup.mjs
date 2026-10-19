// Applies db/migrations/*.sql in name order, each once, then seeds an empty database:
// from data/db.json (the old file store) when it exists, otherwise from src/lib/seed.ts.
// Run with `npm run db:setup`; DATABASE_URL comes from .env.local.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import postgres from "postgres";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const MIGRATIONS = path.join(root, "db", "migrations");
const LEGACY_FILE = path.join(root, "data", "db.json");

/** Applies any migration not yet recorded in schema_migrations. Returns the names it applied. */
export async function migrate(sql) {
  await sql`create table if not exists schema_migrations (name text primary key, applied_at timestamptz not null default now())`;
  const done = new Set((await sql`select name from schema_migrations`).map((r) => r.name));
  const pending = readdirSync(MIGRATIONS).filter((f) => f.endsWith(".sql") && !done.has(f)).sort();
  for (const name of pending) {
    await sql.begin(async (tx) => {
      await tx.unsafe(readFileSync(path.join(MIGRATIONS, name), "utf8"));
      await tx`insert into schema_migrations (name) values (${name})`;
    });
  }
  return pending;
}

/** Loads collections and evals into an empty database, in their original order. Returns how many evals it added. */
export async function seed(sql, { collections = [], evals }) {
  const [{ count }] = await sql`select count(*)::int as count from evals`;
  if (count > 0) return 0;
  await sql.begin(async (tx) => {
    // clock_timestamp(), not now(): rows in one transaction would otherwise share created_at and lose their order.
    for (const c of collections) {
      await tx`insert into collections (id, name, description, icon, created_at)
        values (${c.id}, ${c.name}, ${c.description ?? ""}, ${c.icon ?? "book"}, clock_timestamp())`;
    }
    for (const e of evals) {
      await tx`insert into evals (id, name, description, model, collection_id, checks, created_at)
        values (${e.id}, ${e.name}, ${e.description ?? ""}, ${e.model ?? "jev-preview"}, ${e.collectionId ?? null},
                ${JSON.stringify(e.checks)}::text::json, clock_timestamp())`;
    }
  });
  return evals.length;
}

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set. Copy .env.example to .env.local.");
  const sql = postgres(url, { onnotice: () => {} });
  try {
    const applied = await migrate(sql);
    console.log(applied.length ? `Applied ${applied.join(", ")}` : "Migrations up to date");
    const data = existsSync(LEGACY_FILE)
      ? JSON.parse(readFileSync(LEGACY_FILE, "utf8"))
      : { evals: (await import("../src/lib/seed.ts")).SEED_EVALS };
    const added = await seed(sql, data);
    console.log(added ? `Seeded ${added} evals from ${existsSync(LEGACY_FILE) ? "data/db.json" : "src/lib/seed.ts"}` : "Data already present; not seeded");
  } finally {
    await sql.end();
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
