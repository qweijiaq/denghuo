import { el, esc } from '../lib/dom';
import { WORKS, byId } from '../data/works';
import { scenes } from '../data/scenes';
import { openWork } from './dialog';
import {dedication} from '../lib/anniversary';
import { picker } from './picker';

type Entry = [string,string,number[]];
const places:Entry[]=[
  ['大阪','走过当铺附近的街道。多年以后再回头看，谁还记得那两个孩子？',[41]],
  ['东京 · 人形町','一家煎饼店、一家人形烧店。沿着加贺走过的街巷，听每一位店主讲自己的故事。',[68]],
  ['东京 · 日本桥','桥中央的麒麟为什么有翅膀？一个受伤的男人走到这里，给儿子留下一个谜。',[73]],
  ['东京 · 浅草','年轻的拓实行走在旧时的街头，遇见了一个叫时生的少年。',[47]],
  ['浪矢杂货店 · 虚构','把信投进卷帘门的投递口。等到天亮，会有人把回信放在屋后的牛奶箱里。',[77]],
];
const people:Entry[]=[
  ['加贺恭一郎','他追问一家店为什么临时关门，也在意一个人为什么说了一个无关紧要的谎。',[36,68,73]],
  ['汤川学','物理学者，习惯用实验还原不可思议的现场。这一次，他遇到了大学时代的朋友。',[38,56]],
  ['石神哲哉','数学教师。去学校的路上，他每天都在同一家便当店买午饭。',[56]],
  ['唐泽雪穗','小时候，她喜欢去图书馆。很多年后，依然很少有人知道她在想什么。',[41]],
  ['桐原亮司','当铺老板的儿子，手很巧。小时候，他能用剪刀剪出漂亮的纸样。',[41]],
];
function explore(key:string,title:string,entries:Entry[]){
  const root=el(key);
  root.innerHTML='<h3 class="story-title">'+title+'</h3><div class="choices"></div><div class="excerpt" aria-live="polite"></div>';
  const choices=root.querySelector('.choices')!;
  if(key==='places'){
    const scroll=document.createElement('div');
    scroll.className='route-scroll';
    choices.before(scroll);scroll.append(choices);
    scroll.insertAdjacentHTML('beforebegin','<small>在这幅想象的旅行图上选一站，翻开那里的故事。</small>');
  }
  const excerpt=root.querySelector('.excerpt')!;
  choices.innerHTML=entries.map(([name])=>'<button>'+name+'</button>').join('');
  const buttons=choices.querySelectorAll('button');
  buttons.forEach((b,i)=>b.onclick=()=>{
    buttons.forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
    if(key==='places')b.parentElement!.parentElement!.scrollLeft=b.getBoundingClientRect().left-choices.getBoundingClientRect().left-b.parentElement!.parentElement!.clientWidth/2+b.clientWidth/2;
    const [,text,books]=entries[i];
    excerpt.innerHTML=(scenes[books[0]]?'<img loading="lazy" src="./'+(import.meta.env.DEV?'art':'thumb')+'/'+books[0]+'.webp" alt="'+scenes[books[0]]+'">':'')+
      '<div><p>'+text+'</p>'+books.map(id=>'<button data-story="'+id+'">《'+esc(byId[id].zh)+'》</button>').join('')+'</div>';
  });
  buttons[0].click();
}
function initMemory(){
  const root=el('memory');
  const key='denghuo.encounter.v1';
  let id=0,year='',text='';
  try{
    const record=JSON.parse(localStorage.getItem(key)||'{}');
    if(byId[Number(record.id)]){id=Number(record.id);year=String(record.year);text=String(record.text)}
  }catch{/* storage may be unavailable */}
  root.innerHTML='<h2 class="sec-title">初次相遇</h2><p class="sec-lead">还记得读到第一本东野圭吾的那一年吗？</p>'+
    '<div class="memory-row"><div id="firstBook"></div><input aria-label="初读年份" inputmode="numeric" maxlength="4" placeholder="年份（选填）"></div>'+
    '<textarea aria-label="初读记忆" maxlength="800" rows="4" placeholder="那时，你在哪里？" ></textarea>'+
    '<button class="btn btn-primary btn-sm">保存在本机</button> <button class="erase">删除记录</button> <span role="status"></span>';
  const input=root.querySelector('input')!,note=root.querySelector('textarea')!;
  input.value=year;note.value=text;
  const [save,erase]=root.querySelectorAll('button');
  const status=root.querySelector('span')!;
  erase.hidden=!id;
  const select=picker(el('firstBook'),'初读作品','选择第一本书',id,v=>{id=v;status.textContent=''});
  save.onclick=()=>{
    if(!id){status.textContent='请先选一本书。';return}
    year=input.value.trim();
    if(year && (!/^\d{4}$/.test(year)||Number(year)<byId[id].year||Number(year)>new Date().getFullYear())){
      status.textContent='请填写初版至今年之间的年份。';input.focus();return;
    }
    try{
      localStorage.setItem(key,JSON.stringify({id,year,text:note.value}));
      root.dispatchEvent(new Event('encounter'));
      status.textContent='已在本机记下《'+byId[id].zh+'》。';erase.hidden=false;
    }catch{status.textContent='无法保存，请检查浏览器存储权限。'}
  };
  erase.onclick=()=>{
    if(erase.textContent==='删除记录'){erase.textContent='确认删除';return}
    try{
      localStorage.removeItem(key);root.dispatchEvent(new Event('encounter'));id=0;select(0);input.value=note.value='';erase.hidden=true;status.textContent='已删除。';
    }catch{status.textContent='删除失败。'}
  };
  erase.onblur=()=>{erase.textContent='删除记录'};
}
export function initStories(){
  let start=0;
  const ids=[41,56,77];
  const rest=WORKS.map(w=>w.id).filter(id=>!ids.includes(id));
  for(let n=rest.length-1;n>0;n--){
    const j=Math.floor(Math.random()*(n+1));
    [rest[n],rest[j]]=[rest[j],rest[n]];
  }
  ids.push(...rest);
  function paint(){
    el('pictures').innerHTML=[0,1,2].map(i=>ids[(start+i)%ids.length]).map(id=>'<button data-story="'+id+'"><img loading="lazy" src="./'+(import.meta.env.DEV?'art':'thumb')+'/'+id+'.webp" alt=""><strong>'+byId[id].zh+'</strong><span>'+scenes[id]+'</span></button>').join('');
    start=(start+3)%ids.length;
  }
  paint();el('reshuffle').onclick=paint;
  el('moods').innerHTML=['想得到一点安慰','想解开一道难题','想读一个孤独的故事','想知道爱能走多远','想被结尾震撼','只是有点想念他'].map((m,i)=>'<button data-story="'+[77,36,41,56,39,1][i]+'">'+m+'</button>').join('');
  explore('places','沿着故事散步',places);
  explore('people','那些熟悉的人',people);
  initMemory();
  const words=dedication(new Date());
  if(words)el('home').querySelector('.letter')!.innerHTML=words;
  try{
    const date=JSON.parse(localStorage.getItem('denghuo.letter.v1')||'null')?.date;
    const now=new Date();
    const today=[now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('-');
    if(date&&date<=today)el('readerDesk').insertAdjacentHTML('beforebegin','<button id="mailDue" data-story="77">牛奶箱里有一封给你的信，今天可以拆了。</button>');
  }catch{/* no stored letter */}
  document.addEventListener('click',e=>{
    const btn=(e.target as Element).closest<HTMLElement>('[data-story]');
    if(btn)openWork(Number(btn.dataset.story),btn);
  });
}
