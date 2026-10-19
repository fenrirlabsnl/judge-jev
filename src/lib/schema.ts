import { z } from "zod";
import { COLLECTION_ICONS, MODELS } from "./shared.ts";

export { COLLECTION_ICONS, MODELS, parseJson, questionOf, type CollectionIcon, type JsonParse } from "./shared.ts";

/**
 * Domain model. An Eval is a name and its Checks, keyed by check id, in the
 * decision model's own schema format (type, instructions, criteria).
 * A state (text or JSON) is judged against one Eval's checks; nothing judged is stored.
 * A check may carry a `pass` marker; it stays on our side and turns the
 * answer into Pass or Fail. Without one, the answer is simply recorded.
 */

const Id = z.string().min(1);

// ── Checks: the decision model primitives ────────────────────────────────

/** A plain question, or a question with extra context, e.g. { question, today }. */
export const Instructions = z.union([z.string().min(1, "Add the question."), z.record(z.string(), z.string())]);
export type Instructions = z.infer<typeof Instructions>;

export const YesNoCheck = z.object({
  type: z.literal("noul"),
  instructions: Instructions,
  /** Display name; the check id is used when absent. Not sent to the decision model. */
  label: z.string().optional(),
  criteria: z.object({ true: z.string(), false: z.string() }).optional(),
  pass: z.enum(["true", "false"]).optional(),
});

export const ScoreCheck = z
  .object({
    type: z.literal("score"),
    instructions: Instructions,
    /** Display name; the check id is used when absent. Not sent to the decision model. */
    label: z.string().optional(),
    /** Lowest first. */
    criteria: z.array(z.string().min(1, "Describe every level.")).min(2, "Add at least two levels."),
    /** Index into criteria: this level or higher passes. */
    pass: z.number().int().nonnegative().optional(),
  })
  .refine((c) => c.pass === undefined || c.pass < c.criteria.length, { path: ["pass"], message: "Pass level must exist" });

export const ChoiceCheck = z
  .object({
    type: z.literal("choice"),
    instructions: Instructions,
    /** Display name; the check id is used when absent. Not sent to the decision model. */
    label: z.string().optional(),
    /** Option key → description. Keys (snake_case) are what the judge returns. */
    criteria: z.record(z.string().min(1), z.string()),
    /** Option key → display name, only where the key alone wouldn't give it back. Not sent to the decision model. */
    labels: z.record(z.string(), z.string()).optional(),
    pass: z.string().min(1).optional(),
  })
  .refine((c) => c.pass === undefined || c.pass in c.criteria, { path: ["pass"], message: "Pass must be one of the options" })
  .refine((c) => Object.keys(c.labels ?? {}).every((k) => k in c.criteria), { path: ["labels"], message: "Every label must name an option" })
  .refine((c) => Object.keys(c.criteria).length >= 2, { path: ["criteria"], message: "Add at least two options." });

export const Check = z.discriminatedUnion("type", [YesNoCheck, ScoreCheck, ChoiceCheck]);
export type Check = z.infer<typeof Check>;
export type CheckType = Check["type"];

// ── Eval ─────────────────────────────────────────────────────────────

/** A named container for evaluations. */
export const Collection = z.object({
  id: Id,
  name: z.string().min(1).max(60),
  description: z.string().max(200).default(""),
  icon: z.enum(COLLECTION_ICONS).default(COLLECTION_ICONS[0]),
});
export type Collection = z.infer<typeof Collection>;

export const Eval = z.object({
  id: Id,
  name: z.string().min(1),
  /** What it judges, for people and for MCP clients choosing an evaluation. Required when created; evals saved before it existed load with "". */
  description: z.string().max(500).default(""),
  /** The decision model that judges it; evals saved before it existed load with the default. */
  model: z.enum(MODELS).default(MODELS[0]),
  /** The collection it belongs to; absent means Default. */
  collectionId: Id.optional(),
  checks: z.record(Id, Check).refine((c) => Object.keys(c).length > 0, "At least one check"),
});
export type Eval = z.infer<typeof Eval>;

// ── State: what is being judged ──────────────────────────────────────────

export const StateContent = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("text"), text: z.string().trim().min(1, "Add some text to judge") }),
  z.object({ kind: z.literal("json"), json: z.unknown() }),
  // Later: z.object({ kind: z.literal("image"), fileId: Id }),
]);
export type StateContent = z.infer<typeof StateContent>;

// ── Judgement: the decision model's answer per check ─────────────────────

/** What the decision model returns: the chosen answer for one check. */
export const Answer = z.discriminatedUnion("type", [
  z.object({ type: z.literal("noul"), value: z.boolean() }),
  z.object({ type: z.literal("score"), value: z.number().int().nonnegative() }),
  z.object({ type: z.literal("choice"), value: z.string() }),
]);
export type Answer = z.infer<typeof Answer>;

export const Judgement = z.object({
  checkId: Id,
  answer: Answer,
  /** 0–1, from the decision model. */
  confidence: z.number().min(0).max(1),
  /** Likelihood of every answer, as percentages keyed like the criteria ("true", "0", a choice label). */
  probs: z.record(z.string(), z.number().min(0).max(100)),
  /** Undefined when the check has no pass marker. */
  passed: z.boolean().optional(),
});
export type Judgement = z.infer<typeof Judgement>;
