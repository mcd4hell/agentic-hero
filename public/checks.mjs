import {encryptState,decryptState} from './core.mjs';
self.onmessage=async({data:{files,test}})=>{
 const results=[];
 if(files.length){
  const valid=files.every(([path,text])=>text.startsWith('---\nname: '+path.split('/')[2]+'\ndescription: ')&&/^description: .+$/m.test(text));
  results.push('İnceleme · '+files.length+' skill · '+(valid?'geçti':'başarısız'));
 }
 if(test){
  const state={version:1,chats:[{id:'1',title:'Fixture',source:'Test',messages:[{role:'user',content:'test'}]}],skills:[]};
  const pass=crypto.randomUUID();
  try{
   const restored=await decryptState(await encryptState(state,pass),pass);
   results.push('Yedek testi · '+(JSON.stringify(restored)===JSON.stringify(state)?'geçti':'başarısız'));
  }catch{results.push('Yedek testi · başarısız');}
 }
 postMessage(results.join('\n'));
};
