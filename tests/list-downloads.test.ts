import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {createHash} from 'node:crypto';
import release from '../src/config/listDownloads.json';import {downloadListWorkbook} from '../src/services/listWorkbook.web';import {setWordView,getWordView} from '../src/services/wordView';
test('all six selected-list files have the published size and fingerprint in source and offline inventory',()=>{
 const manifest=JSON.parse(readFileSync('dist/offline-package.json','utf8'))as{files:{path:string;sha256:string;byteSize:number}[]};
 for(const item of Object.values(release.exports)){const bytes=readFileSync('public/'+item.assetPath);assert.equal(bytes.length,item.byteSize);assert.equal(createHash('sha256').update(bytes).digest('hex'),item.sha256);assert.deepEqual(manifest.files.find(f=>f.path===item.assetPath),{path:item.assetPath,byteSize:item.byteSize,sha256:item.sha256});}
});
test('both 98% download actions save the selected file and cancel an obsolete selection',async()=>{
 const oldFetch=globalThis.fetch,oldDocument=globalThis.document,oldCreate=URL.createObjectURL,oldRevoke=URL.revokeObjectURL;const saved:string[]=[];
 globalThis.fetch=async input=>new Response(new Uint8Array(readFileSync('public/'+String(input).replace('/HK-ELE-Teacher-App/',''))));
 globalThis.document={createElement:()=>({href:'',download:'',click(){saved.push(this.download);}})}as unknown as Document;URL.createObjectURL=()=> 'blob:download-fixture';URL.revokeObjectURL=()=>{};
 try{for(const view of ['all','familiar']as const){setWordView(view);await downloadListWorkbook(release.dataVersion,view,'98',()=>getWordView()===view);}assert.deepEqual(saved,['HK_ELE_All_98_Percent_List.xlsx','HK_ELE_Familiar_98_Percent_List.xlsx']);await downloadListWorkbook(release.dataVersion,'familiar','98',()=>false);assert.equal(saved.length,2);await assert.rejects(downloadListWorkbook('wrong-version','all','98'));}
 finally{globalThis.fetch=oldFetch;globalThis.document=oldDocument;URL.createObjectURL=oldCreate;URL.revokeObjectURL=oldRevoke;setWordView('all');}
});
