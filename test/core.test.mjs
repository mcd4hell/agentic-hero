import test from 'node:test';
import assert from 'node:assert/strict';
import { sourceFor, parseConversation, parseChatGPTExport, encryptState, decryptState, chooseSkillFile, skillRef, markdownFor } from '../public/core.mjs';
import { heroRules,selectSkills,skillText } from '../public/hero.mjs';
import {createApp} from '../server.mjs';
const chat={id:'demo',title:'Deneme',source:'Örnek',messages:[{role:'user',content:'Hello'},{role:'assistant',content:'OK'}]};
test('file scan classifies metadata only and skips credentials',()=>{
 assert.equal(sourceFor('rollout-123.jsonl','exports/codex'),'Codex');
 assert.equal(sourceFor('auth.json','antigravity'),null);assert.equal(sourceFor('x.jsonl','exports/.git'),null);
});
test('base parser accepts JSONL without executing input',()=>{
 const r=parseConversation('{"role":"user","content":"hello"}\n{"role":"assistant","content":"<script>alert(1)</script>"}','id','Dışa aktarılan dosya','log.jsonl');
 assert.equal(r.messages.length,2);assert.equal(r.messages[1].content,'<script>alert(1)</script>');
});
test('ChatGPT branch excludes hidden and abandoned nodes',()=>{
 const item=(role,content,parent,metadata)=>({parent,message:{author:{role},content:{parts:[content]},metadata}});
 const [c]=parseChatGPTExport(JSON.stringify([{id:'id',title:'branch',current_node:'q',mapping:{p:item('user','good',null),q:item('assistant','answer','h'),h:item('assistant','hidden','p',{is_visually_hidden_from_conversation:true}),r:item('assistant','other branch','p')}}]));
 assert.deepEqual(c.messages.map(x=>x.content),['good','answer']);
});
test('hero mode stays inert when off and picks skill for actual task',()=>{
 assert.equal(heroRules({id:'hyper',on:false,task:'ui bug'}),'');
 assert.deepEqual(selectSkills('hyper','ui bug'),['hero-scope','hero-verify','hero-plan','hero-debug','hero-design']);
 assert.deepEqual(selectSkills('focused','ui bug'),['hero-scope','hero-verify']);
 assert.match(skillText('hero-verify'),/^---\nname: hero-verify/);
 assert.doesNotMatch(heroRules({id:'review',on:true}),/read-only checks \(scope or review\)/);
});
test('skill URL is allowlisted and ambiguous docs are refused',()=>{
 assert.deepEqual(skillRef('https://skills.sh/vercel-labs/skills/find-skills'),{owner:'vercel-labs',repo:'skills',skill:'find-skills'});
 assert.throws(()=>skillRef('https://skills.sh.attacker.invalid/owner/repo/test'));
 assert.equal(chooseSkillFile({tree:[{type:'blob',path:'skills/find-skills/SKILL.md'}]},'find-skills'),'skills/find-skills/SKILL.md');
 assert.throws(()=>chooseSkillFile({tree:[{type:'blob',path:'a/find-skills/SKILL.md'},{type:'blob',path:'b/find-skills/SKILL.md'}]},'find-skills'));
});
test('encrypted backup restores and rejects the wrong password',async()=>{
 const original={version:1,chats:[chat],skills:[]}, pass='unique-strong-2026';
 const backup=await encryptState(original,pass);assert.doesNotMatch(backup,/Hello/);assert.deepEqual(await decryptState(backup,pass),original);await assert.rejects(decryptState(backup,'wrong-password-123'));
});
test('Obsidian export renders message bodies as inert code blocks',()=>{
 assert.match(markdownFor({...chat,messages:[{role:'assistant',content:'![[private]]\n<script>bad</script>'}]}),/    !\[\[private\]\]\n    <script>/);
});
test('local app serves UI assets and rejects cross-site fetch and other paths',async(t)=>{
 const app=createApp();await new Promise(ok=>app.listen(0,'127.0.0.1',ok));t.after(()=>app.close());
 const base='http://127.0.0.1:'+app.address().port;
 assert.equal((await fetch(base+'/hero.mjs')).status,200);
 assert.match(await (await fetch(base)).text(),/AgenticHero/);
 assert.equal((await fetch(base,{headers:{'Sec-Fetch-Site':'cross-site'}})).status,403);
 assert.equal((await fetch(base+'/.env')).status,404);
});

import {validateState} from '../public/core.mjs';
import {profileFiles,install} from '../public/project.mjs';
test('off has no files, conflicts never open a writable stream',async()=>{
 assert.deepEqual(profileFiles({on:false}),[]);
 const root={getDirectoryHandle:async()=>root,getFileHandle:async()=>({getFile:async()=>({text:async()=>'original'})})};
 await assert.rejects(install(root,profileFiles({on:true,id:'hyper'})),/korunuyor/);
});
const part={type:'text',text:'ok'};
const fixtures=[
 ['Codex',[{type:'session_meta',payload:{id:'a'}},{type:'response_item',timestamp:11,payload:{type:'message',role:'user',content:[{...part,type:'input_text'}]}}]],
 ['Claude Code',[{sessionId:'a',message:{role:'user',content:[part]},timestamp:11}]],
 ['Gemini CLI',{sessionId:'a',messages:[{type:'gemini',content:'ok',timestamp:11}]}],
 ['OpenCode',{info:{id:'a'},messages:[{info:{role:'user',time:{created:11}},parts:[part]}]}]
];
for(const [provider,data] of fixtures)test(provider+' preserves metadata and text',()=>{
 const lines=Array.isArray(data);
 const input=lines?data.map(v=>JSON.stringify(v)).join('\n'):JSON.stringify(data);
 const chat=parseConversation(input,'key','unknown',lines?'x.jsonl':'x.json');
 const [saved]=validateState({version:1,chats:[chat],skills:[]}).chats;
 assert.equal(saved.source,provider);
 assert.equal(saved.originalId,'a');
 assert.deepEqual(saved.messages,[{role:provider==='Gemini CLI'?'assistant':'user',content:'ok',timestamp:11}]);
});
