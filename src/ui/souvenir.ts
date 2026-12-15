import {el} from '../lib/dom';
import {SERIES,SERIES_ORDER} from '../data/series';
import {byId} from '../data/works';
import {readIds,onMarksChanged} from '../lib/marks';
import {picker} from './picker';
import {download} from './archive';

const labels=['让我认识他的书','改变过我的书','愿意重读的书'];
interface Choice {id:number;reason:string}
const key='denghuo.favorites.v1';

export function initSouvenir(){
  const root=el('album');
  let picks:Choice[]=labels.map(()=>({id:0,reason:''}));
  try{
    const stored=JSON.parse(localStorage.getItem(key)||'null');
    if(stored?.length===3)picks=stored;
    else{
      const first=JSON.parse(localStorage.getItem('denghuo.encounter.v1')||'null');
      if(byId[first?.id])picks[0].id=Number(first.id);
    }
  }catch{/* allow a temporary keepsake */}
  root.innerHTML='<h3>我最舍不得的三本书</h3><p>选一到三本，写下想让别人看见的话。纪念图包含选书、寄语、初读年份和阅读统计。不会出现笔记或信件。</p>'+
    labels.map((s,i)=>'<div class="choice"><label for="reason'+i+'">'+s+'</label><div class="choice-line"><div id="choice'+i+'"></div><input maxlength="40" placeholder="为什么是它？（选填）" id="reason'+i+'"></div></div>').join('')+
    '<button id="makeImage" class="btn btn-primary btn-sm">预览纪念图</button> <button id="saveImage" hidden>下载图片</button><p role="status"></p><canvas aria-label="我的东野圭吾阅读纪念图" hidden></canvas>';
  const status=root.querySelector('p[role]')!,canvas=root.querySelector('canvas')!;
  const save=el('saveImage'),make=el<HTMLButtonElement>('makeImage');
  let version=0;
  function reset(){
    version++;canvas.hidden=save.hidden=true;
    const ids=picks.filter(p=>p.id).map(p=>p.id);
    make.disabled=!ids.length||new Set(ids).size!==ids.length;
    status.textContent=ids.length&&make.disabled?'同一本书只选一次，留一格给别的故事。':'';
  }
  function changed(){
    reset();
    try{localStorage.setItem(key,JSON.stringify(picks));status.textContent||='选书已保存在本机。'}
    catch{status.textContent='本机无法保存，仍可下载图片。'}
  }
  let autoFirst=false;
  try{autoFirst=!localStorage.getItem(key)}catch{/* no storage */}
  picks.forEach((p,i)=>{
    const select=picker(el('choice'+i),labels[i],'未选择',p.id,id=>{if(!i)autoFirst=false;p.id=id;changed()});
    if(!i)el('memory').addEventListener('encounter',()=>{
      reset();
      if(!autoFirst||p.reason)return;
      const first=JSON.parse(localStorage.getItem('denghuo.encounter.v1')||'null');
      p.id=first?.id||0;select(p.id);reset();
    });
    const field=el<HTMLInputElement>('reason'+i);
    field.value=p.reason;
    field.oninput=()=>{p.reason=field.value;changed()};
  });
  onMarksChanged(reset);reset();
  make.onclick=async()=>{
    const current=++version;
    const chosen=picks.map((p,i)=>({...p,label:labels[i]})).filter(p=>p.id);
    status.textContent='正在排版…';
    try{
      const images=await Promise.all(chosen.map(async p=>{
        const im=new Image();im.src='./art/'+p.id+'.webp';await im.decode();return im;
      }));
      if(current!==version)return;
      canvas.width=1080;canvas.height=420+chosen.length*510;
      const ctx=canvas.getContext('2d')!;
      ctx.fillStyle='#0b1320';ctx.fillRect(0,0,1080,canvas.height);
      function line(t:string,x:number,y:number,size:number,color='#f3ead8',width=920){
        ctx.font=size+'px "Songti SC","Noto Serif CJK SC",serif';
        ctx.fillStyle=color;ctx.fillText(t,x,y,width);
      }
      line('灯 火    /    私 人 纪 念 册',80,88,30,'#efc37c');
      line('我读东野圭吾的日子',80,196,72);
      const count=(series:string)=>[...readIds].filter(id=>byId[id].series===series).length;
      let year='';
      try{year=JSON.parse(localStorage.getItem('denghuo.encounter.v1')||'null')?.year||''}catch{/* optional */}
      const most=SERIES_ORDER.filter(s=>s!=='standalone'&&count(s)).sort((a,b)=>count(b)-count(a))[0];
      const stats=[year?year+' 年初读':'',readIds.size?'读过 '+readIds.size+' 本':'想留在书架上的 '+chosen.length+' 本书',most&&most!=='all'?SERIES[most].name+' '+count(most)+' 本':''].filter(Boolean).join('　 ');
      line(stats,80,258,32,'#d0c6b6');
      chosen.forEach((p,i)=>{
        const y=320+i*510,im=images[i];
        const h=Math.min(im.height,im.width*300/920),w=h*920/300;
        ctx.drawImage(im,(im.width-w)/2,(im.height-h)/2,w,h,80,y,920,300);
        line(byId[p.id].zh,80,y+366,46,'#f3ead8',585);
        ctx.textAlign='right';line(p.label,1000,y+364,30,'#efc37c',310);ctx.textAlign='left';
        let row='',offset=0;
        ctx.font='32px "Songti SC",serif';
        for(const ch of p.reason.trim()){
          if(ctx.measureText(row+ch).width>895){line(row,80,y+420,32,'#d0c6b6');offset=44;row=''}
          row+=ch;
        }
        line(row,80,y+420+offset,32,'#d0c6b6');
      });
      line('纪念东野圭吾先生　　1958 — 2026',80,canvas.height-58,28,'#d0c6b6');
      canvas.hidden=save.hidden=false;
      status.textContent='图片已生成。请检查寄语后再分享。';
      canvas.scrollIntoView({block:'nearest'});
    }catch{status.textContent='配图未能加载，请稍后再试。'}
  };
  save.onclick=()=>canvas.toBlob(blob=>{if(blob)download(blob,'灯火·我的阅读纪念册.png')});
}
