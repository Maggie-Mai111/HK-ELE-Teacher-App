import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {loadTextbookExamples} from '../src/services/textbookExamples.js';
import {guard, retired, retiredResult} from '../src/services/ai_request_guard.js';
import {validateAiFilterResult} from '../src/domain/aiFilterSchema.js';

test('Textbook source lookup uses the exact word and family, and retries a failed shard',async()=>{
 const original=globalThis.fetch;let fail=true;
 globalThis.fetch=async path=>{if(fail){fail=false;throw Error('offline');}return Response.json(JSON.parse(readFileSync('public'+String(path).replace('/HK-ELE-Teacher-App',''),'utf8')));};
 try {
  await assert.rejects(loadTextbookExamples('principle','principle'));
  const record=await loadTextbookExamples('principle','principle');assert.ok(record?.records.some(x=>x.title==='Open English · S5 · Unit 5'&&x.location==='Page 11'));
  assert.equal(await loadTextbookExamples('other-family','principle'),null);
  assert.equal(await loadTextbookExamples('principle','unrecordedword'),null);
 }finally{globalThis.fetch=original;}
});
test('Textbook-year requests cannot apply partial AI filters while US grade requests remain available',()=>{
 for(const query of ['words first observed by S5','words with root act first seen in P2','中五首次出现的词']){assert.equal(retired(query),true);assert.equal(validateAiFilterResult(retiredResult(query)).status,'unsupported');}
 const ready=validateAiFilterResult({status:'ready',summary:'US grade',filters:{scope:'full',usGradeFrom:3,usGradeTo:3,limit:25,sort:'overall'},clarifyingQuestion:null,warnings:[]});
 assert.equal(guard('US Grade 3',ready),ready);
});
