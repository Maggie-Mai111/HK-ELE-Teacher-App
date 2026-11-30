import assert from "node:assert/strict";
import test from "node:test";
import { APP_GUIDE_STORAGE_KEY, createGuidePreference, guideTextPlan, offerFirstVisitGuide } from "../src/services/firstVisitGuide.js";

const empty = { draft: "", checkedText: null, editing: true, photoWork: false, knowledgeWork: false };
const fresh = { ready: true, seen: false, returningUser: false, blocked: false, findWords: true, hasSavedWords: false,
  work: { text: false, ocr: false, knowledge: false } };

test("first invitation waits for consent, preferences and saved selections to load", () => {
  assert.equal(offerFirstVisitGuide(fresh), true);
  for (const patch of [{ ready: false }, { returningUser: null }, { blocked: true }, { findWords: false }])
    assert.equal(offerFirstVisitGuide({ ...fresh, ...patch }), false);
});
test("returning users and saved records never trigger a new invitation", () => {
  for (const patch of [{ returningUser: true }, { seen: true }, { hasSavedWords: true }])
    assert.equal(offerFirstVisitGuide({ ...fresh, ...patch }), false);
  for (const key of ["text", "ocr", "knowledge"] as const)
    assert.equal(offerFirstVisitGuide({ ...fresh, work: { ...fresh.work, [key]: true } }), false);
});
test("the example is only inserted into a completely empty workspace", () => {
  assert.equal(guideTextPlan(empty).useExample, true);
  for (const patch of [{ draft: "Teacher's own text" }, { draft: " " }, { checkedText: "Old text" },
    { photoWork: true }, { knowledgeWork: true }]) assert.equal(guideTextPlan({ ...empty, ...patch }).useExample, false);
});
test("replaying uses checked results while an edited draft still needs checking", () => {
  assert.equal(guideTextPlan({ ...empty, draft: "Same text", checkedText: "Same text", editing: false }).stage, "explore");
  assert.equal(guideTextPlan({ ...empty, draft: "New text", checkedText: "Old text", editing: true }).stage, "check");
  const input = { ...empty, draft: "Keep my spacing  ", checkedText: "Earlier" };
  guideTextPlan(input); assert.equal(input.draft, "Keep my spacing  "); assert.equal(input.checkedText, "Earlier");
});
test("skip and start remember only the independent guide key, preserving notes and consent", async () => {
  const records = new Map([["hkele-lessons-v1", '{"notes":"Keep this"}'], ["privacy", "existing choice"]]);
  const storage = { getItem: async (key: string) => records.get(key) ?? null,
    setItem: async (key: string, value: string) => { records.set(key, value); } };
  const choice = createGuidePreference(storage); await choice.load(); assert.equal(choice.seen(), false);
  await choice.remember(); assert.equal(choice.seen(), true);
  assert.equal(records.get("hkele-lessons-v1"), '{"notes":"Keep this"}'); assert.equal(records.get("privacy"), "existing choice");
  assert.equal(records.get(APP_GUIDE_STORAGE_KEY), "seen");
  const reopened = createGuidePreference(storage); await reopened.load(); assert.equal(reopened.seen(), true);
});
test("storage rejection does not prevent finishing or replaying, and a late read cannot undo skip", async () => {
  const rejected = createGuidePreference({ getItem: async () => { throw Error("denied"); }, setItem: async () => { throw Error("denied"); } });
  await rejected.load(); await rejected.remember(); assert.equal(rejected.seen(), true);
  let finishRead!: (value: string | null) => void;
  const pending = createGuidePreference({ getItem: () => new Promise(resolve => { finishRead = resolve; }), setItem: async () => undefined });
  const load = pending.load(); await pending.remember(); finishRead(null); await load; assert.equal(pending.seen(), true);
});
