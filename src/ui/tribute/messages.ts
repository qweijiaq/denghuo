import { el, esc, svgIcon } from '../../lib/dom';
import { byId } from '../../data/works';
import { MAX_MSG, MAX_TEXT, MAX_NAME, fmtDate } from '../../lib/tribute-store';
import { tributeState, renderBookOptions, renderLampWall } from './wall';

export function renderMessages(newId?: string): void {
  const { messages } = tributeState;
  const list = el('tributeList');
  list.innerHTML = messages.map((m) => {
    const dt = fmtDate(m.at);
    const bw = m.bookId ? byId[m.bookId] : null;
    const bookBtn = bw
      ? '<button class="ti-book" type="button" data-work="' + bw.id + '">' + svgIcon('i-book') + '<span>《' + esc(bw.zh) + '》</span></button>'
      : '';
    return '<article class="tribute-item' + (m.id === newId ? ' is-new' : '') + '" data-id="' + esc(m.id) + '">' +
      '<div class="ti-head"><span class="ti-lamp" aria-hidden="true"></span><span class="ti-name">' + esc(m.name) + '</span>' +
      (dt ? '<time class="ti-date" datetime="' + esc(m.at) + '">' + dt + '</time>' : '') + '</div>' +
      '<p class="ti-text">' + esc(m.text) + '</p>' +
      '<div class="ti-foot">' + bookBtn + (m.receipt?'<button class="withdraw" type="button">撤回投稿</button>':'') + '<button class="extinguish" type="button" aria-label="熄灭这盏灯">' + svgIcon('i-off') + '<span>熄灭</span></button></div>' +
    '</article>';
  }).join('');
  const none = messages.length === 0;
  list.hidden = none;
  el('tributeEmpty').hidden = !none;
  el('readersCount').textContent = '共 ' + messages.length + ' 盏 · 只有你能看到';
  renderBookOptions();
  renderLampWall();
  updateFormCap();
}

export function updateFormCap(): void {
  const full = tributeState.messages.length >= MAX_MSG;
  el<HTMLButtonElement>('tributeSubmit').disabled = full;
  el<HTMLTextAreaElement>('tributeText').disabled = full;
  el<HTMLInputElement>('tributeName').disabled = full;
  const sel = el<HTMLInputElement>('tributeBook');
  if (sel) sel.disabled = full;
  el('tributeSubmitLabel').textContent = full ? '106 盏灯已全部点亮' : '点亮一盏灯';
}

export function updateCounters(): void {
  el('textCounter').textContent = Math.min(el<HTMLTextAreaElement>('tributeText').value.length, MAX_TEXT) + ' / ' + MAX_TEXT;
  el('nameCounter').textContent = el<HTMLInputElement>('tributeName').value.length + ' / ' + MAX_NAME;
}

export function setTextError(msg: string): void {
  const ta = el<HTMLTextAreaElement>('tributeText');
  const err = el('textError');
  if (msg) {
    err.textContent = msg;
    err.hidden = false;
    ta.setAttribute('aria-invalid', 'true');
  } else {
    err.textContent = '';
    err.hidden = true;
    ta.removeAttribute('aria-invalid');
  }
}
