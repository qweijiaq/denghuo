import type { TributeMessage } from '../../lib/types';
import { el, closest } from '../../lib/dom';
import { WORKS, byId } from '../../data/works';
import { storage } from '../../lib/storage';
import {
  MAX_MSG, MAX_TEXT, MAX_NAME, loadMessages, saveMessages, assignMissingBooks, litBookIds,
} from '../../lib/tribute-store';
import {loadCity} from './city';
import { openWork } from '../dialog';
import { bindRoving } from '../roving';
import { tributeState, buildLampWall, updateBookHint } from './wall';
import { renderMessages, updateCounters, setTextError } from './messages';

let pendingOff: { btn: HTMLButtonElement; timer: number } | null = null;

function cancelPendingOff(): void {
  if (!pendingOff) return;
  clearTimeout(pendingOff.timer);
  const b = pendingOff.btn;
  b.classList.remove('is-confirming');
  const label = b.querySelector('span');
  if (label) label.textContent = '熄灭';
  b.setAttribute('aria-label', '熄灭这盏灯');
  pendingOff = null;
}

export function bindTribute(): void {
  const form = el<HTMLFormElement>('tributeForm');
  const ta = el<HTMLTextAreaElement>('tributeText');
  const nameInp = el<HTMLInputElement>('tributeName');
  const status = el('formStatus');

  ta.addEventListener('input', () => {
    updateCounters();
    if (!el('textError').hidden) setTextError('');
  });
  nameInp.addEventListener('input', updateCounters);

  const share=el('share');
  function consent(on:boolean){
    share.setAttribute('aria-checked',String(on));
    el('consent').hidden=!on;
    el('tributeSubmitLabel').textContent=on?'点灯并提交审核':'点亮一盏灯';
  }
  share.onclick=()=>consent(share.getAttribute('aria-checked')!=='true');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const messages = tributeState.messages;
    if (messages.length >= MAX_MSG) return;
    const text = ta.value.trim().slice(0, MAX_TEXT);
    if (!text) {
      setTextError('写点什么吧，哪怕只是一句“谢谢”。');
      status.textContent = '';
      ta.focus();
      return;
    }
    setTextError('');
    const name = nameInp.value.replace(/\s+/g, ' ').trim().slice(0, MAX_NAME) || '一位读者';
    const lit = litBookIds(messages);
    const bookSel = el<HTMLInputElement>('tributeBook');
    let bookId = Number(bookSel.value || 0);
    if (!byId[bookId] || lit[bookId]) {
      const free = WORKS.filter((w) => !lit[w.id]);
      if (!free.length) return;
      bookId = free[Math.floor(Math.random() * free.length)].id;
    }
    const msg: TributeMessage = {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      name,
      text,
      at: new Date().toISOString(),
      bookId,
    };
    const publish=share.getAttribute('aria-checked')==='true';
    if(publish){
      form.inert=true;
      el('lampGrid').inert=true;
      el('tributeList').inert=true;
      status.textContent='正在提交…';
      try{
        const response=await fetch('./api/lamps',{method:'POST',headers:{'Content-Type':'application/json'},
          body:JSON.stringify({bookId,name,text,consent:true}),signal:AbortSignal.timeout(8000)});
        if(response.status!==202){
          status.textContent=response.status===409?'刚刚提交过相同留言，请勿重复投稿。':response.status===422?'请移除链接或特殊控制字符。':response.status===429?'请稍后再试。':'投稿未成功。可以关闭投稿开关，只在本机保存。';
          return;
        }
        msg.receipt=(await response.json()).receipt;
        consent(false);
      }catch{
        status.textContent='暂时无法确认投稿结果，原文已保留。';return;
      }finally{form.inert=false;el('lampGrid').inert=false;el('tributeList').inert=false}
    }
    messages.unshift(msg);
    const saved = saveMessages(messages);
    if (!storage.ok) el('storageNote').hidden = false;
    renderMessages(msg.id);
    ta.value = '';
    updateCounters();
    el('lampHint').textContent = '';
    const bookName = byId[bookId].zh;
    status.textContent = saved
      ? '《' + bookName + '》前的灯亮了。谢谢你留下的话。'
      : '《' + bookName + '》前的灯亮了——不过这个浏览器没能把它保存下来。';
    if(publish)status.textContent+=' 投稿已送审，通过后公开。';
    if (tributeState.messages.length < MAX_MSG) ta.focus();
  });

  el('tributeBook').addEventListener('change', () => {
    el('lampHint').textContent = '';
    updateBookHint();
  });
  el('lampGrid').addEventListener('click', (e) => {
    const dot = closest<HTMLButtonElement>(e.target, '.lamp-dot');
    if (!dot) return;
    const i = tributeState.dots.indexOf(dot);
    const w = WORKS[i];
    if (!w) return;
    if (litBookIds(tributeState.messages)[w.id]) {
      openWork(w.id, dot);
      return;
    }
    if (tributeState.messages.length >= MAX_MSG) return;
    const sel = el<HTMLInputElement>('tributeBook');
    sel.value = String(w.id);
    updateBookHint();
    el('lampHint').textContent = '这盏灯会留给《' + w.zh + '》。写一句话，点亮它。';
    if (ta && !ta.disabled) ta.focus();
  });
  bindRoving(el('lampGrid'), '.lamp-dot', (items) => {
    const top = items[0].offsetTop;
    let n = 0;
    for (const item of items) {
      if (Math.abs(item.offsetTop - top) > 2) break;
      n++;
    }
    return Math.max(1, n);
  });

  el('tributeList').addEventListener('click', async (e) => {
    const undo=closest<HTMLButtonElement>(e.target,'.withdraw');
    if(undo){
      const message=tributeState.messages.find(m=>m.id===undo.closest<HTMLElement>('.tribute-item')?.dataset.id);
      if(!message?.receipt)return;
      if(undo.textContent!=='确认撤回'){
        undo.textContent='确认撤回';
        undo.onblur=()=>{if(!undo.disabled)undo.textContent='撤回投稿'};
        return;
      }
      undo.disabled=true;
      try{
        const r=await fetch('./api/withdraw',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({receipt:message.receipt}),signal:AbortSignal.timeout(8000)});
        if(!r.ok)throw Error();
        delete message.receipt;
        saveMessages(tributeState.messages);
        undo.replaceWith('已撤回，保留本机记录');
        void loadCity();
      }catch{undo.disabled=false;undo.textContent='失败，重新撤回'}
      return;
    }
    const bookBtn = closest<HTMLButtonElement>(e.target, '.ti-book');
    if (bookBtn) {
      openWork(Number(bookBtn.dataset.work), bookBtn);
      return;
    }
    const btn = closest<HTMLButtonElement>(e.target, '.extinguish');
    if (!btn) return;
    const item = closest<HTMLElement>(btn, '.tribute-item');
    const id = item && item.dataset.id;
    if (!id) return;
    if (pendingOff && pendingOff.btn === btn) {
      cancelPendingOff();
      tributeState.messages = tributeState.messages.filter((m) => m.id !== id);
      const saved = saveMessages(tributeState.messages);
      renderMessages();
      status.textContent = saved ? '那盏灯熄灭了，那本书空了出来。' : '那盏灯熄灭了（本次打开期间有效）。';
      return;
    }
    cancelPendingOff();
    btn.classList.add('is-confirming');
    const label = btn.querySelector('span');
    if (label) label.textContent = item?.querySelector('.withdraw')?'仅删除本机记录，将失去撤回凭证':'再点一次，熄灭';
    btn.setAttribute('aria-label', '再点一次，确认熄灭这盏灯');
    pendingOff = { btn, timer: window.setTimeout(cancelPendingOff, 3500) };
  });
  el('tributeList').addEventListener('focusout', (e) => {
    if (pendingOff && e.target === pendingOff.btn) cancelPendingOff();
  });
  document.addEventListener('pointerdown', (e) => {
    if (pendingOff && !pendingOff.btn.contains(e.target as Node)) cancelPendingOff();
  }, true);
}

export function initTribute(): void {
  buildLampWall();
  tributeState.messages = loadMessages();
  const assigned = assignMissingBooks(tributeState.messages);
  if (assigned && storage.ok) saveMessages(tributeState.messages);
  if (!storage.ok) el('storageNote').hidden = false;
  renderMessages();
  updateCounters();
  bindTribute();
}
