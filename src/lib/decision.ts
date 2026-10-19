import type { Answer, Check } from "./schema.ts";

/** One check's answer as the app reads it: the typed answer, 0–1 confidence and percentage per option key. */
export type Decision = { answer: Answer; confidence: number; probs: Record<string, number> };

/** The parts of a TypeSafe answer we read; probabilities are 0–1, keyed like the criteria. */
export type ModelAnswer =
  | { type: "noul"; noul: number }
  | { type: "score"; probabilities: Record<string, number>; confidence: number }
  | { type: "choice"; choice: string; probabilities: Record<string, number>; confidence: number };

const percent = (probs: Record<string, number>) => Object.fromEntries(Object.entries(probs).map(([k, p]) => [k, p * 100]));

/**
 * Turns a TypeSafe answer into a Decision. A Yes / No answer is yes when its probability is at least
 * 0.5; a Score answer is the most likely level (not the expected score), so the pass marker compares whole levels.
 */
export function toDecision(check: Check, answer: ModelAnswer): Decision {
  if (check.type === "noul" && answer.type === "noul") {
    const p = answer.noul;
    return { answer: { type: "noul", value: p >= 0.5 }, confidence: Math.max(p, 1 - p), probs: { true: p * 100, false: (1 - p) * 100 } };
  }
  if (check.type === "score" && answer.type === "score") {
    const [top] = Object.entries(answer.probabilities).sort(([, a], [, b]) => b - a);
    return { answer: { type: "score", value: Number(top[0]) }, confidence: answer.confidence, probs: percent(answer.probabilities) };
  }
  if (check.type === "choice" && answer.type === "choice") {
    return { answer: { type: "choice", value: answer.choice }, confidence: answer.confidence, probs: percent(answer.probabilities) };
  }
  throw new Error(`Expected a ${check.type} answer, got ${answer.type}`);
}
