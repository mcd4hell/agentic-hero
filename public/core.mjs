import {detectKind, parseDetectedTranscript, parseAntigravityTranscript} from './parser.mjs';
const bytes=new TextEncoder(), decode=new TextDecoder();
export const MAX_FILE=8*1024*1024;
export const MAX_STATE=3_000_000;
const isString=(x)=>typeof x==='string';
export function sourceFor(name,path=''){
  const value=(path+'/'+name).toLowerCase().replaceAll('\\','/');
  if(/(^|\/)(\.git|\.obsidian|node_modules|credentials?|cache|auth|mcp)(\/|$)/.test(value)||/(secret|credential|oauth|auth[._-]|token|settings|config|package(?:-lock)?\.json|\.env)/.test(name.toLowerCase()))return null;
  if(!/\.(jsonl|json|md|txt)$/i.test(name))return null;
  if(/chatgpt|conversations\.json$/.test(value))return 'ChatGPT';
  if(/antigravity|\.gemini|gemini-cli/.test(value))return 'Antigravity / Gemini';
  if(/codex|rollout-/.test(value))return 'Codex';
  if(/claude/.test(value))return 'Claude Code';
  if(/opencode/.test(value))return 'OpenCode';
  return 'Dışa aktarılan dosya';
}
export function parseConversation(text,id,source,name){
  if(!isString(text)||text.length>MAX_FILE)throw Error('Dosya boyutu sınırı aşıldı.');
  const opts={id,source,filePath:name,fileName:name};
  let maybe=null;
  const sample=text.slice(0,64_000);
  const kind=detectKind(sample);
  if(kind) maybe=parseDetectedTranscript(kind,text,opts);
  if(!maybe&&source==='Antigravity / Gemini')maybe=parseAntigravityTranscript(text,opts);
  let list=maybe?.messages??[];
  if(!list.length&&/\.json$/i.test(name)){
    try{
      const e=JSON.parse(text);
      if(Array.isArray(e?.messages))list=e.messages.flatMap((m)=>{
        const role=m?.role??m?.info?.role;
        const content=typeof m?.content==='string'?m.content:(Array.isArray(m?.parts)?m.parts.filter(p=>p?.type==='text'&&isString(p.text)).map(p=>p.text).join('\n'):'');
        return isString(role)&&content?[{role,content}]:[];
      });
    }catch{}
  }
  if(!list.length&&/\.(md|txt)$/i.test(name)&&text.trim())list=[{role:'note',content:text}];
  const messages=list.filter(x=>['user','assistant','note'].includes(x?.role)&&isString(x?.content)&&x.content.trim()).map(x=>({role:x.role,content:x.content}));
  if(!messages.length)throw Error('Desteklenen sohbet mesajı bulunamadı. Açık metin dışa aktarımı seç.');
  return {id,title:(maybe?.title||name.replace(/\.[^.]+$/,'')).slice(0,180),source,messages};
}
export async function digest(text){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes.encode(text))),b=>b.toString(16).padStart(2,'0')).join('');}
const b64=(a)=>{let s='';for(let i=0;i<a.length;i+=8192)s+=String.fromCharCode(...a.subarray(i,i+8192));return btoa(s);};
const un64=(s)=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
async function keyFor(pass,salt){
 const material=await crypto.subtle.importKey('raw',bytes.encode(pass),'PBKDF2',false,['deriveKey']);
 return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:600_000,hash:'SHA-256'},material,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
}
export async function encryptState(state,pass){
 if(!isString(pass)||pass.length<12)throw Error('En az 12 karakterli parola kullan.');
 const salt=crypto.getRandomValues(new Uint8Array(16)), iv=crypto.getRandomValues(new Uint8Array(12));
 const ciphertext=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:bytes.encode('agent-vault/v1')},await keyFor(pass,salt),bytes.encode(JSON.stringify(validateState(state))));
 return JSON.stringify({format:'agent-vault/v1',salt:b64(salt),iv:b64(iv),ciphertext:b64(new Uint8Array(ciphertext))});
}
export async function decryptState(blob,pass){
 if(!isString(blob)||blob.length>MAX_STATE*3||!isString(pass)||pass.length>512)throw Error('Yedek boyutu veya parola geçersiz.');
 const e=JSON.parse(blob);
 if(e?.format!=='agent-vault/v1'||!isString(e.ciphertext)||!isString(e.salt)||!isString(e.iv))throw Error('Bu dosya Agent Vault yedeği değil.');
 const salt=un64(e.salt),iv=un64(e.iv);
 if(salt.length!==16||iv.length!==12)throw Error('Yedek biçimi geçersiz.');
 let data;
 try{data=await crypto.subtle.decrypt({name:'AES-GCM',iv,additionalData:bytes.encode('agent-vault/v1')},await keyFor(pass,salt),un64(e.ciphertext));}catch{throw Error('Parola yanlış veya yedek bozulmuş.');}
 return validateState(JSON.parse(decode.decode(data)));
}
export function validateState(x){
 const ok=x?.version===1&&Array.isArray(x.chats)&&x.chats.length<=1000&&Array.isArray(x.skills)&&x.skills.length<=200&&
 x.chats.every(c=>c&&isString(c.id)&&isString(c.title)&&isString(c.source)&&Array.isArray(c.messages)&&c.messages.every(m=>m&&['user','assistant','note'].includes(m.role)&&isString(m.content)))&&
 x.skills.every(s=>s&&isString(s.id)&&isString(s.title)&&isString(s.content)&&isString(s.commit)&&isString(s.url)&&/^[a-f0-9]{40}$/.test(s.commit)&&s.url.startsWith('https://github.com/'));
 if(!ok||JSON.stringify(x).length>MAX_STATE)throw Error('Arşiv geçersiz veya 3 MB metin sınırını aşıyor.');
 return {version:1,chats:x.chats.map(c=>({id:c.id,title:c.title,source:c.source,messages:c.messages.map(m=>({role:m.role,content:m.content}))})),skills:x.skills.map(s=>({id:s.id,title:s.title,content:s.content,commit:s.commit,url:s.url}))};
}
export function skillRef(url){
 const u=new URL(url);const parts=u.pathname.split('/').filter(Boolean).map(decodeURIComponent);
 if(u.protocol!=='https:'||u.username||u.password||u.port||u.search||u.hash||!['skills.sh','www.skills.sh'].includes(u.hostname)||parts.length!==3||!parts.every(s=>/^[A-Za-z0-9][A-Za-z0-9_-]{0,99}$/.test(s)))throw Error('skills.sh/owner/depo/skill biçiminde bir bağlantı gir.');
 return {owner:parts[0],repo:parts[1],skill:parts[2]};
}
export function chooseSkillFile(tree,skill){
 if(tree?.truncated||!Array.isArray(tree?.tree))throw Error('GitHub, tüm depo listesini döndürmedi.');
 const safe=tree.tree.filter(x=>x.type==='blob'&&typeof x.path==='string'&&x.path.split('/').every(s=>/^[A-Za-z0-9_.-]+$/.test(s)&&s!=='.'&&s!=='..')&&x.path.endsWith('/'+skill+'/SKILL.md')||x.type==='blob'&&x.path===skill+'/SKILL.md');
 const root=tree.tree.find(x=>x.path==='SKILL.md'&&x.type==='blob');
 const found=safe.length===1?safe[0]:safe.length===0&&root?root:null;
 if(!found||found.size>128_000)throw Error('Benzersiz veya uygun boyutlu SKILL.md bulunamadı.');
 return found.path;
}
export const markdownFor=(c)=>'# '+c.title.replace(/[\r\n]/g,' ')+'\n\nKaynak: '+c.source.replace(/[\r\n]/g,' ')+'\n\n'+c.messages.map(m=>'## '+(m.role==='user'?'Kullanıcı':m.role==='assistant'?'Ajan':'Not')+'\n\n'+m.content.split(/\r?\n/).map(line=>'    '+line).join('\n')+'\n').join('\n');

