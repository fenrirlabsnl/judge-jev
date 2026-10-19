// Run with `npm test`. Numbers are the Resume Screening example from the design.
import { test } from "node:test";
import assert from "node:assert/strict";
import { analyse } from "./analyse.ts";

const score = (criteria) => ({ type: "score", instructions: "q", criteria });
const choice = { type: "choice", instructions: "q", criteria: { steady_growth: "a", lateral_moves: "b", job_hopping: "c", unclear: "d" } };

test("score: short criteria answer by text, expected score and max", () => {
  const a = analyse(score(["None", "2 years", "4 years", "6 years", "8 years", "10+ years"]), { 2: 2, 3: 97, 4: 1 }, 98);
  assert.equal(a.answer, "6 years");
  assert.deepEqual(a.stat, { label: "Score", value: "3.0", suffix: " / 5" });
});

test("score: long criteria answer as Level n", () => {
  assert.equal(analyse(score(["x".repeat(30), "y".repeat(30)]), { 1: 90, 0: 10 }).answer, "Level 1");
});

test("yes / no: answer as Yes or No, confidence falls back to the top probability", () => {
  const a = analyse({ type: "noul", instructions: "q" }, { true: 98, false: 2 });
  assert.equal(a.answer, "Yes");
  assert.equal(a.stat.label, "Yes / No");
  assert.equal(a.confidence, 98);
  assert.equal(a.options[0].text, "");
});

test("choice: humanised answer and a runner-up only when it holds 10% or more", () => {
  const a = analyse(choice, { steady_growth: 84, lateral_moves: 1, job_hopping: 15 }, 79);
  assert.equal(a.answer, "Steady growth");
  assert.equal(a.stat.label, "Choice");
  assert.equal(a.confidence, 79);
  assert.deepEqual(a.alt, { name: "Job hopping", p: 15 });
  assert.equal(analyse(choice, { steady_growth: 95, unclear: 5 }).alt, null);
});

test("choice: options show the name people typed, not the key", () => {
  const labelled = { ...choice, labels: { job_hopping: "Job-hopping (< 1 yr)" } };
  const a = analyse(labelled, { job_hopping: 82, steady_growth: 18 });
  assert.deepEqual(a.options.map((o) => o.chip), ["Steady growth", "Lateral moves", "Job-hopping (< 1 yr)", "Unclear"]);
  assert.equal(a.answer, "Job-hopping (< 1 yr)");
  assert.equal(a.options[2].key, "job_hopping");
});

test("percentages show as whole numbers", () => {
  const a = analyse({ type: "noul", instructions: "q" }, { true: 56.99999999999999, false: 43.00000000000001 });
  assert.equal(a.topP, 57);
  assert.deepEqual(a.options.map((o) => o.p), [57, 43]);
});
