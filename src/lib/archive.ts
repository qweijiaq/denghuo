import { WORKS } from '../data/works';
export const keys=['denghuo.v1.shelf','denghuo.v1.messages','denghuo.encounter.v1','denghuo.memories.v1','denghuo.letter.v1','denghuo.favorites.v1',...WORKS.map(w=>'denghuo.note.'+w.id)];
const book=(n:unknown)=>Number.isInteger(n)&&Number(n)>0&&Number(n)<=WORKS.length;
const str=(s:unknown,max:number)=>typeof s==='string'&&s.length<=max;
export function parseArchive(raw:string):Record<string,string>{
  if(raw.length>1500000)throw Error('size');
  const {format,records}=JSON.parse(raw);
  if(format!=='denghuo-1'||!records||Array.isArray(records)||!Object.keys(records).length)throw Error('format');
  for(const [key,value] of Object.entries(records)){
    if(!keys.includes(key)||typeof value!=='string')throw Error('key');
    if(key.startsWith('denghuo.note.')){
      if(!str(value,2000))throw Error('note');
      continue;
    }
    const v=JSON.parse(value);
    const ok=(()=>{
      switch(key){
        case keys[0]:return [v.read,v.want].every(a=>Array.isArray(a)&&a.length<=106&&a.every(book))&&new Set([...v.read,...v.want]).size===v.read.length+v.want.length;
        case keys[1]:return Array.isArray(v)&&v.length<=106&&v.every(m=>book(m.bookId)&&str(m.name,16)&&str(m.text,60)&&str(m.id,100)&&str(m.at,40)&&(!m.receipt||typeof m.receipt==='string'&&/^[a-f0-9]{64}$/.test(m.receipt)));
        case keys[2]:return book(v.id)&&str(v.text,800)&&str(v.year,4)&&(!v.year||(/^\d{4}$/.test(v.year)&&Number(v.year)>=WORKS.find(w=>w.id===v.id)!.year&&Number(v.year)<=new Date().getFullYear()));
        case keys[3]:return typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).every(k=>['reader','41','56','77','34','68','38','106'].includes(k)&&book(v[k].book)&&str(v[k].text,800));
        case keys[4]:return str(v.text,2400)&&/^\d{4}-\d\d-\d\d$/.test(v.date)&&typeof v.date==='string'&&new Date(v.date+'T00:00:00Z').toISOString().slice(0,10)===v.date;
        case keys[5]:return Array.isArray(v)&&v.length===3&&v.every(m=>(m.id===0||book(m.id))&&str(m.reason,40));
      }
    })();
    if(!ok)throw Error('invalid record');
  }
  return records;
}
export function collect(store:Storage){
  const records:Record<string,string>={};
  for(const key of keys){
    const value=store.getItem(key);
    if(value!==null)records[key]=value;
  }
  return records;
}
export function restore(store:Storage,records:Record<string,string>){
  const old=collect(store);
  function replace(data:Record<string,string>){
    keys.forEach(k=>store.removeItem(k));
    for(const [k,v] of Object.entries(data))store.setItem(k,v);
  }
  try{replace(records)}catch(e){replace(old);throw e}
}
