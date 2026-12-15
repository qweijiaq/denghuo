import { showPage } from '../pages';
import { el, q, closest } from '../../lib/dom';
import { yearCounts, chartNote, FIRST_YEAR, LAST_YEAR } from '../../lib/stats';
import { shelfState, renderShelf, resetShelfFilters } from '../shelf/shelf';

export function buildYearChart(): void {
  const count = yearCounts();
  let firstEnabled = true;
  let html = '';
  for (let y = FIRST_YEAR; y <= LAST_YEAR; y++) {
    const n = count[y] || 0;
    const label = (y === FIRST_YEAR || y === LAST_YEAR || y % 5 === 0);
    let tab = '-1';
    if (n && firstEnabled) {
      tab = '0';
      firstEnabled = false;
    }
    html += '<button class="yc-bar" type="button" data-year="' + y + '" data-n="' + n + '" tabindex="' + tab + '"' + (n ? '' : ' disabled') +
      ' aria-label="' + y + ' 年，出版 ' + n + ' 部' + (n ? '，点按在书架里只看这一年' : '') + '"' +
      ' style="--n:' + n + '"><span class="yc-col"><span class="yc-fill"></span></span>' +
      '<span class="yc-count">' + (n || '·') + '</span><span class="yc-year' + (label ? ' is-label' : '') + '">' + y + '</span></button>';
  }
  el('ycBars').innerHTML = html;
  el('ycNote').innerHTML = chartNote(count);
}

export function showYearOnShelf(year: number): void {
  resetShelfFilters();
  shelfState.yearOnly = year;
  renderShelf();
  history.pushState(null,'','#shelf');
  showPage();
  const yc = q<HTMLButtonElement>('#yearClear');
  if (yc && !yc.hidden) yc.focus({ preventScroll: true });
}

export function bindYearChart(): void {
  const wrap = el('ycBars');
  wrap.addEventListener('click', (e) => {
    const b = closest<HTMLButtonElement>(e.target, '.yc-bar');
    if (!b || b.disabled) return;
    showYearOnShelf(Number(b.dataset.year));
  });
  wrap.addEventListener('keydown', (e) => {
    const bars = Array.from(wrap.querySelectorAll<HTMLButtonElement>('.yc-bar')).filter((b) => !b.disabled);
    const cur = bars.indexOf(document.activeElement as HTMLButtonElement);
    if (cur < 0) return;
    let next = -1;
    if (e.key === 'ArrowRight') next = cur + 1;
    else if (e.key === 'ArrowLeft') next = cur - 1;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = bars.length - 1;
    else return;
    e.preventDefault();
    if (next < 0 || next >= bars.length) return;
    for (const b of bars) b.tabIndex = -1;
    bars[next].tabIndex = 0;
    bars[next].focus();
  });
}
