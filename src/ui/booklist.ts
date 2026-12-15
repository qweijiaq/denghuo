import { el, q, qa, closest, esc } from '../lib/dom';
import { storage } from '../lib/storage';
import { readIds, wantIds, saveMyShelf, clearMarks, notifyMarksChanged } from '../lib/marks';
import { WORKS } from '../data/works';
import { SERIES, SERIES_ORDER } from '../data/series';
import type { SeriesKey } from '../lib/types';
import { openWork } from './dialog';

let blTab: 'read' | 'want' = 'read';
let pendingBlClear: { btn: HTMLButtonElement; timer: number } | null = null;

export function resetBlClear(): void {
  if (!pendingBlClear) return;
  clearTimeout(pendingBlClear.timer);
  const b = pendingBlClear.btn;
  b.classList.remove('is-confirming');
  b.textContent = '清空书单';
  pendingBlClear = null;
}

export function renderMyShelf(): void {
  const readCount = readIds.size;
  const wantCount = wantIds.size;
  const total = WORKS.length;
  el('finished').hidden = readCount !== total;
  const pct = Math.round((readCount / total) * 100);
  el('blReadNum').textContent = String(readCount);
  el('blWantNum').textContent = String(wantCount);
  el('blRemainNum').textContent = String(total - readCount);
  el('blPercent').textContent = pct + '%';
  el('blBar').style.width = ((readCount / total) * 100).toFixed(1) + '%';
  const prog = el('blProgress');
  prog.setAttribute('aria-valuenow', String(readCount));
  prog.setAttribute('aria-valuetext', '已读 ' + readCount + ' 部，共 ' + total + ' 部，' + pct + '%');
  el('blTabReadN').textContent = String(readCount);
  el('blTabWantN').textContent = String(wantCount);
  qa<HTMLButtonElement>('.bl-tab').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.bl === blTab)));

  const badge = el('navReadCount');
  badge.hidden = readCount === 0;
  badge.textContent = String(readCount);

  const ids = blTab === 'read' ? readIds : wantIds;
  const groups = SERIES_ORDER
    .filter((k): k is SeriesKey => k !== 'all')
    .map((k) => ({ key: k, items: WORKS.filter((w) => w.series === k && ids.has(w.id)) }))
    .filter((g) => g.items.length);
  const hasAny = ids.size > 0;
  el('blList').innerHTML = groups.map((g) => {
    const name = g.key === 'standalone' ? '独立作品' : SERIES[g.key].name;
    return '<div class="bl-group"><div class="bl-group-head"><h3 class="bl-group-name">' + esc(name) + '</h3><span class="bl-group-n">' + g.items.length + ' 部</span></div>' +
      '<div class="bl-items">' + g.items.map((w) => '<button class="bl-item" type="button" data-work="' + w.id + '">' + esc(w.zh) + '<span class="bl-item-year">' + w.year + '</span></button>').join('') + '</div></div>';
  }).join('');
  el('blList').hidden = !hasAny;
  el('blEmpty').hidden = hasAny;
  if (!hasAny) {
    el('blEmptyText').textContent = blTab === 'read'
      ? '还没有标记读完的书。打开任意一张作品卡，点一下“读过”，它就会出现在这里。'
      : '还没有想读的书。打开任意一张作品卡，点一下“想读”，先把它记在这里。';
  }
  const marked = readCount + wantCount;
  const clear = el<HTMLButtonElement>('blClear');
  clear.hidden = marked === 0;
  if (marked === 0) resetBlClear();
  el('blNote').textContent = !storage.ok
    ? '这个浏览器无法保存书单（可能开启了隐私模式），你这次的标记只会保留到关闭页面为止。'
    : '清除浏览器数据前，请先在「备份与恢复」里下载私人档案。';
}

export function bindMyShelf(): void {
  const tabsEl = q('.bl-tabs');
  if (tabsEl) {
    tabsEl.addEventListener('click', (e) => {
      const b = closest<HTMLButtonElement>(e.target, '.bl-tab');
      if (!b) return;
      blTab = b.dataset.bl === 'want' ? 'want' : 'read';
      resetBlClear();
      renderMyShelf();
    });
  }
  el('blList').addEventListener('click', (e) => {
    const b = closest<HTMLButtonElement>(e.target, '.bl-item');
    if (!b) return;
    openWork(Number(b.dataset.work), b);
  });
  const clear = el<HTMLButtonElement>('blClear');
  clear.addEventListener('click', () => {
    if (pendingBlClear && pendingBlClear.btn === clear) {
      clearMarks();
      saveMyShelf();
      resetBlClear();
      notifyMarksChanged();
      el('blTabRead').focus({ preventScroll: true });
      return;
    }
    resetBlClear();
    const marked = readIds.size + wantIds.size;
    clear.classList.add('is-confirming');
    clear.textContent = '再点一次，清空全部 ' + marked + ' 部';
    pendingBlClear = { btn: clear, timer: window.setTimeout(resetBlClear, 3500) };
  });
  clear.addEventListener('blur', () => resetBlClear());
  document.addEventListener('pointerdown', (e) => {
    if (pendingBlClear && !pendingBlClear.btn.contains(e.target as Node)) resetBlClear();
  }, true);
}
