import assert from "node:assert/strict";
import test from "node:test";
import { dictionaryUrl } from "../src/services/dictionaryLookup.js";
import { interpret } from "../src/services/hk_year_request.js";
import { AI_FILTER_GRADES, validateAiFilterResult } from "../src/domain/aiFilterSchema.js";
import { matchesAiWord } from "../src/services/aiFormFilter.js";
import { teacherAiScope } from "../src/services/teacherAiPresentation.js";
import type { FormRecord } from "../src/domain/hkele.js";

test("dictionary links preserve exact forms, phrases, case and punctuation", () => {
  for (const word of ["building", "buildings", "stressed", "ice cream", "can't", "café", "a/b", "a#b", 'a\"b']) {
    const url = new URL(dictionaryUrl(word)!);
    assert.equal(url.origin, "https://en.wiktionary.org");
    assert.equal(url.hash, "#English");
    assert.equal(decodeURIComponent(url.pathname.slice(6)), word.replace(/\s+/g, "_"));
  }
  assert.notEqual(dictionaryUrl("building"), dictionaryUrl("build"));
  assert.equal(dictionaryUrl(" ice  cream "), dictionaryUrl("ice cream"));
  for (const word of ["", " ", null, undefined, "\uD800"]) assert.equal(dictionaryUrl(word), null);
});
test("HK year requests preserve exact and inclusive/exclusive bounds through the APP executor", () => {
  for (const [i, year] of AI_FILTER_GRADES.entries()) {
    for (const [operator, lo, hi] of [["in",i,i],["by",0,i],["before",0,i-1],["after",i+1,11],["from",i,11]] as const) {
      const result = interpret(`words first observed ${operator} ${year}`);
      if (lo > 11 || hi < 0) { assert.equal(result, null); continue; }
      const filters = validateAiFilterResult(result).filters!;
      for (const [n, stage] of AI_FILTER_GRADES.entries()) {
        assert.equal(matchesAiWord({ first_seen_hk_textbooks: stage } as FormRecord, filters), n >= lo && n <= hi);
      }
      assert.equal(matchesAiWord({ first_seen_hk_textbooks: null } as FormRecord, filters), false);
    }
  }
});
test("explicit HK requests keep selected list scope and normalize school-year names", () => {
  for (const year of ["S5", "s 5", "Form 5", "F.5", "Secondary 5"]) {
    const query = `Please find words first seen in HK English textbooks by ${year}.`;
    const result = interpret(query)!;
    assert.equal(result.filters!.earliestObservedTo, "S5");
    assert.equal(teacherAiScope(query, "core95", result), "core95");
  }
  assert.equal(interpret("words in textbooks by P2")!.filters!.earliestObservedTo, "P2");
  assert.equal(interpret("words first seen from P6 to S5")!.filters!.earliestObservedFrom, "P6");
});
test("extra conditions and ambiguous class requests stay with AI instead of being discarded", () => {
  for (const query of ["words for my S5 class", "words first seen by Grade 11", "words first seen by S5 with root act", "words first seen in S5 except external", "words first seen by S7", "words first seen from S5 to S1", "words in chemistry textbooks by S5"]) {
    assert.equal(interpret(query), null, query);
  }
});
