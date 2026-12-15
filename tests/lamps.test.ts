import {test,expect} from 'vitest';
import {database,lamps} from '../server/lamps.mjs';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createServer} from 'node:http';
import {once} from 'node:events';

test('投稿须主动同意，先审核后公开，删除后不可见',async()=>{
  const dir=mkdtempSync(join(tmpdir(),'denghuo-'));
  const db=database(dir);
  const server=createServer(lamps(db)).listen(0,'127.0.0.1');
  await once(server,'listening');
  try{
    const address=server.address();
    if(!address||typeof address==='string')throw Error();
    const url='http://127.0.0.1:'+address.port+'/api/lamps';
    const list=async()=> (await fetch(url)).json();
    const post=async(bookId=41,consent=true,text='谢谢')=>(await fetch(url,{
      method:'POST',body:JSON.stringify({name:'',text,bookId,consent}),headers:{'Content-Type':'application/json'}
    })).status;
    expect(await post(41,false)).toBe(400);
    expect(await post(107)).toBe(400);
    expect(await post(3,true,'x'.repeat(61))).toBe(400);
    expect(await post()).toBe(202);
    expect(await list()).toEqual([]);
    const forBook=async(id:number)=>(await fetch(url+'?book='+id)).json();
    expect(await forBook(41)).toEqual([]);
    db.exec('UPDATE lights SET approved=1');
    expect(await forBook(41)).toEqual([{id:1,name:'一位读者',text:'谢谢'}]);
    expect(await forBook(56)).toEqual([]);
    expect((await fetch(url+'?book=107')).status).toBe(400);
    expect(await (await fetch(url+'?book=41&before=1')).json()).toEqual([]);
    expect(await list()).toEqual([{id:1,bookId:41,name:'一位读者',text:'谢谢'}]);
    db.exec('DELETE FROM lights');
    expect(await list()).toEqual([]);
    await post();await post();expect(await post()).toBe(429);
  }finally{
    server.close();db.close();rmSync(dir,{recursive:true});
  }
});
