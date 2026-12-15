import { el, closest, esc } from '../../lib/dom';
import { periodCount, groupByYear } from '../../lib/stats';
import { PERIODS } from '../../data/periods';
import { YEAR_NOTES } from '../../data/timeline-notes';
import { CHIP_TAG } from '../../data/timeline-notes';
import { openWork } from '../dialog';

export function buildPeriods(): void {
  el('periods').innerHTML = PERIODS.map((p, i) => {
    const n = periodCount(p);
    return '<li class="period' + (i === PERIODS.length - 1 ? ' is-last' : '') + '">' +
      '<div class="period-top"><span class="period-range">' + p.range + '</span><span class="period-count">' + n + ' 部</span></div>' +
      '<h4 class="period-name">' + esc(p.name) + '</h4>' +
      '<p class="period-desc">' + esc(p.desc) + '</p></li>';
  }).join('');
}

export function buildTimeline(): void {
  const groups = groupByYear();
  el('timeline').innerHTML = groups.map((g, i) => {
    const last = i === groups.length - 1;
    const chips = g.works.map((w) => {
      const tag = CHIP_TAG[w.id] || (w.form === 'essay' ? '随笔' : '');
      return '<button class="tl-chip" type="button" data-work="' + w.id + '">' + esc(w.zh) + (tag ? '<span class="tl-chip-tag">' + esc(tag) + '</span>' : '') + '</button>';
    }).join('');
    const note = YEAR_NOTES[g.year];
    return '<li class="tl-item' + (last ? ' is-last' : '') + '">' +
      '<span class="tl-year">' + g.year + '</span>' +
      '<div class="tl-body"><div class="tl-chips">' + chips + '</div>' +
      (note ? '<p class="tl-note">' + esc(note) + '</p>' : '') +
      '</div></li>';
  }).join('');
}

export function bindTimeline(): void {
  el('timeline').addEventListener('click', (e) => {
    const b = closest<HTMLButtonElement>(e.target, '.tl-chip');
    if (!b) return;
    openWork(Number(b.dataset.work), b);
  });
}
