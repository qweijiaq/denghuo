import {el,esc} from '../../lib/dom';
import type {Work} from '../../lib/types';
import {promptFor} from '../../data/prompts';

interface Echo {id:number;name:string;text:string}
export function bookEchoes(w:Work){
  const root=el('echoes');
  const prompt=promptFor(w);
  el<HTMLTextAreaElement>('keepsakesNote').placeholder=prompt;
  root.innerHTML='<h3>读过这本书的人</h3><p>'+esc(prompt)+'</p><div aria-live="polite"></div>';
  const slot=root.querySelector('div')!;
  async function load(before=Number.MAX_SAFE_INTEGER){
    try{
      const res=await fetch('./api/lamps?book='+w.id+'&before='+before,{signal:AbortSignal.timeout(5000)});
      if(!res.ok)return;
      const rows:Echo[]=await res.json();
      if(!root.isConnected||!Array.isArray(rows)||!rows.length)return;
      slot.innerHTML=rows.slice(0,3).map(m=>'<blockquote><p>'+esc(m.text)+'</p><cite>'+esc(m.name)+'</cite></blockquote>').join('');
      if(rows.length>3||before!==Number.MAX_SAFE_INTEGER){
        const next=document.createElement('button');
        next.textContent=rows.length>3?'再读几条':'回到最新留言';
        next.onclick=()=>void load(rows.length>3?rows[2].id:undefined);
        slot.append(next);
      }
    }catch{/* The writing prompt works offline as well. */}
  }
  void load();
}