export function parseChatGPTExport(text) {
 if(!isString(text)||text.length>MAX_FILE)throw Error('Dosya boyutu sınırı aşıldı.');
 let data;try{data=JSON.parse(text)}catch{return null;}
 const rows=Array.isArray(data)?data:[data];
 if(!rows.some(c=>c?.mapping&&typeof c.mapping==='object'&&typeof c.current_node==='string'))return null;
 const out=[];
 for(const c of rows.slice(0,1000)){
   if(!c?.mapping||typeof c.mapping!=='object'||typeof c.current_node!=='string')continue;
   const map=c.mapping,seen=new Set(), messages=[];
   let next=c.current_node;
   while(typeof next==='string'&&Object.hasOwn(map,next)&&!seen.has(next)&&seen.size<10000){
     seen.add(next);
     const item=map[next],m=item?.message,role=m?.author?.role;
     const content=Array.isArray(m?.content?.parts)?m.content.parts.filter(isString).join('\n'):'';
     if(['user','assistant'].includes(role)&&m?.metadata?.is_visually_hidden_from_conversation!==true&&content.trim())messages.push({role,content});
     next=item?.parent;
   }
   if(messages.length)out.push({originalId:typeof c.id==='string'?c.id:typeof c.conversation_id==='string'?c.conversation_id:'',title:typeof c.title==='string'?c.title.slice(0,180):'ChatGPT sohbeti',source:'ChatGPT',messages:messages.reverse()});
 }
 return out;
}
