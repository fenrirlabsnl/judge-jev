import { humanise } from "./analyse.ts";

/**
 * Checks as the form builder edits them (a list of drafts), and conversion to and from
 * Jev JSON (an object keyed by check id). People type names ("Years of experience",
 * "Steady growth"); the ids and option keys Jev needs are made from them. The builder edits
 * instructions (a question, plus optional context fields such as `today`) and plain-string
 * criteria; JSON using anything else stays in the JSON editor rather than losing it.
 */

export type CheckType = "choice" | "score" | "noul";
/** `key` is set only when loaded from JSON, so an untouched option keeps its key exactly. */
export type Option = { uid: string; name: string; key?: string; text: string };
export type Level = { uid: string; text: string };
/** Extra context sent with the question, e.g. { key: "today", value: "September 15, 2026" }. */
export type ContextField = { uid: string; key: string; value: string };
export type Draft = {
  uid: string;
  name: string;
  /** Set only when loaded from JSON; cleared when the name is edited. */
  id?: string;
  type: CheckType;
  /** The question. */
  instructions: string;
  /** With any context fields, instructions go out as { question, ...context }. */
  context: ContextField[];
  /** Choice options. */
  options: Option[];
  /** Score levels, lowest first. */
  levels: Level[];
  /** Yes / No: optional meanings of yes and no. */
  yes: string;
  no: string;
};

const uid = () => crypto.randomUUID();
export const newOption = (): Option => ({ uid: uid(), name: "", text: "" });
export const newLevel = (): Level => ({ uid: uid(), text: "" });
export const newContextField = (): ContextField => ({ uid: uid(), key: "", value: "" });
export const newDraft = (type: CheckType): Draft => ({
  uid: uid(),
  name: "",
  type,
  instructions: "",
  context: [],
  options: [newOption(), newOption()],
  levels: [newLevel(), newLevel(), newLevel()],
  yes: "",
  no: "",
});

/** "Years of experience" → "years_of_experience"; "10+ years" → "10_years". */
export const toKey = (name: string) =>
  name.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");

type Result<T> = { ok: true; value: T } | { ok: false; error: string };

/** The first key not yet in `taken`: "check_1", then "check_1_2", … */
function free(key: string, taken: object) {
  let k = key;
  for (let n = 2; k in taken; n++) k = `${key}_${n}`;
  return k;
}

/**
 * The first thing one check still needs before Jev will take it, in plain words, or null when
 * it's complete. Clashes between checks are caught by toChecks, which sees them all.
 */
export function problemOf(d: Draft): string | null {
  if (!(d.id ?? toKey(d.name))) return "Give it a name.";
  if (!d.instructions.trim()) return "Add the question.";
  const fields = new Set<string>(["question"]);
  for (const f of d.context) {
    const key = f.key.trim();
    if (!key) return "Name every context field.";
    if (key === "question") return "“question” is taken by the question itself.";
    if (fields.has(key)) return `Two context fields are both called “${key}”.`;
    fields.add(key);
  }
  if (d.type === "choice") {
    if (d.options.length < 2) return "Add at least two options.";
    const seen = new Set<string>();
    for (const o of d.options) {
      const key = o.key ?? toKey(o.name);
      if (!key) return "Give every option a name.";
      if (seen.has(key)) return `Two options are both called “${o.name.trim()}”.`;
      seen.add(key);
    }
  }
  if (d.type === "score") {
    if (d.levels.length < 2) return "Add at least two levels.";
    if (d.levels.some((l) => !l.text.trim())) return "Describe every level.";
  }
  return null;
}

/**
 * Drafts → Jev JSON object. Strict (for create) refuses what an object can't hold: missing or
 * clashing names. Lenient (for switching to the JSON editor) never refuses: a missing name becomes
 * "check_1" / "option_1" and a clash gets "_2", so half-built cards can still be edited as JSON.
 * The server checks the rest either way.
 */
