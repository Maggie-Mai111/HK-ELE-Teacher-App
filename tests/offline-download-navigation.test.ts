import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {runInNewContext} from 'node:vm';
test('an offline Excel navigation returns its cached workbook, never the App HTML fallback',async()=>{
 const handlers:Record<string,(e:unknown)=>void>={};const path='https://fixture.test/HK-ELE-Teacher-App/assets/downloads/release/list.xlsx';
 const source=readFileSync('public/sw.js','utf8').replace('__PACKAGE85_CACHE_VERSION__','fixture').replace('__PACKAGE85_COMPACT_DATA_ASSETS__','[]').replace('__PACKAGE85_BUILD_ASSETS__','[]');
 runInNewContext(source,{URL,Response,self:{location:{origin:'https://fixture.test'},addEventListener:(k:string,v:(e:unknown)=>void)=>{handlers[k]=v;}},fetch:async()=>{throw new Error('offline');},caches:{open:async(name:string)=>({match:async(key:string)=>name==='hkele-offline-state-v1'?new Response(JSON.stringify({active:{cacheName:'hkele-offline-package-fixture'}})):new Response(key===path?'verified Excel bytes':'App HTML')}),match:async()=>new Response('App shell')}});
 let result:Promise<Response>|undefined;handlers.fetch!({request:{method:'GET',url:path,mode:'navigate',cache:'default'},respondWith:(p:Promise<Response>)=>{result=p;}});assert.equal(await(await result!).text(),'verified Excel bytes');
});
