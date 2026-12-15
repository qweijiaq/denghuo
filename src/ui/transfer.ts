import {el} from '../lib/dom';
import {readIds,wantIds,onMarksChanged,notifyMarksChanged,SHELF_KEY} from '../lib/marks';
import {mergeShelf,normalize,seal,unseal,type Shelf} from '../lib/transfer';

async function exchange(id:string,box?:string){
  const r=await fetch('./api/transfer',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({id,box}),signal:AbortSignal.timeout(8000)});
  if(!r.ok)throw Error();
  return (await r.json()).box;
}
export function initTransfer(){
  const panel=el('transfer');
  panel.innerHTML='<h3>把书单带到另一台设备</h3><p>只传「读过」和「想读」。生成时在本机加密，服务器暂存密文 10 分钟。取书码限用一次，拿到它的人可以读取书单，请勿公开。</p>'+
    '<button id="sendBooks">生成取书码</button><div id="ticket" hidden><output></output><button>复制取书码</button></div>'+
    '<p>在另一台设备上，打开「我的书架 → 传书单」，粘贴取书码。</p>'+
    '<div class="choice-line"><input autocomplete="off" spellcheck="false" maxlength="64" placeholder="粘贴取书码" aria-label="取书码"><button id="receiveBooks" disabled>预览书单</button></div>'+
    '<p role="status"></p><button id="mergeBooks" hidden>合并到本机</button>';
  const send=el<HTMLButtonElement>('sendBooks'),receive=el<HTMLButtonElement>('receiveBooks'),merge=el('mergeBooks');
  const status=panel.querySelector('p[role]')!,input=panel.querySelector('input')!;
  const ticket=el('ticket'),output=ticket.querySelector('output')!,copy=ticket.querySelector('button')!;
  const shelf=()=>({read:[...readIds],want:[...wantIds]});
  let pending:Shelf|undefined,timer=0;
  function refresh(){
    send.disabled=!readIds.size&&!wantIds.size;
    receive.disabled=!/^[0-9a-f]{32}$/.test(normalize(input.value));
    if(pending){
      const next=mergeShelf(shelf(),pending);
      status.textContent='收到已读 '+pending.read.length+' 本，想读 '+pending.want.length+' 本。合并后共有已读 '+next.read.length+' 本，想读 '+next.want.length+' 本。重复项只保留一次，已读优先。';
    }
  }
  if(!window.crypto?.subtle){status.textContent='当前环境无法加密，请使用本机档案迁移。';send.disabled=input.disabled=true;return}
  onMarksChanged(refresh);refresh();
  send.onclick=async()=>{
    send.disabled=true;status.textContent='正在生成…';
    try{
      const {id,code,box}=await seal(shelf());
      await exchange(id,box);
      ticket.hidden=false;output.value=code.match(/.{4}/g)!.join(' ');
      copy.textContent='复制取书码';status.textContent='请在 10 分钟内取走。';
      clearTimeout(timer);
      timer=window.setTimeout(()=>{ticket.hidden=true;output.value=''},600000);
    }catch{status.textContent='生成失败，请稍后再试。'}
    finally{refresh()}
  };
  copy.onclick=async()=>{
    try{await navigator.clipboard.writeText(output.value);copy.textContent='已复制'}
    catch{status.textContent='请手动选中并复制取书码。'}
  };
  input.oninput=()=>{pending=undefined;merge.hidden=true;status.textContent='';refresh()};
  receive.onclick=async()=>{
    input.disabled=receive.disabled=true;
    try{
      pending=await unseal(input.value,exchange);
      input.value='';merge.hidden=false;merge.focus();
    }catch{status.textContent='未取到书单，请检查取书码和网络。已使用或过期的码需要重新生成。'}
    finally{input.disabled=false;refresh()}
  };
  merge.onclick=()=>{
    if(!pending)return;
    const next=mergeShelf(shelf(),pending);
    try{localStorage.setItem(SHELF_KEY,JSON.stringify(next))}
    catch{status.textContent='无法保存，请检查本机存储权限。';return}
    pending=undefined;merge.hidden=true;
    readIds.clear();wantIds.clear();
    next.read.forEach(id=>readIds.add(id));next.want.forEach(id=>wantIds.add(id));
    notifyMarksChanged();status.textContent='书单已合并。私人记录没有改动。';send.focus();
  };
}
