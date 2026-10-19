// Run with `npm test`.
import { test } from "node:test";
import assert from "node:assert/strict";
import { buildCollection, buildEval, detailIssues, editCollection, slugify } from "./newEval.ts";
import { Collection, Eval } from "./schema.ts";

const checks = JSON.stringify({
  mentorship_demonstrated: { type: "noul", instructions: "Does the resume demonstrate mentoring experience?" },
  career_progression: { type: "choice", instructions: "Which progression?", criteria: { steady_growth: "a", unclear: "b" } },
});

/** A valid new eval, with any field overridden. */
const build = (input = {}, context = {}) =>
  buildEval(
    { name: "X", description: "Screens CVs.", model: "jev-preview", checksJson: checks, collectionId: "", ...input },
    { takenIds: [], collectionIds: [], ...context },
  );

test("valid details and checks build an eval with a slug id", () => {
  const r = build({ name: "  Resume Screening ", description: " Screens CVs. " });
  assert.equal(r.ok, true);
  assert.equal(r.eval.id, "resume-screening");
  assert.equal(r.eval.name, "Resume Screening");
  assert.equal(r.eval.description, "Screens CVs.");
  assert.equal(r.eval.model, "jev-preview");
  assert.deepEqual(Object.keys(r.eval.checks), ["mentorship_demonstrated", "career_progression"]);
});

test("a taken id gets a number", () => {
  assert.equal(build({ name: "Resume Screening" }, { takenIds: ["resume-screening", "resume-screening-2"] }).eval.id, "resume-screening-3");
  assert.equal(slugify("!!!"), "evaluation");
});

test("editing an evaluation keeps its id, even when renamed", () => {
  const r = build({ name: "Renamed" }, { takenIds: ["resume-screening"], id: "resume-screening" });
  assert.equal(r.eval.id, "resume-screening");
  assert.equal(r.eval.name, "Renamed");
});

test("details list every problem at once, in plain words", () => {
  assert.deepEqual(detailIssues({ name: " ", description: "", model: "gpt" }), ["Give the evaluation a name.", "Add a description.", "Pick a model."]);
  assert.deepEqual(detailIssues({ name: "X".repeat(81), description: "d".repeat(501), model: "jev-preview" }), [
    "Keep the name to 80 characters or fewer.",
    "Keep the description to 500 characters or fewer.",
  ]);
  assert.deepEqual(detailIssues({ name: "X", description: "d", model: "jev-preview" }), []);
});

test("missing details, empty checks and broken JSON are refused", () => {
  assert.equal(build({ name: " " }).error, "Give the evaluation a name.");
  assert.equal(build({ description: "  " }).error, "Add a description.");
  assert.equal(build({ model: "gpt" }).error, "Pick a model.");
  assert.equal(build({ checksJson: "  " }).error, "Add the checks as Jev JSON.");
  assert.match(build({ checksJson: '{ "a": ' }).error, /line 1/);
});

test("invalid checks name the check and field", () => {
  const bad = JSON.stringify({ career_progression: { type: "choice", instructions: "q", criteria: { only: "one" } } });
  assert.match(build({ checksJson: bad }).error, /^career_progression\.criteria: Add at least two options\./);
  assert.match(build({ checksJson: "{}" }).error, /^checks: At least one check/);
  const blank = JSON.stringify({ depth: { type: "score", instructions: "", criteria: ["Low", ""] } });
  assert.equal(build({ checksJson: blank }).error, "depth.instructions: Add the question.\ndepth.criteria.1: Describe every level.");
});

test("an eval can go in an existing category, not a missing one", () => {
  assert.equal(build({ collectionId: "hiring" }, { collectionIds: ["hiring"] }).eval.collectionId, "hiring");
  assert.equal(build().eval.collectionId, undefined);
  assert.equal(build({ collectionId: "gone" }, { collectionIds: ["hiring"] }).error, "That category no longer exists.");
});

test("evals saved before description and model existed still load", () => {
  const old = Eval.parse({ id: "old", name: "Old", checks: JSON.parse(checks) });
  assert.equal(old.description, "");
  assert.equal(old.model, "jev-preview");
});

/** A valid new category, with any field overridden. */
const category = (input = {}, takenIds = []) => buildCollection({ name: "Hiring", description: "", icon: "book", ...input }, takenIds);

test("categories need a name and get a free id that is never 'default'", () => {
  assert.equal(category({ name: " Hiring " }, ["hiring"]).collection.id, "hiring-2");
  assert.equal(category({ name: "Default" }).collection.id, "default-2");
  assert.equal(category({ name: "  " }).error, "Give the category a name.");
});

test("categories keep a trimmed description and their icon", () => {
  assert.deepEqual(category({ description: " Screens CVs. ", icon: "users" }).collection, { id: "hiring", name: "Hiring", description: "Screens CVs.", icon: "users" });
  assert.equal(category({ description: "x".repeat(201) }).error, "Keep the description to 200 characters or fewer.");
  assert.equal(category({ icon: "rocket" }).error, "Pick one of the icons.");
});

test("categories saved before description and icon existed still load", () => {
  assert.deepEqual(Collection.parse({ id: "old", name: "Old" }), { id: "old", name: "Old", description: "", icon: "book" });
});

test("editing a category keeps its id and checks the fields like creating one", () => {
  const edit = (input = {}, id = "hiring") => editCollection(id, { name: "Hiring", description: "", icon: "book", ...input }, ["hiring"]);
  assert.deepEqual(edit({ name: " Recruiting ", description: " CVs ", icon: "star" }).collection, { id: "hiring", name: "Recruiting", description: "CVs", icon: "star" });
  assert.equal(edit({ name: "" }).error, "Give the category a name.");
  assert.equal(edit({}, "gone").error, "That category no longer exists.");
  assert.equal(edit({}, "default").error, "That category no longer exists.");
});
