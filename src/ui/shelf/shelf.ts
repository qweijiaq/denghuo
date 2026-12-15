import { scenes } from '../../data/scenes';
import { showPage } from '../pages';
import type { Work } from '../../lib/types';
import { createShelfState, filteredWorks, DECADES } from '../../lib/filter';
import { el, q, qa, closest, esc } from '../../lib/dom';
import { readIds, wantIds } from '../../lib/marks';
import { WORKS } from '../../data/works';
import { SERIES, SERIES_ORDER, emblemOf, seriesList, seriesName } from '../../data/series';
import { FORMS, FORM_ORDER, clothOf } from '../../data/forms';
import { AWARDS } from '../../data/awards';
import { openWork } from '../dialog';
import { bindRoving } from '../roving';
import { tableHeadHTML, tableRowsHTML } from './table';

export const shelfState = createShelfState();

function spineHeight(w: Work): number {
  const len = w.zh.length;
  const extra = len >= 8 ? 24 : (len >= 6 ? 12 : 0);
  return 150 + extra + ((w.id * 7) % 4) * 6;
}

function spineFs(w: Work, h: number): number {
  return Math.min(15, Math.floor(((h - 58) / (w.zh.length * 1.05)) * 10) / 10);
}

function spineNode(w: Work, i: number): HTMLElement {
  const h = spineHeight(w);
  const fs = spineFs(w, h);
  const em = emblemOf(w);
  const cell = document.createElement('div');
  cell.className = 'spine-cell';
  cell.setAttribute('role', 'listitem');
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'spine';
  btn.tabIndex = i === 0 ? 0 : -1;
  btn.dataset.work = String(w.id);
  if (readIds.has(w.id)) btn.classList.add('is-read');
  if (wantIds.has(w.id)) btn.classList.add('is-want');
  const stateTxt = readIds.has(w.id) ? '，已读' : (wantIds.has(w.id) ? '，想读' : '');
  btn.setAttribute('aria-label', '《' + w.zh + '》' + w.year + ' 年，' + (w.series === 'standalone' ? '' : seriesName(w) + '，') + FORMS[w.form] + stateTxt);
  btn.style.setProperty('--cloth', clothOf(w));
  btn.style.setProperty('--h', h + 'px');
  btn.style.setProperty('--tfs', fs + 'px');
  const emblem = document.createElement('span');
  emblem.className = 'spine-emblem' + (em ? '' : ' is-none');
  emblem.setAttribute('aria-hidden', 'true');
  if (em) {
    emblem.textContent = em.ch;
    btn.style.setProperty('--accent', em.accent);
  }
  const title = document.createElement('span');
  title.className = 'spine-title';
  title.textContent = w.zh;
  const year = document.createElement('span');
  year.className = 'spine-year';
  year.setAttribute('aria-hidden', 'true');
  year.textContent = String(w.year);
  const mark = document.createElement('span');
  mark.className = 'spine-mark';
  mark.setAttribute('aria-hidden', 'true');
  btn.append(emblem, title, year, mark);
  cell.appendChild(btn);
  return cell;
}

function chip(label: string, attr: string, key: string, n: number, active: boolean): string {
  return '<button class="chip" type="button" data-' + attr + '="' + key + '" aria-pressed="' + active + '">' + esc(label) + '<span class="chip-n">' + n + '</span></button>';
}

export function buildChips(): void {
  el('seriesChips').innerHTML = SERIES_ORDER.map((k) => {
    const n = k === 'all' ? WORKS.length : seriesList(k).length;
    return chip(k === 'all' ? '全部' : SERIES[k].chip, 'series', k, n, k === 'all');
  }).join('');
  el('formChips').innerHTML = FORM_ORDER.map((k) => {
    const n = k === 'all' ? WORKS.length : WORKS.filter((w) => w.form === k).length;
    return chip(k === 'all' ? '全部' : FORMS[k], 'form', k, n, k === 'all');
  }).join('');
  el('awardChips').innerHTML = chip('全部', 'award', 'all', WORKS.length, true) + AWARDS.map((a) => chip(a.chip, 'award', a.key, Object.keys(a.items).length, false)).join('');
  el('decadeChips').innerHTML = DECADES.map((d) => {
    const n = d.key === 'all' ? WORKS.length : WORKS.filter((w) => Math.floor(w.year / 10) * 10 === Number(d.key)).length;
    return chip(d.label, 'decade', d.key, n, d.key === 'all');
  }).join('');
}

