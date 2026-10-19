// Run with `npm test`.
import { test } from "node:test";
import assert from "node:assert/strict";
import { toDecision } from "./decision.ts";

test("yes / no: yes from 0.5, confidence is the likelier side", () => {
  const d = toDecision({ type: "noul", instructions: "q" }, { type: "noul", noul: 0.2 });
  assert.deepEqual(d.answer, { type: "noul", value: false });
  assert.equal(d.confidence, 0.8);
  assert.deepEqual(d.probs, { true: 20, false: 80 });
});

test("score: the most likely level, as percentages", () => {
  const d = toDecision(
    { type: "score", instructions: "q", criteria: ["a", "b", "c"] },
    { type: "score", score: 1.4, confidence: 0.6, probabilities: { 0: 0.1, 1: 0.4, 2: 0.5 } },
  );
  assert.deepEqual(d.answer, { type: "score", value: 2 });
  assert.equal(d.probs["2"], 50);
});

test("choice: the chosen label", () => {
  const d = toDecision(
    { type: "choice", instructions: "q", criteria: { yes: "", no: "" } },
    { type: "choice", choice: "no", confidence: 0.9, probabilities: { yes: 0.1, no: 0.9 } },
  );
  assert.deepEqual(d.answer, { type: "choice", value: "no" });
  assert.equal(d.confidence, 0.9);
});

test("mismatched answer type throws", () => {
  assert.throws(() => toDecision({ type: "noul", instructions: "q" }, { type: "choice", choice: "x", confidence: 1, probabilities: {} }));
});
