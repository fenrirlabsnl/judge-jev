// Run with `npm test`.
import { test } from "node:test";
import assert from "node:assert/strict";
import { resolveTokens } from "./tokens.ts";

const morning = new Date("2026-10-19T10:00:00Z");

test("{{today}} becomes the date when judging, in Amsterdam time", () => {
  assert.deepEqual(resolveTokens({ question: "How many years?", today: "{{today}}" }, morning), { question: "How many years?", today: "October 19, 2026" });
  assert.equal(resolveTokens("As of {{today}}?", new Date("2026-10-19T23:30:00Z")), "As of October 20, 2026?");
});

test("the stored instructions are left alone, as are unknown tokens and plain text", () => {
  const i = { question: "q", today: "{{today}}" };
  resolveTokens(i, morning);
  assert.equal(i.today, "{{today}}");
  assert.equal(resolveTokens("{{tomorrow}} stays", morning), "{{tomorrow}} stays");
  assert.deepEqual(resolveTokens({ question: "q" }, morning), { question: "q" });
});
