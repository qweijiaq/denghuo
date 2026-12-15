import {DatabaseSync} from 'node:sqlite';
import {mkdirSync} from 'node:fs';
import {homedir} from 'node:os';
import {join} from 'node:path';
import {createHash,randomBytes,timingSafeEqual} from 'node:crypto';
import {isIP} from 'node:net';
import {lookup} from 'node:dns/promises';

export const dataDir=()=>process.env.LAMP_DIR||join(homedir(),'.denghuo');
const hash=s=>createHash('sha256').update(s).digest();
export function database(dir=dataDir()){
  mkdirSync(dir,{recursive:true,mode:0o700});
  const db=new DatabaseSync(join(dir,'lights.sqlite'));
  db.exec(`PRAGMA busy_timeout=3000;
    CREATE TABLE IF NOT EXISTS lights(
      id INTEGER PRIMARY KEY AUTOINCREMENT, bookId INTEGER NOT NULL,
      name TEXT NOT NULL, text TEXT NOT NULL, approved INTEGER DEFAULT 0,
      created TEXT DEFAULT CURRENT_TIMESTAMP
    );
    CREATE INDEX IF NOT EXISTS lights_status ON lights(approved,id);
    CREATE INDEX IF NOT EXISTS lights_book ON lights(bookId,approved,id);`);
  if(!db.prepare('PRAGMA table_info(lights)').all().some(c=>c.name==='receipt'))
    db.exec('ALTER TABLE lights ADD COLUMN receipt TEXT');
  db.exec('CREATE UNIQUE INDEX IF NOT EXISTS lights_receipt ON lights(receipt)');
  return db;
}

