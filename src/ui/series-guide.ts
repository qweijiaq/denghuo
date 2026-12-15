import { el, closest, esc, svgIcon } from '../lib/dom';
import { readIds } from '../lib/marks';
import { SERIES, seriesList } from '../data/series';
import { SERIES_GUIDE } from '../data/series-guide';
import type { SeriesKey } from '../lib/types';
import { openWork } from './dialog';
import { showSeriesOnShelf } from './shelf/shelf';

function actionBtn(cls: string, attr: string, value: string | number, label: string): string {
  return '<button class="' + cls + '" type="button" data-' + attr + '="' + value + '">' + label + svgIcon('i-arrow-right') + '</button>';
}

export function renderSeriesGuide(): void {
  el('seriesGrid').innerHTML = SERIES_GUIDE.map((g) => {
    if (g.key === 'standalone') {
      const count = seriesList('standalone').length;
      return '<article class="sg-card">' +
        '<div class="sg-head"><span class="sg-emblem is-none" aria-hidden="true">独</span><h3 class="sg-name">独立作品</h3><span class="sg-count">' + count + ' 部</span></div>' +
        '<p class="sg-role">' + esc(g.role) + '</p>' +
        '<p class="sg-body">' + esc(g.body) + '</p>' +
        '<p class="sg-order"><b>怎么读</b> ' + esc(g.order) + '</p>' +
        '<div class="sg-actions">' + actionBtn('sg-btn', 'sg', 'standalone', '看全部 ' + count + ' 部') + '</div>' +
        '</article>';
    }
    const list = seriesList(g.key as SeriesKey);
    const s = SERIES[g.key as SeriesKey];
    const read = list.filter((w) => readIds.has(w.id)).length;
    const pct = Math.round((read / list.length) * 100);
    return '<article class="sg-card" style="--accent:' + s.accent + '">' +
      '<div class="sg-head"><span class="sg-emblem" aria-hidden="true">' + esc(s.emblem) + '</span><h3 class="sg-name">' + esc(s.name) + '</h3><span class="sg-count">' + list.length + ' 部</span></div>' +
      '<p class="sg-role">' + esc(g.role) + '</p>' +
      '<p class="sg-body">' + esc(g.body) + '</p>' +
      '<p class="sg-order"><b>怎么读</b> ' + esc(g.order) + '</p>' +
      (read ? '<div class="sg-progress"><div class="sg-progress-bar" aria-hidden="true"><span style="width:' + pct + '%"></span></div><span class="sg-progress-text">已读 ' + read + ' / ' + list.length + ' · ' + pct + '%</span></div>' : '') +
      '<div class="sg-actions">' +
        actionBtn('sg-btn', 'sg', g.key, '看全部 ' + list.length + ' 部') +
        actionBtn('sg-btn is-ghost', 'sg-first', list[0].id, '从《' + esc(list[0].zh) + '》翻开') +
      '</div>' +
      '</article>';
  }).join('');
}

export function bindSeriesGuide(): void {
  el('seriesGrid').addEventListener('click', (e) => {
    const all = closest<HTMLButtonElement>(e.target, '[data-sg]');
    if (all) {
      showSeriesOnShelf(all.dataset.sg || 'all');
      return;
    }
    const first = closest<HTMLButtonElement>(e.target, '[data-sg-first]');
    if (first) openWork(Number(first.dataset.sgFirst), first);
  });
}
