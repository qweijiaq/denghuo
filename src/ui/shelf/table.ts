import type { ShelfState } from '../../lib/filter';
import type { Work } from '../../lib/types';
import { esc } from '../../lib/dom';
import { SERIES } from '../../data/series';
import { FORMS } from '../../data/forms';
import { awardShortOf } from '../../lib/filter';

export function tableHeadHTML(dir: ShelfState['sort']): string {
  const label = dir === 'asc' ? '正序' : '倒序';
  return '<tr>' +
    '<th scope="col" class="wt-c-year" aria-sort="' + (dir === 'asc' ? 'ascending' : 'descending') + '">' +
      '<button class="wt-sort" type="button" data-sort="toggle" aria-label="按出版年份排序，当前' + label + '，点按切换">年份<svg class="od-icon" aria-hidden="true"><use href="#i-caret"/></svg></button></th>' +
    '<th scope="col">书名 / 日文原名</th>' +
    '<th scope="col" class="wt-c-series">系列</th>' +
    '<th scope="col" class="wt-c-form">体裁</th>' +
    '<th scope="col">奖项与榜单</th></tr>';
}

export function tableRowsHTML(list: Work[], state: ShelfState): string {
  const rows = list.slice();
  if (state.sort === 'desc') rows.reverse();
  return rows.map((w) => {
    const aws = awardShortOf(w);
    return '<tr data-work="' + w.id + '">' +
      '<td class="wt-year">' + w.year + '</td>' +
      '<td><button class="wt-title" type="button" data-work="' + w.id + '"><span class="wt-zh">' + esc(w.zh) + (w.note ? ' <span class="wt-tag">' + esc(w.note) + '</span>' : '') + '</span><span class="wt-ja" lang="ja">' + esc(w.ja) + '</span></button></td>' +
      '<td class="wt-series">' + esc(w.series === 'standalone' ? '独立作品' : SERIES[w.series].chip) + '</td>' +
      '<td>' + esc(FORMS[w.form]) + '</td>' +
      '<td>' + (aws.length ? '<span class="wt-awards">' + aws.map((t) => '<span class="wt-award">' + esc(t) + '</span>').join('') + '</span>' : '<span class="wt-none">—</span>') + '</td>' +
    '</tr>';
  }).join('');
}
