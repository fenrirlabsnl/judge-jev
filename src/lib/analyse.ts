import type { Check } from "./schema";

/**
 * Reads a check's answer distribution the way the evaluation view shows it:
 * the most likely answer, the runner-up, and an expected score. Probabilities are percentages, 0–100,
 * shown as whole numbers; the expected score uses the unrounded ones.
 */

export type Option = { key: string; chip: string; text: string };
export type Probs = Record<string, number>;

const ALT_MIN = 10; // a choice runner-up this likely is shown beside the answer
const SHORT_ANSWER = 24; // score criteria longer than this read as "Level n"

/** A check's possible answers, keyed as the decision model returns them. */
export function optionsOf(check: Check): Option[] {
  if (check.type === "noul") {
    return (["true", "false"] as const).map((k) => ({ key: k, chip: k === "true" ? "Yes" : "No", text: check.criteria?.[k] ?? "" }));
  }
  if (check.type === "score") return check.criteria.map((text, i) => ({ key: String(i), chip: String(i), text }));
  return Object.entries(check.criteria).map(([key, text]) => ({ key, chip: check.labels?.[key] ?? humanise(key), text }));
}

/** "primary_talent_profile" → "Primary talent profile". */
export const humanise = (key: string) => key.replace(/_/g, " ").replace(/^./, (s) => s.toUpperCase());

export function analyse(check: Check, probs: Probs, confidence?: number) {
  const options = optionsOf(check).map((o, index) => ({ ...o, index, p: probs[o.key] ?? 0 }));
  const [top, second] = [...options].sort((a, b) => b.p - a.p);

  const name = (o: (typeof options)[number]) =>
    check.type === "score" ? (o.text.length <= SHORT_ANSWER ? o.text : `Level ${o.index}`) : o.chip;

  const stat =
    check.type === "score"
      ? { label: "Score", value: (options.reduce((sum, o) => sum + o.index * o.p, 0) / 100).toFixed(1), suffix: ` / ${options.length - 1}` }
      : { label: check.type === "choice" ? "Choice" : "Yes / No", value: name(top), suffix: "" };

  const alt = check.type === "choice" && second.p >= ALT_MIN ? { name: name(second), p: Math.round(second.p) } : null;

  return { options: options.map((o) => ({ ...o, p: Math.round(o.p), top: o === top })), answer: name(top), topP: Math.round(top.p), confidence: confidence ?? top.p, stat, alt };
}

export type Analysis = ReturnType<typeof analyse>;
