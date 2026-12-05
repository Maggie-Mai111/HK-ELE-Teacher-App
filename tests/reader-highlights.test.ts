import { expressionLabel } from "../src/services/compoundPresentation";
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { readerMarks } from "../src/services/readerHighlights";
import policy from "../src/services/reader_highlight_policy.js";
import { StaticShardRepository } from "../src/data/StaticShardRepository";
import { WordViewRepository } from "../src/data/WordViewRepository";
import { CompoundRepository } from "../src/data/CompoundRepository";
import { setWordView, type WordView } from "../src/services/wordView";
import { passageCoverage } from "../src/services/coverageLists";
import { scan } from "../src/services/tokenizer";
import { resolveTextPrimary } from "../src/services/textPrimaryOwner";
import { familyCoverageMemberships } from "../src/domain/hkele";

async function withFiles(run: (base:StaticShardRepository)=>Promise<void>) {
  const old=globalThis.fetch;
  globalThis.fetch=async input=>new Response(new Uint8Array(readFileSync(resolve("public",new URL(String(input),"https://fixture.invalid").pathname.replace(/^\/HK-ELE-Teacher-App\//,"")))));
  try{await run(new StaticShardRepository("/HK-ELE-Teacher-App/hkele-data"));}
  finally{globalThis.fetch=old;setWordView("all");}
}
test("reader list highlights use the exact selected main/familiar members and leave original counts unchanged",()=>withFiles(async base=>{
  const text="I saw the guru. The ablest student saw the guru. xyzzy";
  for(const view of ["all","familiar"] as WordView[]){
    setWordView(view);const repo=view==="all"?base:new WordViewRepository(base,view);
    const results=await repo.resolveOccurrences(text,scan(text).occurrences);
    const original=JSON.stringify(results),counts=passageCoverage(results,"98");
    const sets=(["90","95","98"] as const).map(target=>new Set(results.filter(item=>readerMarks(item,{...policy.plain,list:target},target).list).map(item=>item.occurrenceId)));
    assert.ok([...sets[0]!].every(id=>sets[1]!.has(id)));assert.ok([...sets[1]!].every(id=>sets[2]!.has(id)));
    assert.equal(sets[2]!.size,counts.included);
    const guru=results.filter(r=>r.surface==="guru");assert.ok(guru.every(r=>sets[2]!.has(r.occurrenceId)===(view==="familiar")));
    const outside=results.filter(item=>readerMarks(item,{...policy.plain,list:"outside"},"98").list);
    assert.equal(outside.length+sets[2]!.size,results.length);
    assert.equal(results.length,11);assert.equal(JSON.stringify(results),original);
  }
}));
test("a family card shows each nested list the family belongs to",()=>withFiles(async base=>{
  for(const view of ["all","familiar"] as WordView[]){
    setWordView(view);
    const repo=view==="all"?base:new WordViewRepository(base,view);
    const family=(await repo.searchSurface("stress")).owners.find(owner=>owner.baseword_key==="stress");
    assert.ok(family);
    assert.deepEqual(familyCoverageMemberships(family),["90","95","98"]);
  }
}));
test("sealed formation category suppresses technologies badge without changing ordinary owners or true compounds",()=>withFiles(async base=>{
  const repo=new CompoundRepository(base);
  for(const word of ["technology","technologies"]){
    const ordinary=await base.searchSurface(word),result=await repo.searchSurface(word);
    assert.equal(expressionLabel(result.expression ?? undefined),"Word");assert.equal(result.expression?.formationCategory,"LEARNED_COMBINING_FORM_RELATION");assert.deepEqual(result.owners,ordinary.owners);assert.ok([ordinary.status,"REGISTERED_EXPRESSION"].includes(result.status));
  }
  assert.equal(expressionLabel((await repo.searchSurface("classroom")).expression ?? undefined),"Compound");
  assert.ok((await repo.searchSurface("homework")).expression);
  const text="Schools use energy-efficient technologies.";
  const tokens=scan(text).occurrences,results=await repo.resolveOccurrences(text,tokens);
  assert.equal(results.length,tokens.length);assert.equal(expressionLabel(results.find(item=>item.surface==="technologies")!.expression ?? undefined),"Word");
}));

test("explicit HK ranks and core lists overlap by occurrence without changing the coverage target", () => withFiles(async base => {
  const text = "The most popular schools reduce waste. The schools reduce waste.";
  const results = (await base.resolveOccurrences(text, scan(text).occurrences)).map(resolveTextPrimary);
  const first=results[0]!;
  const defaults=readerMarks(first,policy.defaults,"98");
  assert.equal(defaults.rank?.value,"rank1");
  assert.equal(defaults.cpb,true);
  assert.equal(defaults.list,false);
  const settings={...policy.defaults,rank:"rank1",list:"90"} as const;
  assert.deepEqual(readerMarks(first,settings,"98"),{rank:defaults.rank,list:true,cpb:true});
  assert.deepEqual(readerMarks(first,policy.plain,"98"),{rank:null,list:false,cpb:false});
  assert.equal(results.filter(item=>readerMarks(item,settings,"98").list).length,passageCoverage(results,"90").included);
  assert.equal(results.filter(item=>readerMarks(item,{...settings,list:"outside"},"98").list).length,passageCoverage(results,"98").outside);
}));

test("class-year marking uses the exact spelling and includes each use at the selected year or later", () => withFiles(async base => {
  const text = "Most students reduce waste. We reduce this too. Technologies help.";
  const results = (await base.resolveOccurrences(text, scan(text).occurrences)).map(resolveTextPrimary);
  const usesOf = (surface: string) => results.filter(item => item.surface.toLowerCase() === surface);
  const p3 = {...policy.defaults,classYear:"P3"} as const;
  const p4 = {...p3,classYear:"P4"} as const;
  const before = JSON.stringify(results);
  const counts = passageCoverage(results,"90");
  assert.equal(usesOf("reduce").length,2);
  for (const item of usesOf("reduce")) {
    assert.equal(item.owners[0]?.matched_form_evidence?.first_seen_hk_textbooks,"P3");
    assert.equal(readerMarks(item,p3,"90").list,true);
    assert.equal(readerMarks(item,p4,"90").list,false);
  }
  assert.equal(readerMarks(usesOf("most")[0]!,p3,"90").list,false);
  assert.equal(readerMarks(usesOf("technologies")[0]!,p3,"90").list,false);
  assert.equal(JSON.stringify(results),before);
  assert.deepEqual(passageCoverage(results,"90"),counts);
}));

test("HK exact-year and US grade checks use each real word form and preserve passage coverage",()=>withFiles(async base=>{
 const text="We build a building. The buildings stressed students. Students left.";
 const results=(await base.resolveOccurrences(text,scan(text).occurrences)).map(resolveTextPrimary);
 const original=JSON.stringify(results),coverage=passageCoverage(results,"95");
 const form=(word:string)=>results.find(item=>item.surface.toLowerCase()===word)!;
 assert.equal(form("building").owners[0]?.matched_form_evidence?.first_seen_hk_textbooks,"P2");
 assert.equal(form("buildings").owners[0]?.matched_form_evidence?.first_seen_hk_textbooks,"P4");
 const hk={...policy.defaults,classYear:"P4",yearMatch:"only"} as const;
 assert.equal(readerMarks(form("building"),hk,"95").list,false);
 assert.equal(readerMarks(form("buildings"),hk,"95").list,true);
 assert.equal(readerMarks(form("stressed"),hk,"95").list,false);
 assert.equal(readerMarks(form("stressed"),{...hk,yearMatch:"later"},"95").list,true);
 const us={...policy.defaults,usGrade:"3"};
 assert.equal(readerMarks(form("build"),us,"95").list,true);
 assert.equal(readerMarks(form("building"),us,"95").list,false);
 assert.equal(readerMarks(form("students"),us,"95").list,true);
 assert.equal(results.filter(item=>item.surface.toLowerCase()==="students"&&readerMarks(item,us,"95").list).length,2);
 assert.equal(JSON.stringify(results),original);assert.deepEqual(passageCoverage(results,"95"),coverage);
}));

test("US grade matching respects source ranges and rejects missing or malformed records",()=>{
 for(const record of ["Grade 3","Grades 2–3","Grades 3–4"])assert.equal(policy.includesUsGrade(record,"3"),true,record);
 for(const record of [null,"", "—","P3","Grade 30","Grades 4–2","Grades 4–5"])assert.equal(policy.includesUsGrade(record,"3"),false,String(record));
 assert.equal(policy.includesUsGrade("Kindergarten–Grade 1","0"),true);
 assert.equal(policy.includesUsGrade("Kindergarten–Grade 1","1"),true);
 assert.equal(policy.includesUsGrade("Kindergarten–Grade 1","2"),false);
});

test("US later ranges match higher grades while only includes the selected grade",()=>{
 const settings={...policy.layerDefaults,yearSource:"us" as const,usGrade:"3",yearMatch:"later" as const};
 for(const label of ["Grades 2–3","Grade 3","Grades 4–5","Grade 12–College"])assert.equal(policy.layerMarks(settings,{rank:1,inList:true,cpb:true,awl:0,msvl:null,usGrade:label}).year,true);
 for(const label of [null,"Grade 2","Kindergarten–Grade 1"])assert.equal(policy.layerMarks(settings,{rank:1,inList:true,cpb:true,awl:0,msvl:null,usGrade:label}).year,false);
 assert.equal(policy.includesUsGrade("Grades 4–5","3","only"),false);
 assert.equal(policy.includesUsGrade("Grade 12–College","12","only"),true);
});
