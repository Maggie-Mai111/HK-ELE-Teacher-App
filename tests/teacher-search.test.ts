import test from "node:test";
import assert from "node:assert/strict";
import { validateAiFilterConditions, validateAiFilterGatewayRequest, validateAiFilterResult, normalizeAiInterpreterResult } from "../src/domain/aiFilterSchema";
import { filterAiWordEvidence } from "../src/services/aiFormFilter";
import { executeAiFilter } from "../src/services/aiFilterExecutor";
import { sortWordForms, previewWordForms } from "../src/services/wordFamilySearch";
import { interpretAiFilter } from "../src/services/aiFilterClient";
import { aiEvidenceForms, type AiFormEvidence } from "../src/services/aiFormEvidence";
import { handleRequest, type WorkerEnv } from "../worker/src/index";
import type { FamilyRecord, FormRecord } from "../src/domain/hkele";
const filters={scope:"full",sort:"overall",limit:25,semanticQuery:"Music",candidateWords:["music","melody","notarecordedword"]} as const;
const family=(key:string,rank:number,core=1)=>({baseword_key:key,display_family:key,overall_frequency_order:rank,current_hk_frequency_rank:rank,candidate_member:core} as FamilyRecord);
const form=(word:string,grade="S4")=>({form:word,normalized_form:word,first_seen_hk_textbooks:grade,lookup_only:false} as unknown as FormRecord);
const security={turnstileToken:"test-only",anonymousSessionId:"123e4567-e89b-42d3-a456-426614174000"};
const ready={status:"ready",summary:"Music suggestions",requestedScope:null,filters,clarifyingQuestion:null,warnings:[]};

test("semantic schema requires paired bounded words and keeps legacy requests valid",()=>{
 assert.equal(validateAiFilterConditions(filters).candidateWords?.length,3);
 for(const patch of [{candidateWords:undefined},{semanticQuery:undefined},{candidateWords:["DROP TABLE words;"]},{candidateWords:["musical instrument"]},{candidateWords:["music","Music"]}])assert.throws(()=>validateAiFilterConditions({...filters,...patch}));
 const legacy=validateAiFilterGatewayRequest({query:"root act",locale:"en-HK",surface:"browse",...security});assert.equal(legacy.semanticSearch,undefined);
 assert.equal(validateAiFilterGatewayRequest({...legacy,semanticSearch:true}).semanticSearch,true);
});
test("topic execution checks exact records and intersects evidence on the same spelling",()=>{
 const context={families:[family("music",5),family("melody",10,0),family("elsewhere",20)],cpbFamilyKeys:new Set<string>()};
 const forms=(key:string)=>key==="music"?[form("music","P1"),form("musical")]:key==="melody"?[form("melody")]:[form("other")];
 const hits=filterAiWordEvidence(context,filters,forms);assert.deepEqual(hits.families.map(f=>f.ai_match_form),["music","melody"]);
 assert.equal(filterAiWordEvidence(context,{...filters,earliestObservedFrom:"S4"},forms).families[0]?.ai_match_form,"melody");
 assert.deepEqual(filterAiWordEvidence(context,{...filters,scope:"candidate"},forms).families.map(f=>f.ai_match_form),["music"]);
 assert.throws(()=>executeAiFilter(context,filters),/word-form evidence/);
});
test("provider duplicate candidates are normalized without dropping explicit conditions",()=>{
 const raw={...ready,filters:{...filters,prefix:"re",candidateWords:["refrain","record","Refrain"]}};
 const result=validateAiFilterResult(normalizeAiInterpreterResult(raw));assert.deepEqual(result.filters?.candidateWords,["refrain","record"]);assert.equal(result.filters?.prefix,"re");assert.equal(raw.filters.candidateWords.length,3);
});
test("a searched non-familiar form stays visible and every other form can be expanded",()=>{
 const rows=sortWordForms([form("stress"),form("stressed"),form("stressingly")],"stressingly",{});
 const preferred=previewWordForms(rows,"stress");assert.equal(preferred[0]?.form.form,"stressingly");assert.ok(preferred.some(r=>r.form.form==="stress"));
 assert.equal(previewWordForms(rows,"stress",true).length,3);assert.equal(rows.length,3);
});
test("candidate preselection preserves the same exact forms and source annotations",()=>{
 const document={fields:["first_seen_hk_textbooks","form","lookup_only"],strings:[],families:{music:[["P1","music",0],["S4","musical",0],["S5","MUSIC",0]]}} as unknown as AiFormEvidence;
 const all=aiEvidenceForms(document,"music");
 const candidates=new Set(["music"]);
 assert.deepEqual(aiEvidenceForms(document,"music",candidates),all.filter(item=>candidates.has(item.normalized_form)));
});
test("modern clients can still use an older deployed filter-only Worker",async()=>{
 const bodies:Record<string,unknown>[]=[];
 const result=await interpretAiFilter({query:"root act",locale:"en-HK",surface:"browse",semanticSearch:true},security,{endpoint:"https://worker.example/api/ai/interpret-filter",fetchImpl:async(_url,init)=>{
  const body=JSON.parse(String(init?.body));bodies.push(body);
  return body.semanticSearch?new Response(JSON.stringify({error:{code:"INVALID_REQUEST"}}),{status:400}):new Response(JSON.stringify({...ready,filters:{scope:"full",root:"act",limit:25,sort:"overall"}}));
 }});
 assert.equal(result.filters?.root,"act");assert.equal(bodies.length,2);assert.equal(bodies[1]?.semanticSearch,undefined);assert.equal(bodies[1]?.turnstileToken,security.turnstileToken);
});
test("Worker selects semantic interpretation only for capable clients",async()=>{
 const env={ENVIRONMENT:"local",ALLOWED_ORIGIN:"http://127.0.0.1:19078",TURNSTILE_SECRET_KEY:"test",TURNSTILE_EXPECTED_HOSTNAME:"127.0.0.1",TURNSTILE_EXPECTED_ACTION:"ai_filter",TURNSTILE_SITEVERIFY_URL:"http://127.0.0.1:18782/siteverify",DEEPSEEK_API_KEY:"test",DEEPSEEK_MODEL:"deepseek-flash",DEEPSEEK_API_URL:"http://127.0.0.1:18782/chat/completions",AI_SESSION_RATE_LIMITER:{limit:async()=>({success:true})},AI_GLOBAL_RATE_LIMITER:{limit:async()=>({success:true})}} as WorkerEnv;
 for(const semanticSearch of [undefined,true]){
  const request=new Request("http://127.0.0.1/api/ai/interpret-filter",{method:"POST",headers:{origin:env.ALLOWED_ORIGIN,"content-type":"application/json"},body:JSON.stringify({query:"music words",locale:"en-HK",surface:"browse",...security,...(semanticSearch?{semanticSearch}: {})})});
  const response=await handleRequest(request,env,async(input,init)=>{
   if(String(input).includes("siteverify"))return new Response(JSON.stringify({success:true,hostname:"127.0.0.1",action:"ai_filter"}));
   const payload=JSON.parse(String(init?.body));assert.equal(payload.messages[0].content.includes("Topic and meaning searches:"),Boolean(semanticSearch));
   return new Response(JSON.stringify({choices:[{message:{content:JSON.stringify(ready)}}]}));
  });
  assert.equal(response.status,semanticSearch?200:502);
 }
});