export function toChecks(drafts: Draft[], strict = true): Result<Record<string, unknown>> {
  if (strict && drafts.length === 0) return { ok: false, error: "Add at least one check." };
  const out: Record<string, unknown> = {};
  for (const [i, d] of drafts.entries()) {
    const name = d.name.trim();
    const problem = strict && problemOf(d);
    if (problem) return { ok: false, error: `${name || `Check ${i + 1}`}: ${problem[0].toLowerCase()}${problem.slice(1)}` };
    let id = d.id ?? toKey(name);
    if (strict && id in out) return { ok: false, error: `Two checks are both called “${name}”.` };
    id = free(id || `check_${i + 1}`, out);

    // Keep the typed name only when the id alone wouldn't give it back (e.g. "LLM experience").
    const base = { type: d.type, instructions: instructionsOf(d), ...(name && name !== humanise(id) ? { label: name } : {}) };
    if (d.type === "choice") {
      const criteria: Record<string, string> = {};
      const labels: Record<string, string> = {};
      for (const [j, o] of d.options.entries()) {
        const key = free((o.key ?? toKey(o.name)) || `option_${j + 1}`, criteria);
        criteria[key] = o.text.trim();
        // As with check names: keep what was typed only when the key alone wouldn't give it back.
        const name = o.name.trim();
        if (name && name !== humanise(key)) labels[key] = name;
      }
      out[id] = { ...base, criteria, ...(Object.keys(labels).length ? { labels } : {}) };
    } else if (d.type === "score") {
      out[id] = { ...base, criteria: d.levels.map((l) => l.text.trim()) };
    } else {
      const yes = d.yes.trim(), no = d.no.trim();
      out[id] = yes || no ? { ...base, criteria: { true: yes, false: no } } : base;
    }
  }
  return { ok: true, value: out };
}

/** A plain string, or { question, ...context } when there are context fields. */
function instructionsOf(d: Draft): string | Record<string, string> {
  const question = d.instructions.trim();
  if (!d.context.length) return question;
  const out: Record<string, string> = { question };
  for (const [i, f] of d.context.entries()) out[free(f.key.trim() || `field_${i + 1}`, out)] = f.value.trim();
  return out;
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const BUILDER_FIELDS = new Set(["type", "instructions", "criteria", "label", "labels"]);

/** Jev JSON object → drafts, or why the builder can't show it. */
export function fromChecks(value: unknown): Result<Draft[]> {
  if (!isRecord(value)) return { ok: false, error: "The checks need to be an object keyed by check id." };
  const drafts: Draft[] = [];
  for (const [id, c] of Object.entries(value)) {
    if (!isRecord(c)) return { ok: false, error: `${id} isn't an object.` };
    const extra = Object.keys(c).filter((k) => !BUILDER_FIELDS.has(k));
    if (extra.length) return { ok: false, error: `${id} uses ${extra.join(", ")}, which the builder doesn't edit. Keep editing it as JSON.` };
    const ins = c.instructions;
    const structured = isRecord(ins) && Object.values(ins).every((v) => typeof v === "string");
    if (typeof ins !== "string" && !structured) return { ok: false, error: `${id} has instructions the builder can't show. Keep editing it as JSON.` };
    if (structured && typeof ins.question !== "string") return { ok: false, error: `${id} has structured instructions with no question, which the builder needs. Keep editing it as JSON.` };
    const { question, ...rest } = structured ? (ins as Record<string, string>) : { question: ins as string };
    const context = Object.entries(rest).map(([key, value]) => ({ uid: uid(), key, value }));
    const d: Draft = { ...newDraft("noul"), id, name: typeof c.label === "string" ? c.label : humanise(id), instructions: question, context };

    if (c.type === "choice" && isRecord(c.criteria) && Object.values(c.criteria).every((t) => typeof t === "string")) {
      const labels = isRecord(c.labels) ? c.labels : {};
      const name = (key: string) => (typeof labels[key] === "string" ? (labels[key] as string) : humanise(key));
      const options = Object.entries(c.criteria as Record<string, string>).map(([key, text]) => ({ uid: uid(), name: name(key), key, text }));
      drafts.push({ ...d, type: "choice", options });
    } else if (c.type === "score" && Array.isArray(c.criteria) && c.criteria.every((t) => typeof t === "string")) {
      drafts.push({ ...d, type: "score", levels: (c.criteria as string[]).map((text) => ({ uid: uid(), text })) });
    } else if (c.type === "noul" && (c.criteria === undefined || (isRecord(c.criteria) && typeof c.criteria.true === "string" && typeof c.criteria.false === "string"))) {
      const crit = c.criteria as { true: string; false: string } | undefined;
      drafts.push({ ...d, yes: crit?.true ?? "", no: crit?.false ?? "" });
    } else {
      return { ok: false, error: `${id} isn't a choice, score or noul check the builder can show. Keep editing it as JSON.` };
    }
  }
  return { ok: true, value: drafts };
}