export function renderShelf(): void {
  const list = filteredWorks(shelfState);
  const total = WORKS.length;
  const has = list.length > 0;
  const wallMode = shelfState.view === 'wall';
  const wall = el('shelfWall');
  const frag = document.createDocumentFragment();
  list.forEach((w, i) => frag.appendChild(spineNode(w, i)));
  wall.textContent = '';
  wall.appendChild(frag);
  wall.hidden = !has || !wallMode;
  const gallery = el('galleryGrid');
  gallery.hidden = !has || shelfState.view !== 'gallery';
  if (!gallery.hidden) {
    gallery.innerHTML = list.map(w =>
      '<button data-story="'+w.id+'" data-work="'+w.id+'">'+
      '<img loading="lazy" decoding="async" src="./'+(import.meta.env.DEV?'art':'thumb')+'/'+w.id+'.webp" alt="'+esc(scenes[w.id])+'">'+
      '<span><strong>'+esc(w.zh)+'</strong><small>'+w.year+
      (readIds.has(w.id)?' · 读过':wantIds.has(w.id)?' · 想读':'')+'</small></span></button>'
    ).join('');
  }
  el('shelfTableWrap').hidden = !has || shelfState.view !== 'table';
  el('shelf').querySelector<HTMLElement>('.legend')!.hidden = !wallMode;
  el('shelfEmpty').hidden = has;
  if (has && shelfState.view === 'table') {
    const head = q('#shelfTable thead');
    const body = q('#shelfTable tbody');
    if (head) head.innerHTML = tableHeadHTML(shelfState.sort);
    if (body) body.innerHTML = tableRowsHTML(list, shelfState);
  }

  let txt: string;
  if (!has) {
    txt = shelfState.yearOnly !== null ? shelfState.yearOnly + ' 年没有新书出版' : '没有符合条件的作品 · 全部 ' + total + ' 部';
    el('shelfEmptyText').textContent = shelfState.yearOnly !== null
      ? shelfState.yearOnly + ' 年没有新书出版。回到年表换一年，或者清除筛选，看看全部 ' + total + ' 部。'
      : '没有找到同时符合这些条件的作品。试着换一个关键词，或者把筛选放宽一些。';
  } else if (shelfState.yearOnly !== null) {
    txt = '只看 ' + shelfState.yearOnly + ' 年 · 共 ' + list.length + ' 部';
  } else if (list.length === total) {
    txt = '正在陈列全部 ' + total + ' 部 · 1985—2026';
  } else {
    txt = '正在陈列 ' + list.length + ' 部 / 全部 ' + total + ' 部 · ' + list[0].year + '—' + list[list.length - 1].year;
  }
  el('shelfCount').textContent = txt;

  qa<HTMLButtonElement>('#seriesChips .chip').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.series === shelfState.series)));
  qa<HTMLButtonElement>('#formChips .chip').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.form === shelfState.form)));
  qa<HTMLButtonElement>('#awardChips .chip').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.award === shelfState.award)));
  qa<HTMLButtonElement>('#decadeChips .chip').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.decade === shelfState.decade)));
  qa<HTMLButtonElement>('.view-toggle button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.view === shelfState.view)));
  el('novelSwitch').setAttribute('aria-checked', String(shelfState.novelOnly));
  el('searchClear').hidden = el<HTMLInputElement>('shelfSearch').value.length === 0;
  const yc = el('yearClear');
  yc.hidden = shelfState.yearOnly === null;
  if (shelfState.yearOnly !== null) yc.textContent = '取消只看 ' + shelfState.yearOnly + ' 年';
  el<HTMLButtonElement>('randomPick').disabled = !has;
}

export function resetShelfFilters(): void {
  shelfState.series = 'all';
  shelfState.form = 'all';
  shelfState.award = 'all';
  shelfState.decade = 'all';
  shelfState.q = '';
  shelfState.novelOnly = false;
  shelfState.yearOnly = null;
  el<HTMLInputElement>('shelfSearch').value = '';
}

