import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { scanTeacherText, scan } from "../src/services/tokenizer";
import { StaticShardRepository } from "../src/data/StaticShardRepository";
import { resolveTextPrimary } from "../src/services/textPrimaryOwner";
import { passageCoverage } from "../src/services/coverageLists";
import { textReaderSegments } from "../src/services/textReaderService";
import { estimatePassageReadability } from "../src/services/readabilityService";

test("non-Latin passages have no counted words, while source spans stay exact", () => {
  for (const text of ["你好，这是测试。", "日本語 한국어", "مرحبا بالعالم", "Привет мир", "𠀀𠀁"] ) {
    const result = scanTeacherText(text);
    assert.equal(result.occurrences.length, 0);
    assert.ok(result.excludedSpans.length > 0);
    for (const span of result.excludedSpans)
      assert.equal(text.slice(span.startOffset, span.endOffset), span.surface);
  }
});

test("script filtering preserves unknown English and accented or unclear Latin forms", () => {
  const result = scanTeacherText("the cat 小猫 stresssed zzznotaword café com\u200bputer can't've");
  assert.deepEqual(result.occurrences.map(x => x.surface),
    ["the", "cat", "stresssed", "zzznotaword", "café", "com\u200bputer", "can't've"]);
  assert.deepEqual(result.excludedSpans.map(x => x.surface), ["小猫"]);
  assert.deepEqual(scanTeacherText("bonjour hola").occurrences.map(x => x.surface), ["bonjour", "hola"]);
});

test("joined scripts are flagged rather than split into misleading English matches", () => {
  const result = scanTeacherText("the猫 сat English"); // Cyrillic c in the second form.
  assert.deepEqual(result.occurrences.map(x => x.surface), ["English"]);
  assert.equal(result.excludedSpans.length, 2);
  assert.ok(result.excludedSpans.every(x => x.mixedScripts));
});

test("500-word limit applies to counted candidates, not excluded Chinese notes", () => {
  assert.equal(scanTeacherText("word 中文 ".repeat(500)).occurrences.length, 500);
  assert.throws(() => scanTeacherText("word 中文 ".repeat(501)), /500/);
});

test("strict legacy scan remains unchanged for non-Latin input", () => {
  const result = scan("中文");
  assert.equal(result.occurrences.length, 1);
  assert.equal(result.occurrences[0]?.tokenStatus, "UNSUPPORTED_TOKEN");
});

test("mixed-script passages do not produce a misleading readability score", () => {
  const english = "The cat sat on the mat. ".repeat(6);
  const mixed = english + "中文说明。";
  assert.equal(estimatePassageReadability(english, scanTeacherText(english).occurrences).status, "READY");
  const result = estimatePassageReadability(mixed, scanTeacherText(mixed).occurrences);
  assert.equal(result.status, "NON_LATIN_TEXT");
  assert.equal(result.fleschReadingEase, null);
});

test("real lexicon coverage excludes Chinese but retains unknown English, offsets and the 13-word example", async () => {
  const original = globalThis.fetch;
  globalThis.fetch = async input => new Response(new Uint8Array(readFileSync(
    "public/hkele-data/" + String(input).split("/hkele-data/")[1]!.split("?")[0],
  )));
  try {
    const repo = new StaticShardRepository("https://fixture.invalid/hkele-data");
    for (const [text, expectedTotal, expectedIncluded] of [
      ["the cat 小猫", 2, 2],
      ["the cat stresssed 小猫", 3, 2],
      ["the cat the 小猫", 3, 3],
    ] as const) {
      const records = (await repo.resolveOccurrences(text, scanTeacherText(text).occurrences)).map(resolveTextPrimary);
      const coverage = passageCoverage(records, "95");
      assert.equal(coverage.total, expectedTotal);
      assert.equal(coverage.included, expectedIncluded);
      assert.equal(textReaderSegments(text, records).map(x => x.text).join(""), text);
      for (const item of records) assert.equal(text.slice(item.startOffset, item.endOffset), item.surface);
    }
    const text = "Some students felt stressed in the corridor. The invigilator gave me an envelope.";
    const records = (await repo.resolveOccurrences(text, scanTeacherText(text).occurrences)).map(resolveTextPrimary);
    assert.deepEqual((["90", "95", "98"] as const).map(t => passageCoverage(records, t).included), [10, 11, 12]);
    assert.equal(records.length, 13);
  } finally { globalThis.fetch = original; }
});
