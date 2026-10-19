import "server-only";
import postgres from "postgres";
import { Collection, Eval } from "./schema.ts";

/**
 * The Postgres store (schema in db/migrations). Everything goes through these functions and is
 * validated with zod on the way in and out. Checks are a `json` column: it keeps the text as
 * written, so check and option order survive (jsonb would re-sort the keys).
 */

const EVAL_COLUMNS = ["id", "name", "description", "model", "collection_id", "checks"] as const;
const COLLECTION_COLUMNS = ["id", "name", "description", "icon"] as const;

// One pool per server process; kept on globalThis so dev reloads don't open a new pool each time.
const pool = globalThis as { evalBlockSql?: postgres.Sql };

/** The connection, opened on first use, so a build without DATABASE_URL still works. */
function db() {
  if (pool.evalBlockSql) return pool.evalBlockSql;
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set. Copy .env.example to .env.local.");
  return (pool.evalBlockSql = postgres(url, { onnotice: () => {} }));
}

/** Closes the pool; for scripts and tests, which must exit. */
export async function closeStore() {
  await pool.evalBlockSql?.end();
  pool.evalBlockSql = undefined;
}

// No postgres.camel transform: it would also rename the keys inside checks (years_of_experience → yearsOfExperience).
// collection_id is the one snake_case column, and Postgres has null where the zod model leaves it out (Default).
const toEval = ({ collection_id, ...row }: postgres.Row) => Eval.parse(collection_id == null ? row : { ...row, collectionId: collection_id });
const toCollection = (row: postgres.Row) => Collection.parse(row);

/**
 * The row to write, validated first. Checks go in as text cast `::text::json`: a bare `::json` makes postgres.js
 * JSON-encode the string a second time, and `sql.json()` sends jsonb, which would re-sort the keys.
 */
function evalRow(ev: Eval) {
  const e = Eval.parse(ev);
  return { id: e.id, name: e.name, description: e.description, model: e.model, collection_id: e.collectionId ?? null, checks: JSON.stringify(e.checks) };
}

export async function listEvals() {
  const sql = db();
  return (await sql`select ${sql(EVAL_COLUMNS)} from evals order by created_at, id`).map(toEval);
}

/** Just the ids, for picking a free one without loading every eval's checks. */
export async function listEvalIds() {
  return (await db()`select id from evals`).map((r) => r.id as string);
}

export async function getEval(id: string) {
  const sql = db();
  const [row] = await sql`select ${sql(EVAL_COLUMNS)} from evals where id = ${id}`;
  return row ? toEval(row) : null;
}

/** The collection named by an eval was deleted between the form's check and this write; the foreign key refused it. */
const collectionGone = (e: unknown) => e instanceof postgres.PostgresError && e.code === "23503";

/** Adds an eval, unless its id was taken in the meantime or its collection was just deleted. */
export async function addEval(ev: Eval): Promise<"added" | "id-taken" | "collection-gone"> {
  const r = evalRow(ev);
  try {
    const rows = await db()`
      insert into evals (id, name, description, model, collection_id, checks)
      values (${r.id}, ${r.name}, ${r.description}, ${r.model}, ${r.collection_id}, ${r.checks}::text::json)
      on conflict (id) do nothing returning id`;
    return rows.length === 1 ? "added" : "id-taken";
  } catch (e) {
    if (collectionGone(e)) return "collection-gone";
    throw e;
  }
}

/** Saves over an existing eval, unless it was deleted meanwhile or its collection was just deleted. */
export async function updateEval(ev: Eval): Promise<"saved" | "not-found" | "collection-gone"> {
  const r = evalRow(ev);
  try {
    const rows = await db()`
      update evals set name = ${r.name}, description = ${r.description}, model = ${r.model},
        collection_id = ${r.collection_id}, checks = ${r.checks}::text::json, updated_at = now()
      where id = ${r.id} returning id`;
    return rows.length === 1 ? "saved" : "not-found";
  } catch (e) {
    if (collectionGone(e)) return "collection-gone";
    throw e;
  }
}

/** Returns false when there was nothing to delete. */
export async function removeEval(id: string) {
  return (await db()`delete from evals where id = ${id} returning id`).length === 1;
}

/**
 * Evals whose name or description contains `query`, ignoring case; every eval when it's blank.
 * The where clause repeats the evals_search_trgm index expression exactly, so the index applies.
 */
export async function searchEvals(query: string) {
  const sql = db();
  const q = query.trim();
  if (!q) return listEvals();
  // Escape LIKE's wildcards so "50%" means a literal 50%.
  const pattern = `%${q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
  const rows = await sql`
    select ${sql(EVAL_COLUMNS)} from evals
    where (name || ' ' || description) ilike ${pattern}
    order by created_at, id`;
  return rows.map(toEval);
}

export async function listCollections() {
  const sql = db();
  return (await sql`select ${sql(COLLECTION_COLUMNS)} from collections order by created_at, id`).map(toCollection);
}

/** Adds a collection. Returns false, writing nothing, when its id was taken in the meantime. */
export async function addCollection(collection: Collection): Promise<boolean> {
  const c = Collection.parse(collection);
  const rows = await db()`
    insert into collections (id, name, description, icon)
    values (${c.id}, ${c.name}, ${c.description}, ${c.icon})
    on conflict (id) do nothing returning id`;
  return rows.length === 1;
}

/** Returns false when the collection was deleted meanwhile. */
export async function updateCollection(collection: Collection): Promise<boolean> {
  const c = Collection.parse(collection);
  const rows = await db()`
    update collections set name = ${c.name}, description = ${c.description}, icon = ${c.icon}
    where id = ${c.id} returning id`;
  return rows.length === 1;
}

/** Removes a collection; its evaluations move to Default (the foreign key sets them to null). Returns false when there was nothing to delete. */
export async function removeCollection(id: string) {
  return (await db()`delete from collections where id = ${id} returning id`).length === 1;
}