export function showSeriesOnShelf(key: string): void {
  resetShelfFilters();
  shelfState.series = key as typeof shelfState.series;
  renderShelf();
  history.pushState(null,'','#shelf');
  showPage();
  if(el('filterPanel').hidden)el('filters').click();
  const pick = q<HTMLButtonElement>('#seriesChips .chip[data-series="' + key + '"]');
  if (pick) pick.focus({ preventScroll: true });
}

export function bindShelf(): void {
  el('seriesChips').addEventListener('click', (e) => {
    const b = closest<HTMLButtonElement>(e.target, '.chip');
    if (!b) return;
    shelfState.series = b.dataset.series as typeof shelfState.series;
    shelfState.yearOnly = null;
    renderShelf();
  });
  el('formChips').addEventListener('click', (e) => {
    const b = closest<HTMLButtonElement>(e.target, '.chip');
    if (!b) return;
    shelfState.form = b.dataset.form as typeof shelfState.form;
    if (shelfState.form === 'essay' && shelfState.novelOnly) shelfState.novelOnly = false;
    shelfState.yearOnly = null;
    renderShelf();
  });
  el('awardChips').addEventListener('click', (e) => {
    const b = closest<HTMLButtonElement>(e.target, '.chip');
    if (!b) return;
    shelfState.award = b.dataset.award || 'all';
    shelfState.yearOnly = null;
    renderShelf();
  });
  el('decadeChips').addEventListener('click', (e) => {
    const b = closest<HTMLButtonElement>(e.target, '.chip');
    if (!b) return;
    shelfState.decade = b.dataset.decade || 'all';
    shelfState.yearOnly = null;
    renderShelf();
  });
  el('novelSwitch').addEventListener('click', () => {
    shelfState.novelOnly = !shelfState.novelOnly;
    if (shelfState.novelOnly && shelfState.form === 'essay') shelfState.form = 'all';
    shelfState.yearOnly = null;
    renderShelf();
  });
  const input = el<HTMLInputElement>('shelfSearch');
  input.addEventListener('input', () => {
    shelfState.q = input.value;
    shelfState.yearOnly = null;
    renderShelf();
  });
  el('searchClear').addEventListener('click', () => {
    input.value = '';
    shelfState.q = '';
    shelfState.yearOnly = null;
    renderShelf();
    input.focus();
  });
  el('shelfReset').addEventListener('click', () => {
    resetShelfFilters();
    renderShelf();
    input.focus();
  });
  el('yearClear').addEventListener('click', () => {
    shelfState.yearOnly = null;
    renderShelf();
    input.focus();
  });
  el('viewToggle').addEventListener('click', (e) => {
    const b = closest<HTMLButtonElement>(e.target, 'button[data-view]');
    if (!b) return;
    shelfState.view = b.dataset.view as typeof shelfState.view;
    history.replaceState(history.state,'',shelfState.view==='gallery'?'#gallery':'#shelf');
    renderShelf();
  });
  el('randomPick').addEventListener('click', (e) => {
    let list = filteredWorks(shelfState);
    if (!list.length) list = WORKS;
    const w = list[Math.floor(Math.random() * list.length)];
    openWork(w.id, e.currentTarget as HTMLElement);
  });
  el('shelfWall').addEventListener('click', (e) => {
    const b = closest<HTMLButtonElement>(e.target, '.spine');
    if (!b) return;
    openWork(Number(b.dataset.work), b);
  });
  bindRoving(el('shelfWall'), '.spine', (items) => {
    const top = (items[0].parentElement as HTMLElement).offsetTop;
    let n = 0;
    for (const item of items) {
      if (Math.abs((item.parentElement as HTMLElement).offsetTop - top) > 2) break;
      n++;
    }
    return Math.max(1, n);
  });
  el('shelfTable').addEventListener('click', (e) => {
    const sortBtn = closest<HTMLButtonElement>(e.target, '.wt-sort');
    if (sortBtn) {
      shelfState.sort = shelfState.sort === 'asc' ? 'desc' : 'asc';
      renderShelf();
      const again = q<HTMLButtonElement>('#shelfTable .wt-sort');
      if (again) again.focus({ preventScroll: true });
      return;
    }
    const titleBtn = closest<HTMLButtonElement>(e.target, '.wt-title');
    if (titleBtn) openWork(Number(titleBtn.dataset.work), titleBtn);
  });
}
