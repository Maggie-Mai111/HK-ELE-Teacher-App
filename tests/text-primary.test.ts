import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { runInNewContext } from "node:vm";
import { resolveTextPrimary } from "../src/services/textPrimaryOwner";
import { StaticShardRepository } from "../src/data/StaticShardRepository";
import { scanTeacherText } from "../src/services/tokenizer";
import { setWordView } from "../src/services/wordView";
import { occurrenceInCoverage, passageCoverage } from "../src/services/coverageLists";
import help from "../src/content/teacherHelp.json";
import { readerMarks } from "../src/services/readerHighlights";
import policy from "../src/services/reader_highlight_policy.js";
import type { ResolvedOccurrence, SearchFamilyOwner } from "../src/domain/hkele";

test("App primary routing agrees with accepted Web routing for every current search spelling", () => {
  const context:Record<string,unknown>={};
  runInNewContext(readFileSync("tests/fixtures/web-text-primary-owner.js.txt","utf8"),context);
  const web=(context.HKELE_TEXT_PRIMARY as {primary:(item:ResolvedOccurrence)=>ResolvedOccurrence}).primary;
  const read=(path:string)=>JSON.parse(gunzipSync(readFileSync("public/hkele-data/"+path)).toString());
  const manifest=read("manifest.json.gz");
  let spellings=0, promoted=0, retained=0;
  for(const filename of readdirSync("public/hkele-data/search")){
    for(const [surface,row] of Object.entries(read("search/"+filename))){
      const owners=(row as [number, Array<[unknown[],string[],string[],unknown[]|null]>])[1].map(record=>({
        ...Object.fromEntries(manifest.family_fields.map((field:string,index:number)=>[field,record[0][index]])),
        blocked:false,match_classes:record[1],matched_forms:record[2],
        matched_form_evidence:record[3]?Object.fromEntries(manifest.form_fields.map((field:string,index:number)=>[field,record[3]![index]])):null,
      })) as SearchFamilyOwner[];
      const item={surface,status:owners.length>1?"AMBIGUOUS":"RESOLVED",owners} as ResolvedOccurrence;
      const actual=resolveTextPrimary(item), expected=web(item);
      assert.equal(actual.status,expected.status,surface);
      assert.deepEqual(actual.owners.map(owner=>owner.baseword_key),Array.from(expected.owners,owner=>owner.baseword_key),surface);
      assert.ok(actual.owners.every(owner=>owner.word_view==="all"));
      if(owners.length>1){
        if(actual.owners.length===1){promoted++;assert.equal(actual.sourceOwners,owners);assert.equal(actual.bestOwnerCount,1);}
        else retained++;
      }
      spellings++;
    }
  }
  assert.deepEqual({spellings,promoted,retained},{spellings:328328,promoted:6841,retained:173});
});

test("full Check a text stays independent of familiar Find words, including primary records, repeated counts and highlights",async()=>{
  const original=globalThis.fetch;
  globalThis.fetch=async input=>new Response(new Uint8Array(readFileSync("public/hkele-data/"+String(input).split("/hkele-data/")[1]!.split("?")[0])));
  setWordView("familiar");
  try{
    const repo=new StaticShardRepository("https://fixture.invalid/hkele-data");
    const text="The most popular schools reduce energy. They reduce energy. The ablest student saw the guru.";
    const results=(await repo.resolveOccurrences(text,scanTeacherText(text).occurrences)).map(resolveTextPrimary);
    for(const [word,rank,level] of [["reduce",431,"P3"],["most",99,"P2"]] as const){
      for(const item of results.filter(item=>item.surface===word)){
        assert.equal(item.status,"RESOLVED");assert.equal(item.owners[0]!.baseword_key,word);
        assert.equal(item.owners[0]!.current_hk_frequency_rank,rank);
        assert.equal(item.owners[0]!.matched_form_evidence?.first_seen_hk_textbooks,level);
      }
    }
    assert.equal(results.filter(item=>item.surface==="reduce").length,2);
    assert.equal(passageCoverage(results,"98").total,results.length);
    assert.equal(passageCoverage(results.filter(item=>item.surface==="ablest"),"98").included,1);
    assert.equal(passageCoverage(results.filter(item=>item.surface==="guru"),"98").included,0);
    const top={...policy.plain,rank:"rank1"} as const;
    assert.ok(results.filter(item=>item.surface==="most"||item.surface==="reduce").every(item=>readerMarks(item,top,"90").rank?.value==="rank1"));
    assert.ok(policy.rankOptions.find(option=>option.value==="rank6")?.label.includes("29,887"));
    assert.equal(results.filter(item=>readerMarks(item,{...policy.plain,list:"98"},"98").list).length,passageCoverage(results,"98").included);
  }finally{globalThis.fetch=original;setWordView("all");}
});

test("the worked guide example agrees with the current word records and passage coverage", async () => {
  const { word, family, records, passage, coverage } = help.workedExample;
  const original = globalThis.fetch;
  globalThis.fetch = async input => new Response(new Uint8Array(
    readFileSync("public/hkele-data/" + String(input).split("/hkele-data/")[1]!.split("?")[0]),
  ));
  try {
    const repo = new StaticShardRepository("https://fixture.invalid/hkele-data");
    const detail = await repo.getFamily(family);
    const form = detail.forms.find(item => item.form === word);
    assert.ok(form);
    const values = Object.fromEntries(records.map(({ label, value }) => [label, value]));
    assert.equal(values["First seen in HK textbooks"], form.first_seen_hk_textbooks);
    assert.equal(values["US grade reference"], form.external_level_reference);
    assert.equal(values["Academic Word List (AWL)"], form.awl ? "Listed" : "—");
    assert.equal(values["Middle School Vocabulary List (MSVL)"], String(form.msvl ?? "").replaceAll(" | ", " · "));
    assert.equal(values["HK family rank"], String(detail.family.current_hk_frequency_rank));

    const resolved = (await repo.resolveOccurrences(passage, scanTeacherText(passage).occurrences))
      .map(resolveTextPrimary);
    for (const target of ["90", "95", "98"] as const) {
      const summary = passageCoverage(resolved, target);
      assert.deepEqual([summary.included, summary.total], [coverage[target].matched, coverage.total]);
      assert.deepEqual(resolved.filter(item => !occurrenceInCoverage(item, target)).map(item => item.surface),
        coverage[target].outside);
    }
  } finally {
    globalThis.fetch = original;
  }
});

test("genuinely competing owners and blocked primary records are not silently collapsed",()=>{
  const a={baseword_key:"a",blocked:false,display_blocked:0,matched_form_evidence:{lookup_only:0,lexical_binding_status:"CURRENT_PRIMARY_AGGREGATE_WITH_SOURCE_BRANCHES"}} as unknown as SearchFamilyOwner;
  const b={...a,baseword_key:"b"};
  for(const owners of [[a,b],[{...a,blocked:true},{...b,matched_form_evidence:{lookup_only:1}}]]){
    const result=resolveTextPrimary({status:"AMBIGUOUS",owners} as ResolvedOccurrence);
    assert.equal(result.status,"AMBIGUOUS");assert.equal(result.owners.length,2);
  }
});
