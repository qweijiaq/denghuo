import { el,esc } from '../../lib/dom';
import { byId } from '../../data/works';
import { openWork } from '../dialog';
interface Voice {id:number;bookId:number;name:string;text:string}
let current=0;
let cursors:number[]=[];
export async function loadCity(before=0){
  const token=++current;
  if(!before){
    cursors=[];
    el('publicStats').hidden=true;
    void fetch('./api/stats').then(r=>r.json()).then(({lights,books})=>{
      if(token===current&&lights>0){
        el('publicStats').textContent='已有 '+lights+' 盏公开的灯，留给 '+books+' 本书。';
        el('publicStats').hidden=false;
      }
    }).catch(()=>{});
  }
  const city=el('city'), voices=el('voices');
  city.replaceChildren();
  voices.textContent='正在寻找亮着的窗…';
  try{
    const result=await fetch('./api/lamps?before='+(before||''),{signal:AbortSignal.timeout(6000)});
    if(!result.ok)throw Error();
    const items:Voice[]=await result.json();
    if(token!==current)return;
    if(!items.length){voices.textContent='这里还没有公开留言。你可以在下方写下第一句。';return}
    const page=items.slice(0,12);
    voices.innerHTML='<div id="voice"></div><div class="turns"></div>';
    const turns=voices.querySelector('.turns')!;
    const turn=(text:string,go:()=>void)=>{
      const b=document.createElement('button');b.textContent=text;b.onclick=go;turns.append(b);
    };
    if(cursors.length)turn('较新的灯',()=>loadCity(cursors.pop()));
    if(items.length>12)turn('更早的灯',()=>{cursors.push(before);void loadCity(page[11].id)});
    page.forEach((m,i)=>{
      const b=document.createElement('button');
      b.style.left=(10+((i*5)%6)*16)+'%';
      b.style.top=(73+(i%3)*2+Math.floor(i/6)*14)+'%';
      b.setAttribute('aria-label',m.name+'为《'+byId[m.bookId].zh+'》留下的灯');
      b.onclick=()=>{
        city.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(b===x)));
        el('voice').innerHTML='<p>'+esc(m.text)+'</p>'+esc(m.name)+'　<button>《'+esc(byId[m.bookId].zh)+'》</button>';
        el('voice').querySelector('button')!.onclick=()=>openWork(m.bookId,b);
      };
      city.append(b);if(!i)b.click();
    });
  }catch{
    if(token===current)voices.textContent='暂时无法读取公共灯墙，仍可在本机点灯。';
  }
}
