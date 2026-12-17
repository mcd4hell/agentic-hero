import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
export function createApp(){
  const assets = new Map([["/checks.mjs",["checks.mjs","text/javascript"]],["/project.mjs",["project.mjs","text/javascript"]],['/', ['index.html','text/html']],['/app.mjs',['app.mjs','text/javascript']],['/hero.mjs',['hero.mjs','text/javascript']],['/core.mjs',['core.mjs','text/javascript']],['/parser.mjs',['parser.mjs','text/javascript']],['/style.css',['style.css','text/css']]]);
  return createServer(async (req,res)=>{
    const permitted = ['127.0.0.1:'+res.socket.localPort, 'localhost:'+res.socket.localPort];
    res.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self' https://api.github.com https://raw.githubusercontent.com; frame-ancestors 'none'; base-uri 'none'; form-action 'none'");
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('Referrer-Policy','no-referrer');
    res.setHeader('Cache-Control','no-store');
    if(!permitted.includes(req.headers.host)||req.headers['sec-fetch-site']==='cross-site'){res.writeHead(403);return res.end();}
    const asset=assets.get(req.url);
    if(req.method!=='GET'||!asset){res.writeHead(404);return res.end();}
    try{
      const data=await readFile(new URL('./public/'+asset[0],import.meta.url));
      res.writeHead(200,{'Content-Type':asset[1]+'; charset=utf-8'});res.end(data);
    }catch{res.writeHead(500);res.end();}
  });
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const port=Number(process.env.AGENT_VAULT_PORT??4317);
 if(!Number.isInteger(port)||port<1024||port>65535)throw new Error('Geçersiz port.');
 createApp().listen(port,'127.0.0.1',()=>console.log('Agent Vault • http://127.0.0.1:'+port));
}
