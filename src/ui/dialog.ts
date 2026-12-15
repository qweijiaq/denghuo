import type { Work } from '../lib/types';
import { el, q, qa, closest, esc, pad3, svgIcon } from '../lib/dom';
import { WORKS, byId } from '../data/works';
import { emblemOf, seriesList, seriesName, seriesPos } from '../data/series';
import { FORMS, clothOf } from '../data/forms';
import { awardsOf } from '../data/awards';
import { EXTRA } from '../data/extra';
import { readIds, wantIds, applyMark } from '../lib/marks';

import { remember, showPage } from './pages';
import { keepsakes } from './keepsakes';
import { scenes } from '../data/scenes';
import { bookEchoes } from './tribute/echoes';
import { tributeState } from './tribute/wall';
const dialog = el<HTMLElement>('workDialog');
let dialogId: number | null = null;


function extraHTML(w: Work): string {
  const ex = EXTRA[w.id];
  if (!ex) return '';
  let out = '';
  if (ex.background) {
    out += '<div class="wd-extra"><span class="wd-label">创作背景</span><p class="wd-extra-text">' + esc(ex.background) + '</p></div>';
  }
  if (ex.screen && ex.screen.length) {
    out += '<div class="wd-extra"><span class="wd-label">影视改编</span><ul class="wd-screen">' +
      ex.screen.map((s) => '<li>' + esc(s) + '</li>').join('') + '</ul></div>';
  }
  return out;
}

function relatedHTML(w: Work): string {
  let label: string;
  let items: Work[];
  if (w.series !== 'standalone') {
    const all = seriesList(w.series);
    label = '同一系列 · 共 ' + all.length + ' 部';
    items = all.filter((x) => x.id !== w.id);
  } else {
    label = '同年出版';
    items = WORKS.filter((x) => x.year === w.year && x.id !== w.id);
  }
  if (!items.length) return '';
  return '<div class="wd-related"><span class="wd-label">' + esc(label) + '</span><div class="wd-rel-list">' +
    items.map((x) => '<button class="rel-chip" type="button" data-work="' + x.id + '">' + esc(x.zh) + '<span class="rel-year">' + x.year + '</span></button>').join('') +
    '</div></div>';
}

export function renderDialog(id: number, focusMode?: 'title' | 'prev' | 'next'): boolean {
  const w = byId[id];
  if (!w) return false;
  dialogId = id;
  const wdBody = el('wdBody');
  const idx = WORKS.findIndex((x) => x.id === id);
  const prev = WORKS[idx - 1];
  const next = WORKS[idx + 1];
  const em = emblemOf(w);
  const cfs = Math.max(12, Math.min(24, Math.floor((118 / (w.zh.length * 1.08)) * 10) / 10));
  el('wdBarLabel').textContent = '作品卡 · ' + pad3(idx + 1) + ' / ' + WORKS.length;
  const awards = awardsOf(w);
  const scene = scenes[id];
  const message = tributeState.messages.find(m=>m.bookId===id);
  wdBody.innerHTML = (scene ? '<img class="work-art" src="./art/'+id+'.webp" alt="'+scene+'">' : '') + '<div class="wd-grid">' +
    '<div class="wd-cover" aria-hidden="true" style="--cloth:' + clothOf(w) + (em ? ';--accent:' + em.accent : '') + '">' +
      (em ? '<span class="wd-cover-emblem">' + em.ch + '</span>' : '<span class="wd-cover-emblem is-none"></span>') +
      '<span class="wd-cover-title" style="font-size:' + cfs + 'px">' + esc(w.zh) + '</span>' +
      '<span class="wd-cover-year">' + w.year + '</span>' +
    '</div>' +
    '<div class="wd-info">' +
      '<p class="wd-kicker">' + w.year + ' · ' + esc(seriesName(w)) + (w.series==='standalone'?'':' 第 '+seriesPos(w)+' 部')+' · ' + esc(FORMS[w.form]) + '</p>' +
      '<h2 class="wd-title" id="wdTitle" tabindex="-1">' + esc(w.zh) + '</h2>' +
      '<p class="wd-ja" lang="ja">' + esc(w.ja) + '</p>' +
      (w.note ? '<p class="wd-alt">'+esc(w.note)+'</p>' : '')+
      (awards.length ? '<p class="wd-alt wd-awards">获奖与榜单：' + esc(awards.map((a) => a.note).join('；')) + '</p>' : '') +
      (w.alt ? '<p class="wd-alt">' + esc(w.alt) + '</p>' : '') +
      '<div class="wd-teaser"><span class="wd-label">谜面</span><p class="wd-teaser-text">' + esc(w.teaser) + '</p></div>' +
      '<div class="wd-marks">' +
        '<button class="wd-mark-link share-work" type="button">复制作品链接</button>'+
        '<button class="wd-mark" type="button" data-mark="read" aria-pressed="' + readIds.has(w.id) + '">' + svgIcon('i-check') + '<span>读过</span></button>' +
        '<button class="wd-mark" type="button" data-mark="want" aria-pressed="' + wantIds.has(w.id) + '">' + svgIcon('i-book') + '<span>想读</span></button>' +
        '<p class="wd-mark-status" id="wdMarkStatus" role="status" aria-live="polite"></p>' +
      '</div>' +
      '<section id="echoes"></section>'+
      (message ? '<p class="my-note">我留下的话　'+esc(message.text)+'</p>' : '') +
      '<a class="for-book" href="#tribute/'+id+'">'+svgIcon('i-flame')+(message?'查看我的灯':'为这本书留一盏灯')+'</a>'+
      '<div id="keepsakes" class="desk"></div><div id="surprise" class="desk"></div>'+
      extraHTML(w) +
      relatedHTML(w) +
      '<div class="wd-nav">' +
        '<button class="wd-step" type="button" data-step="-1"' + (prev ? '' : ' disabled') + '>' + svgIcon('i-arrow-left') + '上一部</button>' +
        '<span class="wd-pos">' + pad3(idx + 1) + ' / ' + WORKS.length + '</span>' +
        '<button class="wd-step" type="button" data-step="1"' + (next ? '' : ' disabled') + '>下一部' + svgIcon('i-arrow-right') + '</button>' +
      '</div>' +
    '</div>' +
  '</div>';
  keepsakes(id);
  bookEchoes(w);
  wdBody.scrollTop = 0;
  if (focusMode === 'title') {
    const h = q<HTMLElement>('#wdTitle', wdBody);
    if (h) h.focus({ preventScroll: true });
  } else if (focusMode === 'prev' || focusMode === 'next') {
    const steps = qa<HTMLButtonElement>('.wd-step', wdBody);
    let want = focusMode === 'prev' ? steps[0] : steps[1];
    if (want && want.disabled) want = steps.filter((b) => !b.disabled)[0];
    (want || el('wdClose')).focus({ preventScroll: true });
  }
  return true;
}

