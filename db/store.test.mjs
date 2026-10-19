// Store integration tests against the database in .env.test (npm run test:db). They empty it first.
import assert from "node:assert/strict";
import { after, before, beforeEach, test } from "node:test";
import postgres from "postgres";
import { migrate } from "./setup.mjs";
import {
  addCollection, addEval, closeStore, getEval, listCollections, listEvalIds, listEvals,
  removeCollection, removeEval, searchEvals, updateCollection, updateEval,
} from "../src/lib/store.ts";

const admin = postgres(process.env.DATABASE_URL, { onnotice: () => {} });

before(() => migrate(admin));
beforeEach(() => admin`truncate evals, collections`);
after(async () => {
  await closeStore();
  await admin.end();
});

// Keys deliberately out of alphabetical order: jsonb would re-sort them.
const checks = () => ({
  zeta_first: { type: "noul", instructions: "Is it first?" },
  alpha_second: {
    type: "choice",
    instructions: { question: "Which?", today: "16 October 2026" },
    criteria: { why_not: "Last alphabetically, first here", also: "Second" },
  },
  middle: { type: "score", instructions: "How much?", criteria: ["None", "Some", "Lots"], pass: 1 },
});

const ev = (over = {}) => ({ id: "resume", name: "Resume Screening", description: "Screens a senior engineer", model: "jev-preview", checks: checks(), ...over });

test("an eval reads back exactly as written, check and option order included", async () => {
  assert.equal(await addEval(ev()), "added");
  const back = await getEval("resume");
  assert.deepEqual(back, ev());
  assert.equal(JSON.stringify(back.checks), JSON.stringify(checks()));
  assert.equal(back.collectionId, undefined, "no collection reads back as Default, not null");
});

test("adding reports a taken id or a deleted collection instead of throwing", async () => {
  await addEval(ev());
  assert.equal(await addEval(ev({ name: "Other" })), "id-taken");
  assert.equal(await addEval(ev({ id: "other", collectionId: "gone" })), "collection-gone");
  assert.deepEqual(await listEvalIds(), ["resume"]);
});

test("updating saves every field and reports a missing eval or collection", async () => {
  await addCollection({ id: "hiring", name: "Hiring", description: "", icon: "users" });
  await addEval(ev());
  assert.equal(await updateEval(ev({ name: "Renamed", collectionId: "hiring" })), "saved");
  assert.deepEqual(await getEval("resume"), ev({ name: "Renamed", collectionId: "hiring" }));
  assert.equal(await updateEval(ev({ id: "nope" })), "not-found");
  assert.equal(await updateEval(ev({ collectionId: "gone" })), "collection-gone");
});

test("lists keep insertion order", async () => {
  for (const id of ["c", "a", "b"]) await addEval(ev({ id, name: id }));
  assert.deepEqual((await listEvals()).map((e) => e.id), ["c", "a", "b"]);
});

test("deleting a collection moves its evals to Default", async () => {
  await addCollection({ id: "hiring", name: "Hiring", description: "", icon: "book" });
  await addEval(ev({ collectionId: "hiring" }));
  assert.equal(await removeCollection("hiring"), true);
  assert.equal(await removeCollection("hiring"), false);
  assert.equal((await getEval("resume")).collectionId, undefined);
  assert.deepEqual(await listCollections(), []);
});

test("collections add once, update, and report a missing one", async () => {
  const c = { id: "hiring", name: "Hiring", description: "", icon: "book" };
  assert.equal(await addCollection(c), true);
  assert.equal(await addCollection(c), false);
  assert.equal(await updateCollection({ ...c, name: "People", icon: "users" }), true);
  assert.deepEqual(await listCollections(), [{ ...c, name: "People", icon: "users" }]);
  assert.equal(await updateCollection({ ...c, id: "nope" }), false);
});

test("removing an eval reports whether there was one", async () => {
  await addEval(ev());
  assert.equal(await removeEval("resume"), true);
  assert.equal(await removeEval("resume"), false);
});

test("search matches name or description, ignoring case, with % and _ taken literally", async () => {
  await addEval(ev());
  await addEval(ev({ id: "discount", name: "Discount check", description: "Flags offers above 50% off" }));
  await addEval(ev({ id: "plain", name: "Plain", description: "Nothing to see" }));
  const ids = async (q) => (await searchEvals(q)).map((e) => e.id);
  assert.deepEqual(await ids("RESUME"), ["resume"]);
  assert.deepEqual(await ids("senior engineer"), ["resume"]);
  assert.deepEqual(await ids("50%"), ["discount"]);
  assert.deepEqual(await ids("50% off"), ["discount"]);
  assert.deepEqual(await ids("5_%"), []);
  assert.deepEqual(await ids("  "), ["resume", "discount", "plain"]);
});
