import assert from "node:assert/strict";
import test from "node:test";
import { evidenceKind, evidenceTokenValues } from "../src/services/evidenceTokens";

test("word-card and table fields use the same evidence categories", () => {
  assert.equal(evidenceKind("Prefix"), "affix");
  assert.equal(evidenceKind("Suffix"), "affix");
  assert.equal(evidenceKind("First seen in HK English textbooks"), "textbook");
  assert.equal(evidenceKind("US grade reference"), "external");
  assert.equal(evidenceKind("Overall family rank"), null);
});
test("multiple affixes become separate values without breaking qualified phrases", () => {
  assert.deepEqual(evidenceTokenValues("able | ity", "affix"), ["able", "ity"]);
  assert.deepEqual(evidenceTokenValues("in / out; over", "affix"), ["in", "out", "over"]);
  assert.deepEqual(evidenceTokenValues('a (before, after) | "b, c"', "affix"), ["a (before, after)", '"b, c"']);
  assert.deepEqual(evidenceTokenValues("a (unfinished | b", "affix"), ["a (unfinished | b"]);
  assert.deepEqual(evidenceTokenValues("—", "affix"), []);
});
test("multiple year records stay separate while grade ranges and root glosses stay intact", () => {
  assert.deepEqual(evidenceTokenValues("P3 | S1", "textbook"), ["P3", "S1"]);
  assert.deepEqual(evidenceTokenValues("Grades 6–7", "external"), ["Grades 6–7"]);
  assert.deepEqual(evidenceTokenValues("string / strict", "root"), ["string", "strict"]);
  assert.deepEqual(evidenceTokenValues("tight, upright, stiff", "meaning"), ["tight", "upright", "stiff"]);
});
