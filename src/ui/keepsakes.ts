import { el, esc } from '../lib/dom';
import { byId } from '../data/works';

const letterKey='denghuo.letter.v1';
const noteKey=(id:number)=>'denghuo.note.'+id;
function read(key:string){
  try{return localStorage.getItem(key)||''}catch{return ''}
}
function write(key:string,value:string){
  try{
    if(value)localStorage.setItem(key,value);
    else localStorage.removeItem(key);
    if(key===letterKey)document.getElementById('mailDue')?.remove();
    return true;
  }catch{return false}
}
function dateString(date:Date){
  return [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
}
function mail(root:HTMLElement){
  const saved=read(letterKey);
  if(saved){
    try{
      const letter=JSON.parse(saved);
      const ready=dateString(new Date())>=letter.date;
      root.innerHTML='<p>寄给自己的信　'+esc(letter.date)+' 拆阅</p>'+
        (ready?'<button>拆开信封</button>':'<small>信已放进这台设备的牛奶箱。到那天，再来翻开这本书吧。</small>')+
        '<button class="erase">删除信件</button><p role="status"></p>';
      if(ready)root.querySelector('button')!.onclick=e=>{
        const p=document.createElement('p');p.className='paper';p.textContent=letter.text;
        (e.currentTarget as HTMLElement).replaceWith(p);
      };
      const erase=root.querySelector<HTMLButtonElement>('.erase')!;
      erase.onclick=()=>{
        if(erase.textContent==='删除信件'){erase.textContent='确定删除';return}
        if(write(letterKey,''))mail(root);
        else root.querySelector('[role=status]')!.textContent='删除失败。';
      };
      erase.onblur=()=>{erase.textContent='删除信件'};
      return;
    }catch{root.textContent='暂时无法读取信件。';return}
  }
  root.innerHTML='<button aria-expanded="false">往牛奶箱里投一封信</button><div hidden>'+
    '<textarea aria-label="给未来的自己" placeholder="给未来的自己" rows="5" maxlength="2400"></textarea>'+
    '<label>拆信日期 <input type="text" inputmode="numeric" aria-label="拆信日期，八位数字" maxlength="8" placeholder="年年年年月月日日"></label>'+
    '<button>封好信</button><p role="status"></p><small>到期后，重新打开首页就能看到拆信提醒。信件只保存在本机。清除网站数据会丢失信件。</small></div>';
  const [toggle,save]=root.querySelectorAll('button');
  const panel=root.querySelector('div')!;
  toggle.onclick=()=>{
    panel.hidden=!panel.hidden;toggle.setAttribute('aria-expanded',String(!panel.hidden));
    if(!panel.hidden)root.querySelector('textarea')!.focus();
  };
  const tomorrow=new Date();tomorrow.setDate(tomorrow.getDate()+1);
  const input=root.querySelector('input')!;
  input.placeholder=dateString(tomorrow).replaceAll('-','');
  save.onclick=()=>{
    const status=root.querySelector('p')!;
    const text=root.querySelector('textarea')!.value.trim();
    const date=input.value.replace(/^(\d{4})(\d\d)(\d\d)$/,'$1-$2-$3');
    if(!text){status.textContent='先写几句话吧。';return}
    if(!/^\d{8}$/.test(input.value)||dateString(new Date(date+'T12:00:00'))!==date||date<=dateString(new Date())){
      status.textContent='请用八位数字填写未来的日期，例如 '+input.placeholder;return;
    }
    if(write(letterKey,JSON.stringify({date,text})))mail(root);
    else status.textContent='浏览器未能保存信件，请先复制原文。';
  };
}
function puzzle(root:HTMLElement){
  root.innerHTML='<button aria-expanded="false">实验室的便签</button><div hidden><p>三只盒子里只有一枚书签，三句话中只有一句是真的。<br>甲说「书签在乙」。乙说「书签不在我这里」。丙说「书签不在甲」。</p>'+
    '<div class="choices"><button>甲</button><button>乙</button><button>丙</button></div><p role="status"></p></div>';
  const panel=root.querySelector('div')!;
  const toggle=root.querySelector('button')!;
  toggle.onclick=()=>{panel.hidden=!panel.hidden;toggle.setAttribute('aria-expanded',String(!panel.hidden))};
  panel.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{
    panel.querySelector('[role=status]')!.innerHTML=i?'再想想，甲和乙的话能同时为真吗？':
      '甲乙两句必有一句为真，所以丙说了假话。书签就在甲盒。<a href="./art/38.webp" download="灯火·实验室藏书签.webp">收藏实验室画签</a>';
  });
}
export function keepsakes(id:number){
  const box=el('keepsakes');
  const note=read(noteKey(id));
  box.innerHTML='<button aria-expanded="false">'+(note?'查看私人笔记':'写一则私人笔记')+'</button>'+
    '<div hidden><textarea id="keepsakesNote" rows="4" maxlength="2000" aria-label="私人笔记" placeholder="合上书以后，你想记住什么？"></textarea><button>保存在本机</button><small>清空后保存可删除笔记</small></div><span role="status"></span>';
  const [toggle,save]=box.querySelectorAll('button');
  const panel=box.querySelector('div')!, area=box.querySelector('textarea')!;
  area.value=note;
  toggle.onclick=()=>{
    panel.hidden=!panel.hidden;
    toggle.setAttribute('aria-expanded',String(!panel.hidden));
    if(!panel.hidden)area.focus();
  };
  save.onclick=()=>{
    const text=area.value.trim();
    const ok=write(noteKey(id),text);
    box.querySelector('span')!.textContent=ok?(text?'已保存。':'笔记已删除。'):'无法保存，请先复制笔记。';
    if(ok){toggle.textContent=text?'查看私人笔记':'写一则私人笔记';renderNotes()}
  };
  const extra=el('surprise');
  if(id===77)mail(extra);
  if(id===38)puzzle(extra);
}
export function renderNotes(){
  const notes=el('notes');
  notes.innerHTML=Object.values(byId).filter(w=>read(noteKey(w.id))).map(w=>
    '<button data-story="'+w.id+'">'+esc(w.zh)+'</button>').join('');
  notes.parentElement!.hidden=!notes.childElementCount;
}
