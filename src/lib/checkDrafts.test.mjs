// Run with `npm test`.
import { test } from "node:test";
import assert from "node:assert/strict";
import { fromChecks, newDraft, problemOf, toChecks } from "./checkDrafts.ts";
import { Check } from "./schema.ts";

const jev = {
  department: { type: "choice", instructions: "Which team should handle this", criteria: { billing: "Payment issues", technical: "Bugs" } },
  is_urgent: { type: "noul", instructions: "The message conveys urgency" },
  refund: { type: "noul", instructions: "Requests a refund?", criteria: { true: "Asks for money back", false: "Does not" } },
  frustration: { type: "score", instructions: "How frustrated", criteria: ["Calm", "Frustrated", "Very angry"] },
};

test("Jev JSON round-trips through the builder unchanged", () => {
  const drafts = fromChecks(jev);
  assert.equal(drafts.ok, true);
  assert.deepEqual(drafts.value.map((d) => d.type), ["choice", "noul", "noul", "score"]);
  assert.deepEqual(toChecks(drafts.value).value, jev);
});

test("structured instructions round-trip as a question plus context fields", () => {
  const x = { years: { type: "score", instructions: { question: "How many years?", today: "September 15, 2026" }, criteria: ["None", "2 years"] } };
  const d = fromChecks(x).value[0];
  assert.equal(d.instructions, "How many years?");
  assert.deepEqual(d.context.map((f) => [f.key, f.value]), [["today", "September 15, 2026"]]);
  assert.deepEqual(toChecks([d]).value, x);
  assert.equal(toChecks([{ ...d, context: [] }]).value.years.instructions, "How many years?");
});

test("context fields need distinct names, and question is taken", () => {
  const d = { ...newDraft("noul"), name: "X", instructions: "q" };
  const f = (key) => ({ uid: key, key, value: "v" });
  assert.equal(problemOf({ ...d, context: [f(" ")] }), "Name every context field.");
  assert.equal(problemOf({ ...d, context: [f("today"), f("today")] }), "Two context fields are both called “today”.");
  assert.equal(problemOf({ ...d, context: [f("question")] }), "“question” is taken by the question itself.");
  assert.deepEqual(toChecks([{ ...d, context: [f(""), f("question")] }], false).value.x.instructions, { question: "q", field_1: "v", question_2: "v" });
});

test("the builder refuses JSON it would lose", () => {
  assert.match(fromChecks({ x: { type: "noul", instructions: "q", pass: "true" } }).error, /uses pass/);
  assert.match(fromChecks({ x: { type: "score", instructions: { today: "now" }, criteria: ["a", "b"] } }).error, /no question/);
  assert.match(fromChecks([]).error, /object keyed by check id/);
});

test("names become ids and keys; a name the id can't give back is kept as the label", () => {
  const c = { ...newDraft("choice"), name: "Career progression", instructions: "q" };
  c.options = [{ uid: "1", name: "Steady growth", text: "a" }, { uid: "2", name: "10+ moves", text: "b" }];
  const llm = { ...newDraft("noul"), name: "LLM experience", instructions: "q" };
  const out = toChecks([c, llm]).value;
  assert.deepEqual(Object.keys(out), ["career_progression", "llm_experience"]);
  assert.deepEqual(Object.keys(out.career_progression.criteria), ["steady_growth", "10_moves"]);
  assert.equal(out.career_progression.label, undefined);
  assert.equal(out.llm_experience.label, "LLM experience");
  assert.equal(fromChecks(out).value[1].name, "LLM experience");
});

test("option names the key can't give back are kept as labels, and come back in the builder", () => {
  const c = { ...newDraft("choice"), name: "Seniority", instructions: "q" };
  c.options = [{ uid: "1", name: "Job hopping", text: "a" }, { uid: "2", name: "VP or above", text: "b" }];
  const out = toChecks([c]).value.seniority;
  assert.deepEqual(out.criteria, { job_hopping: "a", vp_or_above: "b" });
  assert.deepEqual(out.labels, { vp_or_above: "VP or above" });
  assert.deepEqual(fromChecks({ seniority: out }).value[0].options.map((o) => o.name), ["Job hopping", "VP or above"]);
  assert.equal(Check.safeParse({ ...out, labels: { gone: "Gone" } }).success, false);
});

test("names must be present and not clash", () => {
  const a = { ...newDraft("noul"), name: "Is urgent", instructions: "q" };
  assert.match(toChecks([]).error, /at least one check/);
  assert.match(toChecks([{ ...a, name: " " }]).error, /^Check 1: give it a name/);
  assert.match(toChecks([a, { ...a, uid: "b", name: "Is  urgent!" }]).error, /both called/);
  const c = { ...newDraft("choice"), name: "Dept", instructions: "q" };
  c.options = [{ uid: "1", name: "Billing", text: "" }, { uid: "2", name: "billing", text: "" }];
  assert.match(toChecks([c]).error, /two options are both called/);
});

test("a Yes / No check only carries criteria when a meaning is given", () => {
  const a = { ...newDraft("noul"), name: "X", instructions: "q" };
  assert.deepEqual(toChecks([a]).value, { x: { type: "noul", instructions: "q" } });
  assert.deepEqual(toChecks([{ ...a, yes: "y" }]).value.x.criteria, { true: "y", false: "" });
});

test("lenient conversion fills in missing and clashing names instead of refusing", () => {
  const blank = newDraft("choice");
  const named = { ...newDraft("noul"), name: "Is urgent" };
  const out = toChecks([blank, named, { ...named, uid: "b" }], false);
  assert.equal(out.ok, true);
  assert.deepEqual(Object.keys(out.value), ["check_1", "is_urgent", "is_urgent_2"]);
  assert.deepEqual(Object.keys(out.value.check_1.criteria), ["option_1", "option_2"]);
  assert.deepEqual(toChecks([], false).value, {});
  assert.equal(toChecks([blank]).ok, false);
});

test("problemOf names the first thing a check is missing, in plain words", () => {
  assert.equal(problemOf(newDraft("noul")), "Give it a name.");
  assert.equal(problemOf({ ...newDraft("noul"), name: "X" }), "Add the question.");
  assert.equal(problemOf({ ...newDraft("noul"), name: "X", instructions: "q" }), null);

  const choice = { ...newDraft("choice"), name: "X", instructions: "q" };
  assert.equal(problemOf({ ...choice, options: [{ uid: "1", name: "A", text: "" }] }), "Add at least two options.");
  assert.equal(problemOf(choice), "Give every option a name.");
  assert.equal(problemOf({ ...choice, options: [{ uid: "1", name: "A", text: "" }, { uid: "2", name: "a", text: "" }] }), "Two options are both called “a”.");

  const score = { ...newDraft("score"), name: "X", instructions: "q" };
  assert.equal(problemOf({ ...score, levels: [{ uid: "1", text: "Low" }] }), "Add at least two levels.");
  assert.equal(problemOf(score), "Describe every level.");
  assert.equal(problemOf({ ...score, levels: [{ uid: "1", text: "Low" }, { uid: "2", text: "High" }] }), null);
});

test("strict conversion refuses an incomplete check, naming it", () => {
  assert.equal(toChecks([{ ...newDraft("noul"), name: "Is urgent" }]).error, "Is urgent: add the question.");
  assert.equal(toChecks([{ ...newDraft("score"), name: "Depth", instructions: "q" }]).error, "Depth: describe every level.");
});
