import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { StaticShardRepository } from "../src/data/StaticShardRepository";
import { scan } from "../src/services/tokenizer";
import { resolveTextPrimary } from "../src/services/textPrimaryOwner";
import { readerLayerMarks } from "../src/services/readerHighlights";
import policy from "../src/services/reader_highlight_policy.js";
import { passageCoverage } from "../src/services/coverageLists";

test("independent colour, underline and year layers use exact forms without changing coverage", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (input) =>
    new Response(
      new Uint8Array(
        readFileSync(
          resolve(
            "public",
            new URL(String(input), "https://fixture.invalid").pathname.replace(
              /^\/HK-ELE-Teacher-App\//,
              "",
            ),
          ),
        ),
      ),
    );
  try {
    const repo = new StaticShardRepository("/HK-ELE-Teacher-App/hkele-data");
    const text = "We build a building. The buildings stressed students. Students left.";
    const results = (await repo.resolveOccurrences(text, scan(text).occurrences)).map(
      resolveTextPrimary,
    );
    const before = JSON.stringify(results),
      coverage = passageCoverage(results, "95");
    const form = (s: string) => results.find((r) => r.surface.toLowerCase() === s)!;
    const hk = {
      ...policy.layerDefaults,
      list: "95",
      yearSource: "hk",
      hkYear: "P4",
      yearMatch: "only",
    } as const;
    assert.equal(readerLayerMarks(form("building"), hk).year, false);
    assert.equal(readerLayerMarks(form("buildings"), hk).year, true);
    assert.equal(readerLayerMarks(form("stressed"), { ...hk, yearMatch: "later" }).year, true);
    const both = readerLayerMarks(form("buildings"), hk);
    assert.ok(both.rank);
    assert.equal(both.list, true);
    assert.deepEqual(readerLayerMarks(form("buildings"), { ...hk, rank: "off" }), {
      ...both,
      rank: null,
    });
    assert.deepEqual(readerLayerMarks(form("buildings"), { ...hk, list: "none" }), {
      ...both,
      list: false,
    });
    assert.deepEqual(readerLayerMarks(form("buildings"), { ...hk, yearSource: "none" }), {
      ...both,
      year: false,
    });
    const us = { ...hk, yearSource: "us", usGrade: "3" } as const;
    assert.equal(readerLayerMarks(form("build"), us).year, true);
    assert.equal(readerLayerMarks(form("building"), us).year, false);
    assert.equal(
      results.filter((r) => r.surface.toLowerCase() === "students" && readerLayerMarks(r, us).year)
        .length,
      2,
    );
    for (const target of ["90", "95", "98"] as const) {
      const outside = { ...us, list: "outside", outsideTarget: target } as const;
      assert.equal(
        results.filter((r) => readerLayerMarks(r, outside).list).length,
        passageCoverage(results, target).outside,
      );
      assert.equal(policy.layerListLabel(outside).includes(target), true);
      for (const r of results) {
        assert.deepEqual(readerLayerMarks(r, outside).rank, readerLayerMarks(r, us).rank);
        assert.equal(readerLayerMarks(r, outside).year, readerLayerMarks(r, us).year);
      }
    }
    assert.deepEqual(readerLayerMarks(form("buildings"), policy.layerPlain), {
      rank: null,
      list: false,
      year: false,
    });
    const defaults = readerLayerMarks(form("the"), policy.layerDefaults);
    assert.ok(defaults.rank);
    assert.equal(defaults.list, true);
    assert.equal(defaults.year, false);
    assert.equal(JSON.stringify(results), before);
    assert.deepEqual(passageCoverage(results, "95"), coverage);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("missing year records do not create boxes and source changes replace only year boxes", () => {
  const facts = {
    rank: 933,
    inList: true,
    cpb: false,
    awl: "AWL",
    msvl: "Health",
    firstSeen: null,
    usGrade: null,
  };
  for (const yearSource of ["hk", "us"] as const) {
    assert.deepEqual(
      policy.layerMarks(
        { ...policy.layerDefaults, list: "95", yearSource, hkYear: "P5", usGrade: "3" },
        facts,
      ),
      { rank: policy.rankBands[0], list: true, year: false },
    );
  }
});
