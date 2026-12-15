import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {gzipSync,brotliCompressSync,constants} from 'node:zlib';
import {database,lamps} from './lamps.mjs';
import {snapshot} from './backup.mjs';

process.umask(0o077);
const db=database();
const [action,id]=process.argv.slice(2);
if(action){
  if(action==='backup')console.log(snapshot(db));
  else if(action==='pending')console.table(db.prepare('SELECT id,bookId,name,text,created FROM lights WHERE approved=0 ORDER BY id').all());
  else if(['approve','delete','reject'].includes(action)&&/^\d+$/.test(id)){
    const sql=action==='delete'?'DELETE FROM lights WHERE id=?':'UPDATE lights SET approved='+(action==='approve'?1:-1)+' WHERE id=?';
    console.log('更新条数',db.prepare(sql).run(Number(id)).changes);
  }else throw Error('backup | pending | approve ID | reject ID | delete ID');
  db.close();
}else{
  const port=Number(process.env.PORT||4174);
  const origin=new URL(process.env.SITE_URL||'http://localhost:'+port).origin;
  if(!/^https?:\/\//.test(origin))throw Error('SITE_URL must be an HTTP(S) origin');
  const api=lamps(db);
  const mime={html:'text/html; charset=utf-8',css:'text/css',js:'text/javascript',webp:'image/webp',jpg:'image/jpeg',png:'image/png',txt:'text/plain',xml:'application/xml'};
  const cache=new Map();
  const server=createServer(async(req,res)=>{
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('Referrer-Policy','strict-origin-when-cross-origin');
    res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; object-src 'none'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'");
    const path=req.url.split('?')[0];
    if(path.startsWith('/api/'))return api(req,res);
    if(!['GET','HEAD'].includes(req.method))return res.writeHead(405).end();
    const book=/^\/books\/[1-9]\d{0,2}$/.test(path);
    const file=path==='/'?'/index.html':book?path+'.html':path;
    if(!book&&!['/index.html','/robots.txt','/sitemap.xml','/apple-touch-icon.png'].includes(file)&&
      !/^\/(assets|art|thumb|share)\/[\w.-]+\.(css|js|webp|jpg)$/.test(file))return res.writeHead(404).end();
    try{
      const ext=file.split('.').pop();
      const compress=['html','css','js','txt','xml'].includes(ext);
      const accepted=(req.headers['accept-encoding']||'').split(',').map(v=>v.trim());
      const enc=compress&&accepted.includes('br')?'br':compress&&accepted.includes('gzip')?'gzip':'';
      const key=file+':'+enc;
      let bytes=cache.get(key);
      if(!bytes){
        bytes=await readFile(new URL('../dist'+file,import.meta.url));
        if(compress){
          bytes=Buffer.from(bytes.toString().replaceAll('__SITE_ORIGIN__',origin));
          if(enc==='br')bytes=brotliCompressSync(bytes,{params:{[constants.BROTLI_PARAM_QUALITY]:4}});
          if(enc==='gzip')bytes=gzipSync(bytes);
          cache.set(key,bytes);
        }
      }
      if(enc)res.setHeader('Content-Encoding',enc);
      const ttl=file.startsWith('/assets/')?'public,max-age=31536000,immutable':compress?'no-cache':'public,max-age=86400';
      res.writeHead(200,{'Content-Type':mime[ext],'Cache-Control':ttl,Vary:'Accept-Encoding','Content-Length':bytes.length});
      res.end(bytes);
    }catch(err){res.writeHead(err.code==='ENOENT'?404:500).end()}
  });
  function daily(){
    try{snapshot(db,undefined,true)}catch(e){console.error('backup failure',e.message)}
  }
  daily();
  setInterval(daily,3600000).unref();
  server.listen(port,process.env.HOST||'127.0.0.1',()=>console.log('灯火',server.address()));
}
