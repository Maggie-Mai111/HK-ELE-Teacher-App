import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {resolve} from "node:path";
import {StaticShardRepository} from "../src/data/StaticShardRepository";
import {scan} from "../src/services/tokenizer";
import {resolveTextPrimary} from "../src/services/textPrimaryOwner";
import {readerMultiMarks} from "../src/services/readerHighlights";
import {passageCoverage} from "../src/services/coverageLists";
import policy from "../src/services/reader_highlight_policy.js";
import {academicChoices, filterRelatedForms, formGradeChoices} from "../src/services/relatedFormFilters";
import type {FormRecord} from "../src/domain/hkele";

test("multi-list marks retain every membership and grades intersect source ranges", () => {
  const facts = {rank: 933, cpb: true, awl: 1, msvl: "Health", usGrade: "Grades 2–3", membership: {"90": true, "95": true, "98": true}};
  const settings = {ranks: ["rank1"], lists: ["awl", "cpb", "90", "95", "98", "msvl"], grades: ["3", "6"]};
  const marks = policy.multiMarks(settings, facts);
  assert.deepEqual(marks.lists.map(x => x.value), ["cpb", "90", "95", "98", "awl", "msvl"]);
  assert.ok(marks.rank); assert.ok(marks.year);
  assert.equal(policy.multiMarks({...settings, grades: ["4", "6"]}, facts).year, false);
  for (const value of [null, "", "No record", "Grade 15", "Grades 9–3"]) assert.equal(policy.multiMarks(settings, {...facts, usGrade: value}).year, false);
  for (const [record, grade] of [["Kindergarten", "0"], ["Kindergarten–Grade 1", "1"], ["Grade 12–College", "12"]])
    assert.ok(policy.multiMarks({...settings, grades: [grade!]}, {...facts, usGrade: record}).year);
  assert.deepEqual(policy.multiMarks(policy.multiPlain, facts), {rank: null, lists: [], year: false});
  assert.equal(policy.multiMarks({...settings, lists: []}, facts).year, true);
  assert.equal(policy.multiMarks({...settings, grades: []}, facts).lists.length, 6);
});

test("real passage keeps 10/11/12 coverage; selected lists form a union and outside target stays fixed", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async input => new Response(new Uint8Array(readFileSync(resolve("public", new URL(String(input), "https://fixture.invalid").pathname.replace(/^\/HK-ELE-Teacher-App\//, "")))));
  try {
    const repo = new StaticShardRepository("/HK-ELE-Teacher-App/hkele-data");
    const text = "Some students felt stressed in the corridor. The invigilator gave me an envelope.";
    const results = (await repo.resolveOccurrences(text, scan(text).occurrences)).map(resolveTextPrimary);
    const before = JSON.stringify(results);
    const counts = ["90", "95", "98"].map(target => results.filter(item => readerMultiMarks(item, {...policy.multiPlain, lists: [target]}).lists.length).length);
    assert.deepEqual(counts, [10, 11, 12]);
    const selected = {...policy.multiDefaults, lists: ["cpb", "95", "outside:95"], grades: ["3", "6"]};
    const output = results.map(item => readerMultiMarks(item, selected));
    assert.equal(output.filter(x => x.lists.length).length, 13);
    assert.deepEqual(results.filter((_, i) => output[i]!.lists.some(l => l.value === "outside:95")).map(x => x.surface), ["invigilator", "envelope"]);
    assert.deepEqual(results.filter((_, i) => output[i]!.year).map(x => x.surface), ["students", "stressed", "corridor"]);
    passageCoverage(results, "98");
    assert.deepEqual(results.map(item => readerMultiMarks(item, selected)), output);
    assert.equal(JSON.stringify(results), before);
  } finally {globalThis.fetch = originalFetch;}
});

test("related forms filter before pagination; OR within fields and AND across fields, All includes missing", () => {
  const forms = Array.from({length: 40}, (_, i) => ({form: `word${i}`, external_level_reference: i === 39 ? "Grades 2–3" : null, awl: i === 39 ? 1 : 0, msvl: i === 38 ? "Health;Science" : null}) as FormRecord);
  assert.equal(filterRelatedForms(forms, {grades: [], lists: []}).length, 40);
  assert.deepEqual(filterRelatedForms(forms, {grades: ["Grades 2–3"], lists: ["awl"]}).map(f => f.form), ["word39"]);
  assert.equal(filterRelatedForms(forms, {grades: [], lists: ["awl", "Health"]}).length, 2);
  assert.equal(filterRelatedForms(forms, {grades: ["Grades 2–3"], lists: ["Health"]}).length, 0);
  assert.equal(filterRelatedForms(forms, {grades: [], lists: ["msvl"]}).length, 1);
  assert.deepEqual(formGradeChoices(forms), [{value: "Grades 2–3", label: "Grades 2–3"}]);
  assert.deepEqual(academicChoices.slice(0, 2).map(o => o.value), ["awl", "msvl"]);
  assert.ok(academicChoices.slice(2).every(o => o.label.startsWith("MSVL — ")));
});
