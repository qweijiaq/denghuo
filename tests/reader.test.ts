import {expect,it,vi} from 'vitest';
import {mkdtempSync,copyFileSync,rmSync,mkdirSync,writeFileSync,readdirSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {createServer} from 'node:http';
import {once} from 'node:events';
import {database,lamps} from '../server/lamps.mjs';
import {snapshot} from '../server/backup.mjs';
import {seal,unseal,mergeShelf} from '../src/lib/transfer';
import {keys,parseArchive,restore} from '../src/lib/archive';
import {dedication} from '../src/lib/anniversary';

it('取书码端到端加密，书单合并优先保留已读',async()=>{
  const a={read:[41,56],want:[1]};
  const {id,code,box}=await seal(a);
  const data=await unseal(code,async hash=>{expect(hash).toBe(id);return box});
  expect(data).toEqual(a);
  expect(mergeShelf(data,{read:[1],want:[41,68]})).toEqual({read:[41,56,1],want:[68]});
  await expect(unseal(code,async()=>box+'00')).rejects.toThrow();
});
it('纪念寄语只在本地指定日期出现',()=>{
  expect(dedication(new Date(2030,6,23))).toContain('七月');
  expect(dedication(new Date(2030,1,4))).toContain('生日');
  expect(dedication(new Date(2030,1,5))).toBe('');
});
it('档案过滤外部键、无效书号，写入失败回滚',()=>{
  const parse=(records:object)=>parseArchive(JSON.stringify({format:'denghuo-1',records}));
  expect(()=>parse({other:'x'})).toThrow();
  expect(()=>parse({[keys[0]]:'{"want":[111],"read":[]}'})).toThrow();
  const map=new Map([[keys[6],'旧笔记'],['outside','ok']]);
  const store={getItem:(k:string)=>map.get(k)??null,removeItem:(k:string)=>map.delete(k),
    setItem:(k:string,v:string)=>{if(v==='fail')throw Error();map.set(k,v)}} as unknown as Storage;
  expect(()=>restore(store,parse({[keys[6]]:'fail'}))).toThrow();
  expect(map.get(keys[6])).toBe('旧笔记');
  expect(map.get('outside')).toBe('ok');
});
it('留言须授权并审核，可撤回，备份可恢复，取书码会过期',async()=>{
  const dir=mkdtempSync(join(tmpdir(),'reader-'));
  const db=database(dir),server=createServer(lamps(db));
  const token='z'.repeat(36);
  vi.stubEnv('ADMIN_TOKEN',token);
  try{
    server.listen(0,'127.0.0.1');await once(server,'listening');
    const address=server.address();
    if(!address||typeof address==='string')throw Error();
    const api=(path:string,data?:object,auth=false)=>fetch('http://127.0.0.1:'+address.port+'/api/'+path,
      data?{method:'POST',headers:{'Content-Type':'application/json',Authorization:auth?'Bearer '+token:''},body:JSON.stringify(data)}:{});
    const msg={bookId:41,name:'',text:'回忆'};
    expect((await api('lamps',msg)).status).toBe(400);
    const {receipt}=await (await api('lamps',{...msg,consent:true})).json();
    expect(receipt).toHaveLength(64);
    expect(db.prepare('SELECT receipt FROM lights').get()?.receipt).not.toBe(receipt);
    expect((await api('lamps',{...msg,consent:true})).status).toBe(409);
    expect(await (await api('lamps')).json()).toEqual([]);
    const action={action:'approve',ids:[1]};
    expect((await api('admin',action)).status).toBe(401);
    expect((await api('admin',action,true)).status).toBe(200);
    expect(await (await api('stats')).json()).toEqual({lights:1,books:1});
    const backups=join(dir,'copies');mkdirSync(backups);
    for(let n=1;n<=31;n++)writeFileSync(join(backups,'2000-01-'+String(n).padStart(2,'0')+'.sqlite'),'');
    const file=snapshot(db,backups)!;
    expect(readdirSync(backups)).toHaveLength(30);
    expect(snapshot(db,backups,true)).toBeUndefined();
    await api('withdraw',{receipt});
    expect(await (await api('lamps')).json()).toEqual([]);
    const dest=join(dir,'restored');mkdirSync(dest);copyFileSync(file,join(dest,'lights.sqlite'));
    const restored=database(dest);
    try{expect(restored.prepare('SELECT text FROM lights WHERE approved=1').get()?.text).toBe('回忆')}
    finally{restored.close()}
    const {id,box}=await seal({read:[1],want:[]});
    vi.useFakeTimers({toFake:['setTimeout','clearTimeout']});
    expect((await api('transfer',{id,box})).status).toBe(201);
    vi.advanceTimersByTime(600001);
    expect((await api('transfer',{id})).status).toBe(404);
  }finally{
    vi.useRealTimers();vi.unstubAllEnvs();server.close();db.close();rmSync(dir,{recursive:true,force:true});
  }
});