export function openWork(id: number, opener?: HTMLElement | null): void {
  if (!byId[id]) return;
  remember(opener || document.activeElement as HTMLElement);
  history.pushState({fromBookshop:true},'','#work/'+id);
  showPage();
}

function turn(id:number, focus:'prev'|'next'|'title'){
  history.replaceState(history.state,'','#work/'+id);
  renderDialog(id,focus);
  document.title=byId[id].zh+' · 灯火';
  window.scrollTo({top:0,behavior:'instant'});
}

function closeDialog(){
  if(history.state?.fromBookshop)history.back();
  else location.hash='shelf';
}

export function syncDialogMarks(): void {
  if (dialog.hidden || !dialogId) return;
  qa<HTMLButtonElement>('#wdBody .wd-mark').forEach((b) => {
    const on = b.dataset.mark === 'read' ? readIds.has(dialogId as number) : wantIds.has(dialogId as number);
    b.setAttribute('aria-pressed', String(on));
  });
}

export function bindDialog(): void {
  el('wdClose').addEventListener('click', closeDialog);

  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) {
      closeDialog();
      return;
    }
    const share=closest<HTMLButtonElement>(e.target,'.share-work');
    if(share&&dialogId){
      const url=location.origin+(import.meta.env.DEV?'/#work/':'/books/')+dialogId;
      const status=el('wdMarkStatus');
      void navigator.clipboard?.writeText(url).then(()=>status.textContent='链接已复制').catch(()=>status.textContent=url);
      if(!navigator.clipboard)status.textContent=url;
      return;
    }
    const step = closest<HTMLButtonElement>(e.target, '.wd-step');
    if (step) {
      if (step.disabled) return;
      const cur = WORKS.findIndex((x) => x.id === dialogId);
      const d = Number(step.dataset.step);
      const target = WORKS[cur + d];
      if (target) turn(target.id, d < 0 ? 'prev' : 'next');
      return;
    }
    const rel = closest<HTMLButtonElement>(e.target, '.rel-chip');
    if (rel) {
      turn(Number(rel.dataset.work), 'title');
      return;
    }
    const markBtn = closest<HTMLButtonElement>(e.target, '.wd-mark');
    if (markBtn && dialogId) {
      const kind = markBtn.dataset.mark || 'read';
      const on = markBtn.getAttribute('aria-pressed') !== 'true';
      const msg = applyMark(dialogId, kind, on);
      const st = q('#wdMarkStatus');
      if (st) st.textContent = msg;
    }
  });
}
