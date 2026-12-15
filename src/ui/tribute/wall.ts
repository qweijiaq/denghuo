import type { TributeMessage } from '../../lib/types';
import { el } from '../../lib/dom';
import { WORKS, byId } from '../../data/works';
import {promptFor} from '../../data/prompts';
import {picker} from '../picker';
import { MAX_MSG, litBookIds } from '../../lib/tribute-store';

export const tributeState: { messages: TributeMessage[]; dots: HTMLElement[] } = { messages: [], dots: [] };

export function buildLampWall(): void {
  const grid = el('lampGrid');
  let html = '';
  for (let i = 0; i < MAX_MSG; i++) {
    const dur = (3.2 + ((i * 37) % 23) / 10).toFixed(1);
    const d = ((i * 53) % 40) / 10;
    html += '<button class="lamp-dot" type="button" tabindex="-1" style="--dur:' + dur + 's;--d:-' + d + 's" aria-label="第 ' + (i + 1) + ' 盏灯"></button>';
  }
  grid.innerHTML = html;
  tributeState.dots = Array.from(grid.children) as HTMLElement[];
}

let select: (id:number)=>void;
export function renderBookOptions(): void {
  const sel=el<HTMLInputElement>('tributeBook');
  const lit=litBookIds(tributeState.messages);
  if(lit[Number(sel.value)])sel.value='';
  select=picker(el('bookPicker'),'献灯作品','灯火替你挑（随机一本）',Number(sel.value),id=>{
    sel.value=id?String(id):'';
    sel.dispatchEvent(new Event('change'));
  },lit);
  el('bookPicker').querySelector('button')!.disabled=tributeState.messages.length>=MAX_MSG;
}

export function updateBookHint(): void {
  const sel = el<HTMLInputElement>('tributeBook');
  const id = Number(sel.value || 0);
  select(id);
  el<HTMLTextAreaElement>('tributeText').placeholder=byId[id]?promptFor(byId[id]):'谢谢你写过那些夜晚。';
  let label = '';
  if (byId[id]) label = '留给《' + byId[id].zh + '》· 第 ' + id + ' 盏';
  el('bookPickHint').textContent = label;
  tributeState.dots.forEach((dot, i) => {
    const w = WORKS[i];
    dot.classList.toggle('is-picked', !!w && w.id === id);
  });
}

export function renderLampWall(): void {
  const litMap = litBookIds(tributeState.messages);
  let lit = 0;
  tributeState.dots.forEach((dot, i) => {
    const w = WORKS[i];
    if (!w) return;
    const on = !!litMap[w.id];
    if (on) lit++;
    dot.classList.toggle('is-lit', on);
    dot.classList.toggle('is-dim', !on);
    dot.tabIndex = i === 0 ? 0 : -1;
    dot.setAttribute('aria-label', '第 ' + (i + 1) + ' 盏 · 《' + w.zh + '》' + w.year + ' 年，' + (on ? '已点亮，点按翻开这本书' : '未点亮，点按把这盏灯留给它'));

  });
  el('lampCount').textContent = lit + ' / ' + MAX_MSG + ' 盏已点亮';
  el('lampGrid').setAttribute('aria-label', '106 盏灯组成的灯墙，对应 106 部著作，已点亮 ' + lit + ' 盏');
  updateBookHint();
}
