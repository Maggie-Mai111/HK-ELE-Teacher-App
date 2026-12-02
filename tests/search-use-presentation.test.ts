import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { StaticShardRepository } from "../src/data/StaticShardRepository";
import { searchCandidates, loadFamilySearchGroups, searchUseSummary } from "../src/services/wordFamilySearch";

test("search separates main families from all recorded alternatives, including alternatives-only results", async () => {
  const original = globalThis.fetch;
  globalThis.fetch = async input => new Response(new Uint8Array(readFileSync(
    "public/hkele-data/" + new URL(String(input)).pathname.split("/hkele-data/")[1]!,
  )));
  try {
    const repo = new StaticShardRepository("https://fixture.invalid/hkele-data");
    for (const [query, main, other] of [
      ["see", ["see"], ["cee"]], ["has", ["have"], ["ha", "hav"]],
      ["wall", ["wall"], ["well"]], ["spring", ["spring"], ["strain", "sprain"]],
      ["saw", ["see"], ["saw"]], ["does", ["do", "doe"], []],
      ["constructor", ["construct"], []], ["aa", [], ["aa"]],
      ["programme", ["programme"], ["program"]], ["stressed", ["stress"], []],
    ] as const) {
      const result = await repo.searchSurface(query);
      const candidates = searchCandidates(result);
      const groups = await loadFamilySearchGroups(repo, candidates, query);
      assert.deepEqual(groups.filter(g => !g.otherUse).map(g => g.family.display_family), main, query);
      assert.deepEqual(groups.filter(g => g.otherUse).map(g => g.family.display_family), other, query);
      assert.equal(groups.length, new Set(candidates.map(c => c.baseword_key)).size);
      assert.ok(groups.every(g => g.forms.length > 0));
      if (query === "see") assert.equal(searchUseSummary(groups), "1 main word family · 1 other recorded use");
    }
  } finally { globalThis.fetch = original; }
});

test("the same family in owners and alternatives remains primary and blocked families stay excluded", async () => {
  const original = globalThis.fetch;
  globalThis.fetch = async input => new Response(new Uint8Array(readFileSync(
    "public/hkele-data/" + new URL(String(input)).pathname.split("/hkele-data/")[1]!,
  )));
  try {
    const result = await new StaticShardRepository("https://fixture.invalid/hkele-data").searchSurface("see");
    const owner = result.owners[0]!;
    const candidates = searchCandidates({...result, alternatives:[...result.alternatives, owner, {...owner,baseword_key:"blocked",blocked:true}]});
    assert.equal(candidates.filter(c => c.baseword_key === owner.baseword_key).length,1);
    assert.equal(candidates.find(c => c.baseword_key === owner.baseword_key)?.searchAlternative,false);
    assert.ok(!candidates.some(c => c.baseword_key === "blocked"));
  } finally { globalThis.fetch = original; }
});
