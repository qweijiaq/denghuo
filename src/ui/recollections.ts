import { el,esc,svgIcon } from '../lib/dom';
import { byId } from '../data/works';
import { picker } from './picker';

const pages=[
  ['reader','那本书，后来借给了谁？','封面包过一层透明书皮，书脊已经泛白。递给下一个人之前，你把夹在里面的东西抽了出来。','还记得把书塞给你的那个人吗？',0],
  ['41','那天晚上，你读到了几点？','本来只想再看一章。亮司和雪穗的十九年过去了，窗帘的缝里也有了光。','合上《白夜行》的时候，你在哪里？',41],
  ['56','第二次读，你在哪一页停了下来？','第一次，急着知道石神到底做了什么。后来再读，光是看他每天走进那家便当店，就读得很慢。','有没有哪个人，你长大以后才读懂？',56],
  ['77','如果那封信还能寄出去','当年读《解忧杂货店》时，最想问浪矢爷爷的那个问题，今天已经有答案了吗？','如果能回信给那年的自己，你会写什么？',77],
  ['34','你也翻回去找过线索吗？','最后一页读完，又往后翻了两下。真的没了。于是拿出纸笔，从头把每个人说过的话再理一遍。','哪本书让你忍不住拉着朋友对答案？请把谜底留在书里。',34],
  ['68','又见面了，加贺。','换了一条街，换了一桩案子。读到一个熟悉的名字，就像在陌生的地方看见老朋友。','你最想和他笔下的谁，再走一段路？',68],
  ['38','还没翻开书，片头曲就响了','有人是从书里认识汤川学的，有人先在荧幕上见过他。后来读到他走进实验室，脑海里连脚步声都有了。','读到这个名字，你最先想起谁的脸、谁的声音？',38],
  ['106','还有一本，想慢一点读','以前在书店看见他的新书，偶尔也会想，等下次来再买吧。','如果从书架上抽出一本，陪你再过一个晚上，你会选哪本？',106]
] as const;
const key='denghuo.memories.v1';
interface Memory {book:number;text:string}
function read():Record<string,Memory>{
  try{
    const data=JSON.parse(localStorage.getItem(key)||'{}');
    return Object.fromEntries(Object.entries(data as Record<string,Memory>).filter(([k,m])=>
      pages.some(([name])=>name===k)&&byId[Number(m?.book)]&&typeof m.text==='string'));
  }catch{return {}}
}
export function initRecollections(){
  const root=el('readerDesk');
  const saved=read();
  let index=0;
  const draft=structuredClone(saved);
  root.innerHTML='<div class="row"><h2>我们读过的那些年</h2><div class="leaf"><span></span>'+
    '<button aria-label="上一段回忆">'+svgIcon('i-arrow-left')+'</button><button aria-label="下一段回忆">'+svgIcon('i-arrow-right')+'</button></div></div>'+
    '<div class="recall"><img loading="lazy" alt=""><div id="passage" aria-live="polite"></div></div>'+
    '<div id="reply" hidden><label for="replyText"></label><div id="replyBook"></div>'+
    '<textarea id="replyText" rows="4" maxlength="800" placeholder="想起多少，写多少。"></textarea>'+
    '<button class="btn btn-primary btn-sm">保存在本机</button><button class="erase">删除这段回忆</button><p role="status"></p></div>';
  const reply=el('reply'),body=el('passage'),text=el<HTMLTextAreaElement>('replyText');
  const [save,erase]=reply.querySelectorAll('button');
  const [prev,next]=root.querySelectorAll('button');
  const status=reply.querySelector('p')!;
  function list(){
    const area=el('savedMemories');
    area.hidden=!Object.keys(saved).length;
    area.innerHTML='<h3 class="story-title">我的读书记忆</h3>'+pages.map(([k,title],i)=>{
      const m=saved[k];
      if(!m)return '';
      return '<article><img loading="lazy" alt="" src="./art/'+Number(m.book)+'.webp"><div><h4>'+title+'</h4><p>'+esc(m.text)+'</p><button data-story="'+Number(m.book)+'">《'+esc(byId[m.book].zh)+'》</button> <button data-edit="'+i+'">回到这一页</button></div></article>';
    }).join('');
    area.querySelectorAll<HTMLButtonElement>('[data-edit]').forEach(b=>b.onclick=()=>{
      index=Number(b.dataset.edit);draw(true);
      if(location.hash==='#memories')focusDesk();
      else{window.addEventListener('hashchange',focusDesk,{once:true});location.hash='memories'}
    });
  }
  function focusDesk(){
    root.scrollIntoView({block:'start',behavior:'instant'});
    text.focus({preventScroll:true});
  }
  function draw(expanded=false){
    const [k,title,prose,prompt,book]=pages[index];
    const m=draft[k]??={book,text:''};
    root.querySelector('img')!.src='./art/'+k+'.webp';
    root.querySelector('.leaf span')!.textContent=(index+1)+' / '+pages.length;
    body.innerHTML='<h3>'+title+'</h3><p>'+prose+'</p><button aria-controls="reply">'+(saved[k]?'重读我的回忆':'写下我的回忆')+'</button>'+
      (book?'<button data-story="'+book+'">翻开《'+esc(byId[book].zh)+'》</button>':'<a href="#booklist">记下第一本书</a>');
    const toggle=body.querySelector('button')!;
    toggle.setAttribute('aria-expanded',String(expanded));reply.hidden=!expanded;
    toggle.onclick=()=>{
      reply.hidden=!reply.hidden;
      toggle.setAttribute('aria-expanded',String(!reply.hidden));
      if(!reply.hidden)text.focus();
    };
    reply.querySelector('label')!.textContent=prompt;
    picker(el('replyBook'),'这段记忆里的书','选择一本书',m.book,id=>{m.book=id;status.textContent=''});
    text.value=m.text;text.oninput=()=>{m.text=text.value;status.textContent=''};
    status.textContent='仅自己可见，不会发布到灯墙。';
    erase.hidden=!saved[k];erase.textContent='删除这段回忆';
    function commit(remove:boolean){
      if(!remove&&(!m.book||!m.text.trim())){
        status.textContent=m.book?'写几句话再保存吧。':'请选择一本书。';
        if(m.book)text.focus();else el('replyBook').querySelector('button')!.focus();
        return;
      }
      const copy={...saved};
      if(remove)delete copy[k];else copy[k]={...m};
      try{localStorage.setItem(key,JSON.stringify(copy))}
      catch{status.textContent='无法保存，请先复制你的文字。';return}
      if(remove){delete saved[k];delete draft[k]}else saved[k]=copy[k];
      list();draw(true);
      status.textContent=remove?'这段回忆已删除。':'已收进「我的书架」，只有你能看到。';
      save.focus({preventScroll:true});
    }
    save.onclick=()=>commit(false);
    erase.onclick=()=>{if(erase.textContent==='确认删除')commit(true);else erase.textContent='确认删除'};
    erase.onblur=()=>{erase.textContent='删除这段回忆'};
  }
  prev.onclick=()=>{index=(index+pages.length-1)%pages.length;draw()};
  next.onclick=()=>{index=(index+1)%pages.length;draw()};
  draw();list();
}
