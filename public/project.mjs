import {digest} from './core.mjs';
import {heroRules,selectSkills,skillText} from './hero.mjs';
export async function write(dir,name,text){const handle=await dir.getFileHandle(name,{create:true});const stream=await handle.createWritable();try{await stream.write(text);await stream.close();}catch(e){await stream.abort().catch(()=>{});throw e;}}
export async function writeNew(dir,name,text){
 try{await dir.getFileHandle(name);throw Error('Dosya zaten var; üzerine yazılmadı.');}
 catch(e){if(e.name!=='NotFoundError')throw e;}
 return write(dir,name,text);
}

export function profileFiles(options){
 if(!options.on)return [];
 return [...selectSkills(options.id,options.task).map(id=>['.opencode/skills/'+id+'/SKILL.md',skillText(id)]),
  ['AGENTS.md',heroRules(options)]];
}
export async function parent(root,path,create=false){
 for(const part of path.split('/').slice(0,-1))root=await root.getDirectoryHandle(part,{create});
 return root;
}
export async function existing(root,path){
 try{
  const dir=await parent(root,path);
  const file=await (await dir.getFileHandle(path.split('/').at(-1))).getFile();
  if(file.size>256000)throw Error('Mevcut dosya korunuyor: '+path);
  return file.text();
 }catch(e){if(e.name==='NotFoundError')return null;throw e;}
}
export async function undo(root,receipt){
 const entries=Object.entries(receipt).reverse();
 for(const [path,hash] of entries){
  if(!/^(AGENTS\.md|\.opencode\/skills\/hero-[a-z]+\/SKILL\.md)$/.test(path))throw Error('Geçersiz kayıt.');
  const old=await existing(root,path);
  if(old!==null&&await digest(old)!==hash)throw Error('Değişmiş dosya korunuyor: '+path);
 }
 for(const [path,hash] of entries){
  const old=await existing(root,path);
  if(old!==null&&await digest(old)===hash)await (await parent(root,path)).removeEntry(path.split('/').at(-1));
 }
}
export async function install(root,files,record){
 for(const [path] of files)if(await existing(root,path)!==null)throw Error('Kurulum durdu. Mevcut dosya korunuyor: '+path);
 const receipt={};
 try{
  for(const [path,text] of files){
   const hash=await digest(text);
   await writeNew(await parent(root,path,true),path.split('/').at(-1),text);
   receipt[path]=hash;
   record(receipt);
  }
 }catch(e){await undo(root,receipt);record({});throw e;}
}
