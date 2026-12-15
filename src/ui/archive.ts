import {collect,parseArchive,restore} from '../lib/archive';
import {initTransfer} from './transfer';
import {el} from '../lib/dom';
export function download(blob:Blob,filename:string){
  const link=document.createElement('a');
  link.download=filename;
  link.href=URL.createObjectURL(blob);
  link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),30000);
}
export function initArchive(){
  initTransfer();
  const names=['Archive','Album','Transfer'];
  for(const name of names){
    const b=el('show'+name),panel=el(name.toLowerCase());
    b.onclick=()=>{
      for(const other of names)if(name!==other){
        el(other.toLowerCase()).hidden=true;
        el('show'+other).setAttribute('aria-expanded','false');
      }
      panel.hidden=!panel.hidden;
      b.setAttribute('aria-expanded',String(!panel.hidden));
    };
  }
  const root=el('archive');
  root.innerHTML='<h3>备份与恢复</h3><p>书架、笔记、回忆、未来信件和本机灯记录均以明文导出，可能包含撤回凭证。请妥善保管，勿转发。恢复不会重新投稿。</p>'+
    '<button id="exportData" class="btn btn-primary btn-sm">下载私人档案</button>'+
    '<textarea rows="3" aria-label="档案内容" placeholder="拖入 JSON 文件，或粘贴档案内容" spellcheck="false"></textarea>'+
    '<button id="inspect">检查档案</button><button id="restore" hidden>确认覆盖本机记录</button><p role="status"></p>';
  const field=root.querySelector('textarea')!,status=root.querySelector('p[role]')!,confirm=el('restore');
  let checked='';
  function backup(){
    const records=collect(localStorage);
    if(!Object.keys(records).length){status.textContent='暂时没有可导出的记录。';return}
    const raw=JSON.stringify({format:'denghuo-1',records});
    download(new Blob([raw],{type:'application/json'}),'灯火-'+new Date().toISOString().replaceAll(':','-')+'.json');
    status.textContent='已生成 '+Object.keys(records).length+' 组记录。';
  }
  el('exportData').onclick=()=>{try{backup()}catch{status.textContent='浏览器无法读取记录。'}};
  field.oninput=()=>{confirm.hidden=true;checked='';status.textContent=''};
  field.ondragover=e=>e.preventDefault();
  field.ondrop=async e=>{
    e.preventDefault();
    confirm.hidden=true;checked='';
    const file=e.dataTransfer?.files[0];
    if(!file||file.size>1500000){status.textContent='请选择小于 1.5 MB 的档案。';return}
    try{field.value=await file.text()}catch{status.textContent='读取文件失败，请重新选择。';return}
    el('inspect').click();
  };
  el('inspect').onclick=()=>{
    confirm.hidden=true;
    try{
      const data=parseArchive(field.value);
      checked=field.value;
      status.textContent='档案含 '+Object.keys(data).length+' 组记录。将完整替换当前档案并刷新页面，请先保存草稿并下载原档案。';
      confirm.hidden=false;
    }catch{status.textContent='无法识别这份档案，原记录未改动。'}
  };
  confirm.onclick=()=>{
    if(!checked||checked!==field.value)return;
    try{restore(localStorage,parseArchive(checked));location.reload()}
    catch{status.textContent='恢复失败，请检查浏览器存储空间。'}
  };
}
