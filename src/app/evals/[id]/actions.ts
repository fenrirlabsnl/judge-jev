"use server";

import { AuthenticationError, RateLimitError, TypeSafeError } from "@typesafe-ai/sdk";
import { z } from "zod";
import { judge } from "@/lib/judge";
import { parseJson, StateContent, type Judgement } from "@/lib/schema";
import { getEval } from "@/lib/store";

export type JudgeState = {
  ok: boolean;
  error?: string;
  /** Where the JSON broke, so the field can point at it. */
  at?: { line: number; column: number };
  /** The judged state as shown back to the person, and the answer per check. Nothing is stored. */
  result?: { state: string; judgements: Judgement[] };
};

const Form = z.object({
  evalId: z.string().min(1),
  kind: z.enum(["text", "json"]),
  body: z.string(),
});

/** Validates the state and judges it against the eval's checks. */
export async function judgeState(_prev: JudgeState, formData: FormData): Promise<JudgeState> {
  const form = Form.safeParse(Object.fromEntries(formData));
  if (!form.success) return { ok: false, error: "Something's missing from the form." };
  const { evalId, kind, body } = form.data;

  let content: StateContent;
  if (kind === "json") {
    const parsed = parseJson(body);
    if (!parsed.ok) return { ok: false, error: parsed.message, at: { line: parsed.line, column: parsed.column } };
    content = { kind: "json", json: parsed.value };
  } else {
    const text = StateContent.safeParse({ kind: "text", text: body });
    if (!text.success) return { ok: false, error: text.error.issues[0]?.message ?? "Invalid text" };
    content = text.data;
  }

  const ev = await getEval(evalId);
  if (!ev) return { ok: false, error: "This eval no longer exists." };

  const state = content.kind === "json" ? JSON.stringify(content.json, null, 2) : content.text;
  try {
    return { ok: true, result: { state, judgements: await judge(content, ev) } };
  } catch (e) {
    console.error(`Judging eval ${evalId} failed`, e);
    return { ok: false, error: judgeError(e) };
  }
}

function judgeError(e: unknown) {
  if (!process.env.TYPESAFE_API_KEY) return "No decision model key is set. Add TYPESAFE_API_KEY to .env.local.";
  if (e instanceof AuthenticationError) return "The decision model rejected the API key. Check TYPESAFE_API_KEY.";
  if (e instanceof RateLimitError) return "The decision model is busy. Try again in a moment.";
  if (e instanceof TypeSafeError) return "The decision model couldn't judge this state. Try again.";
  return "Something went wrong judging this state.";
}
