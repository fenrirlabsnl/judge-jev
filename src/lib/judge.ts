import "server-only";
import { choice, noul, score, TypeSafeClient, type EntryType, type Question } from "@typesafe-ai/sdk";
import { toDecision, type Decision, type ModelAnswer } from "./decision";
import type { Answer, Check, Eval, Judgement, StateContent } from "./schema";
import { resolveTokens } from "./tokens";

type Checks = Eval["checks"];

/**
 * The request the decision model receives: the state and the checks in its own schema.
 * The pass marker is deliberately left out.
 */
export function toDecisionRequest(content: StateContent, checks: Checks) {
  // Objects and arrays go as JSON so the model sees their structure; a bare scalar goes as its text.
  const json = content.kind === "json" ? content.json : undefined;
  const state = content.kind === "text" ? content.text : typeof json === "object" && json !== null ? (json as NonNullable<EntryType>) : JSON.stringify(json);
  const questions = Object.fromEntries(Object.entries(checks).map(([id, c]) => [id, toQuestion(c)]));
  return { state, questions };
}

function toQuestion(c: Check): Question {
  const instructions = resolveTokens(c.instructions);
  if (c.type === "noul") return noul(instructions, c.criteria);
  if (c.type === "score") return score(instructions, c.criteria);
  return choice(instructions, c.criteria);
}

/** Turns the decision model's answer into Pass or Fail using our pass marker; undefined without one. */
export function passes(check: Check, answer: Answer): boolean | undefined {
  if (check.pass === undefined) return undefined;
  if (check.type === "noul" && answer.type === "noul") return String(answer.value) === check.pass;
  if (check.type === "score" && answer.type === "score") return answer.value >= check.pass;
  if (check.type === "choice" && answer.type === "choice") return answer.value === check.pass;
  return false;
}

/** Asks the eval's decision model all checks at once; they run in parallel on the same state. */
async function decide(request: ReturnType<typeof toDecisionRequest>, checks: Checks, model: Eval["model"]): Promise<Record<string, Decision>> {
  const { answers } = await new TypeSafeClient().systemOne({ ...request, model });
  return Object.fromEntries(Object.entries(checks).map(([id, c]) => [id, toDecision(c, answers[id] as ModelAnswer)]));
}

export async function judge(content: StateContent, ev: Pick<Eval, "checks" | "model">): Promise<Judgement[]> {
  const decisions = await decide(toDecisionRequest(content, ev.checks), ev.checks, ev.model);
  return Object.entries(ev.checks).map(([checkId, check]) => {
    const { answer, confidence, probs } = decisions[checkId];
    return { checkId, answer, confidence, probs, passed: passes(check, answer) };
  });
}