let proxyAddresses=new Set(),refreshAt=0;
async function client(req){
  const remote=req.socket.remoteAddress;
  const real=req.headers['x-real-ip'];
  if(typeof real!=='string'||!isIP(real))return remote;
  if(process.env.TRUST_LOCAL_PROXY==='1'&&['127.0.0.1','::1','::ffff:127.0.0.1'].includes(remote))return real;
  const proxy=process.env.TRUSTED_PROXY_HOST;
  if(proxy){
    if(Date.now()>=refreshAt){
      refreshAt=Date.now()+10000;
      proxyAddresses.clear();
      try{proxyAddresses=new Set((await lookup(proxy,{all:true})).map(r=>r.address))}
      catch{console.error('Caddy host lookup failed')}
    }
    if(proxyAddresses.has(remote))return real;
  }
  return remote;
}
function limiter(){
  const limits=new Map();
  let next=0;
  return (key,max)=>{
    const now=Date.now();
    if(now>=next){
      for(const [ip,v] of limits)if(v.until<=now)limits.delete(ip);
      next=now+15000;
    }
    if(!limits.has(key)&&limits.size>=20000)return false;
    const v=limits.get(key);
    const quota=v&&v.until>now?v:{until:now+60000,n:0};
    limits.set(key,quota);
    return ++quota.n<=max;
  };
}
async function json(req){
  let size=0;
  const bytes=[];
  for await(const b of req){
    size+=b.length;
    if(size>2048)return null;
    bytes.push(b);
  }
  try{return JSON.parse(Buffer.concat(bytes).toString())||{}}catch{return {}}
}
function moderate(db,body,send){
  const {action,ids,book,status,before=Number.MAX_SAFE_INTEGER}=body;
  if(action==='list'){
    if(![-1,0,1].includes(status)||!Number.isInteger(book)||book<0||book>106||!Number.isSafeInteger(before))return send(400);
    return send(200,db.prepare('SELECT id,name,text,created,bookId FROM lights WHERE approved=? AND id<? AND (?=0 OR bookId=?) ORDER BY id DESC LIMIT 31').all(status,before,book,book));
  }
  if(!['approve','reject','delete'].includes(action)||!Array.isArray(ids)||!ids.length||ids.length>30||!ids.every(id=>Number.isSafeInteger(id)&&id>0))return send(400);
  const sql=action==='delete'?'DELETE FROM lights':'UPDATE lights SET approved='+(action==='approve'?1:-1);
  const {changes}=db.prepare(sql+' WHERE id IN ('+ids.map(()=>'?').join(',')+')').run(...ids);
  send(200,{changes});
}
export function lamps(db){
  const allow=limiter();
  // Ephemeral single-use ciphertext, never included in the SQLite backup.
  const transfers=new Map();
  function exchange({id,box},send){
    if(typeof id!=='string'||!/^[a-f0-9]{64}$/.test(id))return send(400);
    if(box===undefined){
      const item=transfers.get(id);
      if(!item)return send(404);
      clearTimeout(item.timer);
      transfers.delete(id);
      return send(200,{box:item.box});
    }
    if(typeof box!=='string'||!/^[a-f0-9]{56,1600}$/.test(box))return send(400);
    if(transfers.size>=1000||transfers.has(id))return send(429);
    const timer=setTimeout(()=>transfers.delete(id),600000);
    timer.unref();
    transfers.set(id,{box,timer});
    return send(201);
  }
  return async function(req,res){
    res.setHeader('Content-Type','application/json; charset=utf-8');
    res.setHeader('Cache-Control','no-store');
    const send=(code,data={})=>{res.statusCode=code;res.end(JSON.stringify(data))};
    try{
      const url=new URL(req.url,'http://localhost');
      const path=url.pathname;
      if(!['/api/transfer','/api/lamps','/api/admin','/api/withdraw','/api/health','/api/stats'].includes(path))return send(404);
      const ip=await client(req);
      if(req.method==='GET'){
        if(path==='/api/health'){db.prepare('SELECT 1 FROM lights LIMIT 1').get();return send(200,{ok:true})}
        if(!allow('get'+ip,300))return send(429);
        if(path==='/api/stats')return send(200,db.prepare('SELECT count(*) AS lights,count(distinct bookId) AS books FROM lights WHERE approved=1').get());
        if(path!=='/api/lamps')return send(405);
        const before=Number(url.searchParams.get('before')||Number.MAX_SAFE_INTEGER);
        if(!Number.isSafeInteger(before))return send(400);
        if(url.searchParams.has('book')){
          const book=Number(url.searchParams.get('book'));
          if(!Number.isInteger(book)||book<1||book>106)return send(400);
          return send(200,db.prepare('SELECT id,name,text FROM lights WHERE approved=1 AND bookId=? AND id<? ORDER BY id DESC LIMIT 4').all(book,before));
        }
        return send(200,db.prepare('SELECT id, bookId, name, text FROM lights WHERE approved=1 AND id<? ORDER BY id DESC LIMIT 13').all(before));
      }
      if(req.method!=='POST')return send(405);
      if(req.headers['sec-fetch-site']==='cross-site')return send(403);
      if(req.headers['content-type']?.split(';')[0]!=='application/json')return send(415);
      if(path==='/api/transfer'){
        if(!allow('transfer'+ip,12))return send(429);
        return exchange(await json(req)||{},send);
      }
      if(path==='/api/admin'){
        const secret=process.env.ADMIN_TOKEN;
        if(!secret||secret.length<32)return send(404);
        if(!timingSafeEqual(hash(req.headers.authorization||''),hash('Bearer '+secret)))
          return send(allow('login'+ip,6)?401:429);
        return moderate(db,await json(req)||{},send);
      }
      if(path==='/api/withdraw'){
        if(!allow('withdraw'+ip,30))return send(429);
        const {receipt}=await json(req)||{};
        if(typeof receipt!=='string'||!/^[a-f0-9]{64}$/.test(receipt))return send(400);
        db.prepare('DELETE FROM lights WHERE receipt=?').run(hash(receipt).toString('hex'));
        return send(200,{ok:true});
      }
      if(path!=='/api/lamps')return send(405);
      if(!allow('post'+ip,6))return send(429);
      const body=await json(req);
      if(!body)return send(413);
      const {bookId,text,name,consent}=body;
      if(consent!==true||!Number.isInteger(bookId)||bookId<1||bookId>106||
        typeof text!=='string'||!text.trim()||text.length>60||typeof name!=='string'||name.length>16)return send(400);
      if(/https?:\/\/|www\.|[\u0000-\u0008\u000b\u000c\u000e-\u001f\u202a-\u202e]/i.test(text+name))return send(422);
      const author=name.trim()||'一位读者';
      if(db.prepare("SELECT id FROM lights WHERE bookId=? AND name=? AND text=? AND created>=datetime('now','-10 minutes')").get(bookId,author,text.trim()))return send(409);
      const receipt=randomBytes(32).toString('hex');
      db.prepare('INSERT INTO lights(bookId,name,text,receipt) VALUES (?,?,?,?)').run(bookId,author,text.trim(),hash(receipt).toString('hex'));
      send(202,{pending:true,receipt});
    }catch(err){console.error('lamp request failed',err.code||'internal');send(500)}
  }
}
