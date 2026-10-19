import { COLLECTION_ICONS, Collection, type CollectionIcon, Eval, MODELS, parseJson } from "./schema.ts";

/** Builds a new Eval or Collection from what a person typed. */

export const MAX_JSON = 200_000; // characters

/** "Resume Screening" → "resume-screening". */
export const slugify = (s: string) =>
  s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "evaluation";

export type NewEvalResult = { ok: true; eval: Eval } | { ok: false; error: string };

/** The first free id for a name: "resume-screening", then "resume-screening-2", … */
function freeId(name: string, takenIds: string[]) {
  const base = slugify(name);
  let id = base;
  for (let n = 2; takenIds.includes(id); n++) id = `${base}-${n}`;
  return id;
}

export type EvalDetails = { name: string; description: string; model: string };
export type NewEvalInput = EvalDetails & { checksJson: string; collectionId: string };

/** Everything wrong with an evaluation's details, in plain words; empty when they're fine. */
export function detailIssues({ name, description, model }: EvalDetails): string[] {
  const issues: string[] = [];
  if (!name.trim()) issues.push("Give the evaluation a name.");
  else if (name.trim().length > 80) issues.push("Keep the name to 80 characters or fewer.");
  if (!description.trim()) issues.push("Add a description.");
  else if (description.trim().length > 500) issues.push("Keep the description to 500 characters or fewer.");
  if (!(MODELS as readonly string[]).includes(model)) issues.push("Pick a model.");
  return issues;
}

/**
 * Details, checks as Jev JSON, and the category it goes in (collectionId; empty means Default).
 * Pass `id` when editing: the evaluation keeps it, so links to it still work after a rename.
 */
export function buildEval(input: NewEvalInput, { takenIds, collectionIds, id }: { takenIds: string[]; collectionIds: string[]; id?: string }): NewEvalResult {
  const [issue] = detailIssues(input);
  if (issue) return { ok: false, error: issue };
  const { checksJson, collectionId } = input;
  const name = input.name.trim();
  if (!checksJson.trim()) return { ok: false, error: "Add the checks as Jev JSON." };
  if (checksJson.length > MAX_JSON) return { ok: false, error: "The checks are too long to save." };

  const parsed = parseJson(checksJson);
  if (!parsed.ok) return { ok: false, error: `${parsed.message} · line ${parsed.line}, column ${parsed.column}` };

  if (collectionId && !collectionIds.includes(collectionId)) return { ok: false, error: "That category no longer exists." };

  const result = Eval.safeParse({
    id: id ?? freeId(name, takenIds),
    name,
    description: input.description.trim(),
    model: input.model,
    collectionId: collectionId || undefined,
    checks: parsed.value,
  });
  if (!result.success) {
    // Paths start at "checks"; show them from the check id down, e.g. "technical_depth.criteria".
    const lines = result.error.issues.slice(0, 3).map((i) => `${i.path.length > 1 ? i.path.slice(1).join(".") : "checks"}: ${i.message}`);
    return { ok: false, error: lines.join("\n") };
  }
  return { ok: true, eval: result.data };
}

export type NewCollectionResult = { ok: true; collection: Collection } | { ok: false; error: string };

export type NewCollectionInput = { name: string; description: string; icon: string };

/** A category's typed fields, trimmed and checked; the id is decided by the caller. */
function collectionFields({ name, description, icon }: NewCollectionInput): { ok: true; fields: Omit<Collection, "id"> } | { ok: false; error: string } {
  const trimmed = name.trim();
  if (!trimmed) return { ok: false, error: "Give the category a name." };
  if (trimmed.length > 60) return { ok: false, error: "Keep the name to 60 characters or fewer." };
  if (description.trim().length > 200) return { ok: false, error: "Keep the description to 200 characters or fewer." };
  if (!(COLLECTION_ICONS as readonly string[]).includes(icon)) return { ok: false, error: "Pick one of the icons." };
  return { ok: true, fields: { name: trimmed, description: description.trim(), icon: icon as CollectionIcon } };
}

export function buildCollection(input: NewCollectionInput, takenIds: string[]): NewCollectionResult {
  const r = collectionFields(input);
  if (!r.ok) return r;
  // "default" is the built-in group for evaluations without a collection.
  return { ok: true, collection: { id: freeId(r.fields.name, ["default", ...takenIds]), ...r.fields } };
}

/** The same category with new fields; its id never changes, so its evaluations stay in it. */
export function editCollection(id: string, input: NewCollectionInput, existingIds: string[]): NewCollectionResult {
  if (!existingIds.includes(id)) return { ok: false, error: "That category no longer exists." };
  const r = collectionFields(input);
  return r.ok ? { ok: true, collection: { id, ...r.fields } } : r;
}
