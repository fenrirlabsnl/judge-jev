import type { Instructions } from "./schema.ts";

/**
 * Tokens a check's instructions can carry, worked out when judging rather than stored:
 * `{{today}}` becomes e.g. "October 19, 2026" (Amsterdam time). Unknown tokens are left as typed.
 */
// ponytail: one token; add entries here when another is needed.
const TOKENS: Record<string, (now: Date) => string> = {
  today: (now) => new Intl.DateTimeFormat("en-US", { dateStyle: "long", timeZone: "Europe/Amsterdam" }).format(now),
};

const fill = (text: string, now: Date) => text.replace(/\{\{(\w+)\}\}/g, (match, name: string) => TOKENS[name]?.(now) ?? match);

/** The instructions as the decision model should see them; the stored value is not changed. */
export function resolveTokens(i: Instructions, now = new Date()): Instructions {
  if (typeof i === "string") return fill(i, now);
  return Object.fromEntries(Object.entries(i).map(([k, v]) => [k, fill(v, now)]));
}

/** Context the builder offers ready-made: a fixed name and a token worked out when judging. */
export const CONTEXT_PRESETS = [{ label: "Today's date", about: "The date the state is judged on.", key: "today", value: "{{today}}" }];
