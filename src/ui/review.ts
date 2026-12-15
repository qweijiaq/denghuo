import {el,esc} from '../lib/dom';
import {byId} from '../data/works';
import {picker} from './picker';

type Row={id:number;name:string;bookId:number;created:string;text:string};
export function review(){
  const root=el('review');
  root.innerHTML='<h1 class="sec-title">留言审核</h1><form id="gate"><input autocomplete="off" type="password" aria-label="管理员密钥" placeholder="管理员密钥"><button class="btn btn-primary">登录</button></form><p role="status" id="reviewStatus"></p><div id="queue" hidden></div>';
  const form=el<HTMLFormElement>('gate'), input=form.querySelector('input')!;
  const status=el('reviewStatus'),queue=el('queue');
  let token='',book=0,state=0,request=0,more:number|undefined;
  const selected=new Set<number>();
  const call=async(data:object)=>{
    const r=await fetch('./api/admin',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(9000)});
    if(!r.ok)throw Error(r.status===401?'密钥不正确。':r.status===404?'服务端未启用审核后台。':r.status===429?'请稍后再试。':'操作失败，请刷新重试。');
    return r.json();
  };
  const failure=(e:unknown)=>{status.textContent=e instanceof Error?e.message:'请求失败。'};
  function controls(){
    queue.innerHTML='<div class="reader-tools"><button data-status="0">待审核</button><button data-status="1">已公开</button><button data-status="-1">已拒绝</button><button id="logout">退出</button></div>'+
      '<div id="reviewBook"></div><div class="reader-tools"><button id="allRows">全选本页</button><button data-act="approve">通过</button><button data-act="reject">拒绝</button><button data-act="delete">永久删除</button></div>'+
      '<div id="rows"></div><div class="reader-tools"><button id="newest">回到最新</button><button id="older">下一页</button></div>';
    picker(el('reviewBook'),'按书筛选','所有作品',0,id=>{book=id;void load()});
    el('logout').onclick=()=>{token='';request++;review()};
    el('older').onclick=()=>void load(more);
    el('newest').onclick=()=>void load();
    queue.querySelectorAll<HTMLButtonElement>('[data-status]').forEach(b=>b.onclick=()=>{state=Number(b.dataset.status);void load()});
    el('allRows').onclick=()=>{
      const rows=queue.querySelectorAll<HTMLButtonElement>('[data-row]');
      if(selected.size===rows.length)selected.clear();else rows.forEach(b=>selected.add(Number(b.dataset.row)));
      sync();
    };
    queue.querySelectorAll<HTMLButtonElement>('[data-act]').forEach(b=>{
      b.onclick=async()=>{
        if(b.dataset.act==='delete'&&b.textContent==='永久删除'){b.textContent='确认永久删除';return}
        queue.inert=true;
        try{
          const result=await call({action:b.dataset.act,ids:[...selected]});
          if(token)await load(undefined,'已处理 '+result.changes+' 条。');
        }catch(e){failure(e)}finally{queue.inert=false}
      };
      if(b.dataset.act==='delete')b.onblur=()=>{b.textContent='永久删除'};
    });
  }
  function sync(){
    queue.querySelectorAll<HTMLButtonElement>('[data-status]').forEach(b=>b.setAttribute('aria-pressed',String(state===Number(b.dataset.status))));
    queue.querySelectorAll<HTMLButtonElement>('[data-act]').forEach(b=>b.disabled=!selected.size);
    queue.querySelectorAll<HTMLButtonElement>('[data-row]').forEach(b=>{
      const on=selected.has(Number(b.dataset.row));
      b.setAttribute('aria-pressed',String(on));
      b.querySelector('span')!.textContent=on?'已选':'选择';
    });
  }
  async function load(before?:number,msg=''){
    const run=++request;
    status.textContent='读取中…';
    selected.clear();
    if(!queue.hidden){sync();el('rows').replaceChildren()}
    try{
      const rows:Row[]=await call({action:'list',status:state,book,before});
      if(run!==request||!root.contains(queue))return;
      if(queue.hidden){form.hidden=true;input.value='';controls();queue.hidden=false}
      more=rows.length>30?rows[29].id:undefined;
      el<HTMLButtonElement>('older').disabled=!more;
      el<HTMLButtonElement>('newest').disabled=!before;
      el('rows').innerHTML=rows.slice(0,30).map(r=>'<button data-row="'+r.id+'"><span></span><strong>'+esc(byId[r.bookId].zh)+'</strong><small>'+esc(r.name)+'　'+esc(r.created)+' UTC</small><p>'+esc(r.text)+'</p></button>').join('');
      queue.querySelectorAll<HTMLButtonElement>('[data-row]').forEach(b=>b.onclick=()=>{
        const id=Number(b.dataset.row);
        if(selected.has(id))selected.delete(id);else selected.add(id);
        sync();
      });
      status.textContent=msg+(rows.length?'本页 '+Math.min(30,rows.length)+' 条':'暂无留言。');
      sync();
    }catch(e){if(run===request)failure(e)}
  }
  form.onsubmit=e=>{e.preventDefault();token=input.value.trim();void load()};
  input.focus();
}
