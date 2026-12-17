import {detectKind, parseDetectedTranscript, parseAntigravityTranscript} from './parser.mjs';
const bytes=new TextEncoder(), decode=new TextDecoder();
export const MAX_FILE=8*1024*1024;
export const MAX_STATE=3_000_000;
const isString=(x)=>typeof x==='string';
export function sourceFor(name,path=''){
  const value=(path+'/'+name).toLowerCase().replaceAll('\\','/');
  if(/(^|\/)(\.git|\.obsidian|node_modules|credentials?|cache|auth|mcp)(\/|$)/.test(value)||/(cookie|password|secret|credential|oauth|auth[._-]|token|settings|config|package(?:-lock)?\.json|\.env)/.test(name.toLowerCase()))return null;
  if(!/\.(jsonl|json|md|txt)$/i.test(name))return null;
  if(/freebuff/.test(value))return "Freebuff";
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
  let list=[],meta={},title;
  if(/\.jsonl$/i.test(name)){
    const rows=text.trim().split(/\r?\n/).filter(x=>x.trim()).map(x=>JSON.parse(x));
    const session=rows.find(x=>x?.type==='session_meta')?.payload;
    const claude=rows.find(x=>x?.sessionId&&x.message?.role);
    if(session||claude){
      source=session?'Codex':'Claude Code';
      meta=metadata(session?.id??claude?.sessionId,session?.timestamp??claude?.timestamp);
      for(const row of rows){
        const m=session?(row?.type==='response_item'&&row.payload?.type==='message'?row.payload:null):row?.message;
        if(m&&!row.isMeta&&!row.isSidechain)
          list.push(message(m.role,m.content,row.timestamp));
      }
    }
  }
  if(/\.json$/i.test(name)){
    const e=JSON.parse(text);
    if(Array.isArray(e?.messages)){
      const gemini=e.messages.some(m=>m?.type==='gemini');
      if(gemini)source='Gemini CLI';
      else if(e.info?.id&&e.messages.some(m=>m?.info?.role))source='OpenCode';
      meta=metadata(e.info?.id??e.sessionId??e.id,e.info?.time?.created??e.startTime??e.timestamp);
      title=e.info?.title??e.title;
      list=e.messages.map(m=>message(m?.role??m?.info?.role??(gemini&&m?.type==='gemini'?'assistant':m?.type),
        m?.content??m?.parts,m?.timestamp??m?.info?.time?.created));
    }
  }
  if(!list.some(m=>m.content)&&!meta.originalId){
    const kind=detectKind(text.slice(0,64000));
    let parsed=kind&&parseDetectedTranscript(kind,text,opts);
    if(!parsed&&source==='Antigravity / Gemini')parsed=parseAntigravityTranscript(text,opts);
    list=parsed?.messages??[];title=parsed?.title;
  }
  if(!list.length&&/\.(md|txt)$/i.test(name)&&text.trim())list=[{role:'note',content:text}];
  const messages=list.filter(x=>['user','assistant','note'].includes(x?.role)&&isString(x?.content)&&x.content.trim()).map(x=>({role:x.role,content:x.content,...stamp(x.timestamp)}));
  if(!messages.length)throw Error('Desteklenen sohbet mesajı bulunamadı. Açık metin dışa aktarımı seç.');
  return {id,...meta,title:(isString(title)&&title||name.replace(/\.[^.]+$/,'')).slice(0,180),source,messages};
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
 return {version:1,chats:x.chats.map(c=>({id:c.id,...metadata(c.originalId,c.timestamp),title:c.title,source:c.source,messages:c.messages.map(m=>({role:m.role,content:m.content,...stamp(m.timestamp)}))})),skills:x.skills.map(s=>({id:s.id,title:s.title,content:s.content,commit:s.commit,url:s.url,...(isString(s.details)?{details:s.details}:{})}))};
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
export const markdownFor=(c)=>'# '+c.title.replace(/[\r\n]/g,' ')+'\n\nKaynak: '+c.source.replace(/[\r\n]/g,' ')+(c.originalId?'\n\n    '+JSON.stringify([c.originalId,c.timestamp]):'')+'\n\n'+c.messages.map(m=>'## '+(m.role==='user'?'Kullanıcı':m.role==='assistant'?'Ajan':'Not')+(m.timestamp!=null?' · '+String(m.timestamp).replace(/[^0-9T:.+Z-]/g,''):'')+'\n\n'+m.content.split(/\r?\n/).map(line=>'    '+line).join('\n')+'\n').join('\n');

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
     if(['user','assistant'].includes(role)&&m?.metadata?.is_visually_hidden_from_conversation!==true&&content.trim())messages.push({role,content,...stamp(m.create_time)});
     next=item?.parent;
   }
   if(messages.length)out.push({...stamp(c.create_time),originalId:typeof c.id==='string'?c.id:typeof c.conversation_id==='string'?c.conversation_id:'',title:typeof c.title==='string'?c.title.slice(0,180):'ChatGPT sohbeti',source:'ChatGPT',messages:messages.reverse()});
 }
 return out;
}

function stamp(timestamp){
 return Number.isFinite(timestamp)||isString(timestamp)&&timestamp.length<=64?{timestamp}:{};
}
function metadata(originalId,time){
 return {...stamp(time),...(isString(originalId)&&originalId?{originalId}:{})};
}
function message(role,parts,time){
 const content=isString(parts)?parts:Array.isArray(parts)?parts.filter(p=>['text','input_text','output_text'].includes(p?.type)&&isString(p.text)&&!p.synthetic&&!p.ignored).map(p=>p.text).join('\n'):'';
 return {role,content,...stamp(time)};
}
