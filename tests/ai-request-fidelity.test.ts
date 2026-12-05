import test from 'node:test';
import assert from 'node:assert/strict';
import {guard} from '../src/services/ai_request_guard.js';
import {teacherAiScope} from '../src/services/teacherAiPresentation.js';
import {SYSTEM_PROMPT,LEGACY_SYSTEM_PROMPT} from '../worker/src/prompt.js';
import type {AiFilterResult} from '../src/domain/aiFilterSchema.js';
const ready:AiFilterResult={status:'ready',summary:'Root act',requestedScope:null,filters:{scope:'full',root:'act',limit:25,sort:'overall'},warnings:[],clarifyingQuestion:null};
test('Both AI protocols include all lists and prohibit partial searches',()=>{
 for(const prompt of [SYSTEM_PROMPT,LEGACY_SYSTEM_PROMPT]){
  assert.match(prompt,/core98 = 98% list/);assert.match(prompt,/Never return ready for a partial search/);
 }
});
test('APP respects explicit full scope despite a negated 98% mention',()=>{
 assert.equal(teacherAiScope('full database, not only 98%','core98',{requestedScope:'full'}),'full');
 assert.equal(teacherAiScope('９８％ list','full'),'core98');
});
test('APP blocks unsupported conditions omitted by a ready AI response',()=>{
 const result=guard('B2 words with root act',ready);assert.equal(result.filters,null);assert.equal(result.status,'unsupported');
 const wrong={...ready,filters:{...ready.filters!,earliestObservedFrom:'P4' as const,earliestObservedTo:'P4' as const}};
 assert.equal(guard('music words first seen by P4',wrong).filters,null);
 assert.equal(guard('root act',ready),ready);
});
