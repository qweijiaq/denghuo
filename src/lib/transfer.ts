import {parseArchive,keys} from './archive';

export interface Shelf{read:number[];want:number[]}
export function mergeShelf(a:Shelf,b:Shelf):Shelf{
  const read=new Set([...a.read,...b.read]);
  return {read:[...read],want:[...new Set([...a.want,...b.want])].filter(id=>!read.has(id))};
}
const hex=(data:ArrayBuffer)=>Array.from(new Uint8Array(data),b=>b.toString(16).padStart(2,'0')).join('');
const bytes=(s:string)=>Uint8Array.from(s.match(/../g)!,x=>parseInt(x,16));
export function normalize(code:string){return code.replace(/[\s-]/g,'').toLowerCase()}
async function material(code:string){
  if(!/^[a-f0-9]{32}$/.test(code))throw Error('code');
  const secret=bytes(code);
  const id=hex(await crypto.subtle.digest('SHA-256',secret));
  const key=await crypto.subtle.importKey('raw',secret,'AES-GCM',false,['encrypt','decrypt']);
  return {id,key};
}
export async function seal(shelf:Shelf){
  const code=hex(crypto.getRandomValues(new Uint8Array(16)).buffer);
  const {id,key}=await material(code);
  const iv=crypto.getRandomValues(new Uint8Array(12));
  const data=new TextEncoder().encode(JSON.stringify({read:shelf.read,want:shelf.want}));
  const box=hex(iv.buffer)+hex(await crypto.subtle.encrypt({name:'AES-GCM',iv},key,data));
  return {id,box,code};
}
export async function unseal(code:string,receive:(id:string)=>Promise<string>):Promise<Shelf>{
  const {id,key}=await material(normalize(code));
  const box=await receive(id);
  const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes(box.slice(0,24))},key,bytes(box.slice(24)));
  const raw=new TextDecoder().decode(plain);
  parseArchive(JSON.stringify({format:'denghuo-1',records:{[keys[0]]:raw}}));
  return JSON.parse(raw);
}
