import { el, esc, svgIcon } from '../lib/dom';
import { WORKS, byId } from '../data/works';

const bindings=new WeakMap<HTMLElement,AbortController>();
export function picker(root:HTMLElement, label:string, empty:string, value:number, change:(id:number)=>void, used:Record<number,boolean>={}){
  bindings.get(root)?.abort();const controller=new AbortController();bindings.set(root,controller);
  const list=root.id+'List';
  root.className='picker';
  root.innerHTML='<button class="pick-trigger" type="button" aria-haspopup="listbox" aria-expanded="false" aria-controls="'+list+'"></button>'+
    '<div class="pick-panel" hidden><input type="text" autocomplete="off" role="combobox" aria-expanded="true" aria-controls="'+list+'" aria-label="查找书名" placeholder="输入书名或年份"><div role="listbox" id="'+list+'" aria-label="'+label+'"></div><p hidden>没有找到这本书</p></div>';
  const trigger=root.querySelector('button')!;
  const panel=root.querySelector<HTMLElement>('.pick-panel')!;
  const input=root.querySelector('input')!;
  const options=el(list);
  let active=-1;
  let items:HTMLButtonElement[]=[];
  function select(id:number){
    value=id;
    const text=byId[id]?.zh||empty;
    trigger.innerHTML='<span>'+esc(text)+'</span>'+svgIcon('i-caret');
    trigger.setAttribute('aria-label',label+'，'+text);
  }
  select(value);
  function move(index:number){
    items[active]?.classList.remove('current');
    active=index;
    const item=items[index];
    if(!item){input.removeAttribute('aria-activedescendant');return}
    item.classList.add('current');
    input.setAttribute('aria-activedescendant',item.id);
    item.scrollIntoView({block:'nearest',behavior:'instant'});
  }
  function render(){
    const term=input.value.trim().toLowerCase();
    const ids=WORKS.filter(w=>[w.zh,w.ja,w.alt,w.year].join(' ').toLowerCase().includes(term)).map(w=>w.id);
    if(!term) ids.unshift(0);
    options.innerHTML=ids.map(id=>'<button type="button" tabindex="-1" role="option" id="'+list+id+'" aria-selected="'+(id===value)+'" value="'+id+'" '+(used[id]?'disabled':'')+'>'+esc(id?byId[id].zh+'　'+byId[id].year:empty)+(used[id]?' · 已点亮':'')+'</button>').join('');
    root.querySelector('p')!.hidden=!!ids.length;
    items=Array.from(options.querySelectorAll('button:enabled'));
    move(Math.max(0,items.findIndex(b=>Number(b.value)===value)));
  }
  function close(){panel.hidden=true;trigger.setAttribute('aria-expanded','false')}
  function choose(b:HTMLButtonElement){
    if(!b||b.disabled)return;
    select(Number(b.value));close();trigger.focus();change(value);
  }
  trigger.onclick=()=>{
    if(!panel.hidden)return close();
    panel.hidden=false;trigger.setAttribute('aria-expanded','true');
    input.value='';input.focus();render();
    panel.scrollIntoView({block:'nearest',behavior:'instant'});
  };
  trigger.onkeydown=e=>{if(e.key==='ArrowDown'){e.preventDefault();trigger.click()}};
  input.oninput=render;
  input.onkeydown=e=>{
    if(e.isComposing)return;
    if(e.key==='Escape'){close();trigger.focus()}
    else if(e.key==='Enter'){e.preventDefault();choose(items[active])}
    else if(['ArrowDown','ArrowUp'].includes(e.key)){
      e.preventDefault();move(Math.max(0,Math.min(items.length-1,active+(e.key==='ArrowDown'?1:-1))));
    }
  };
  options.onmousedown=e=>e.preventDefault();
  options.onclick=e=>{if(e.target instanceof HTMLButtonElement)choose(e.target)};
  root.addEventListener('focusout',e=>{if(!root.contains(e.relatedTarget as Node))close()},{signal:controller.signal});
  return select;
}
