import { el, qa, closest, esc, pad2 } from '../lib/dom';
import { byId } from '../data/works';
import { seriesName } from '../data/series';
import { ROUTES } from '../data/routes';
import { openWork } from './dialog';

export function selectRoute(i: number, focus: boolean): void {
  const r = ROUTES[i];
  qa<HTMLButtonElement>('#routeTabs .route-tab').forEach((t, k) => {
    t.setAttribute('aria-selected', String(k === i));
    t.tabIndex = k === i ? 0 : -1;
    if (k === i && focus) t.focus();
  });
  const panel = el('routePanel');
  panel.setAttribute('aria-labelledby', 'rt-' + i);
  panel.innerHTML = '<p class="rp-meta">' + esc(r.meta) + '</p>' +
    '<h3 class="rp-title">' + esc(r.title) + '</h3>' +
    '<p class="rp-intro">' + esc(r.intro) + '</p>' +
    '<p class="rp-fit"><b>适合</b>' + esc(r.fit) + '</p>' +
    '<ol class="rp-steps">' + r.books.map((b, k) => {
      const w = byId[b.id];
      return '<li class="rp-step"><button class="rp-step-btn" type="button" data-work="' + w.id + '">' +
        '<span class="rp-n" aria-hidden="true">' + pad2(k + 1) + '</span>' +
        '<span class="rp-main"><span class="rp-book">' + esc(w.zh) + '<span class="rp-year">' + w.year + ' · ' + esc(seriesName(w)) + '</span></span>' +
        '<span class="rp-why">' + esc(b.why) + '</span></span>' +
        '<span class="rp-go">翻开<svg class="od-icon" aria-hidden="true"><use href="#i-arrow-right"/></svg></span></button></li>';
    }).join('') + '</ol>';
}

export function buildRoutes(): void {
  el('routeTabs').innerHTML = ROUTES.map((r, i) =>
    '<button class="route-tab" type="button" role="tab" id="rt-' + i + '" aria-controls="routePanel" aria-selected="' + (i === 0) + '" tabindex="' + (i === 0 ? 0 : -1) + '"><span class="rt-n">' + r.n + '</span>' + esc(r.tab) + '</button>',
  ).join('');
  selectRoute(0, false);
}

export function bindRoutes(): void {
  const tabsEl = el('routeTabs');
  tabsEl.addEventListener('click', (e) => {
    const tab = closest<HTMLButtonElement>(e.target, '.route-tab');
    if (!tab) return;
    selectRoute(qa('.route-tab', tabsEl).indexOf(tab), false);
  });
  tabsEl.addEventListener('keydown', (e) => {
    const tabs = qa<HTMLButtonElement>('.route-tab', tabsEl);
    const cur = tabs.indexOf(document.activeElement as HTMLButtonElement);
    if (cur < 0) return;
    let next = -1;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = (cur + 1) % tabs.length;
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = (cur - 1 + tabs.length) % tabs.length;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = tabs.length - 1;
    if (next >= 0) {
      e.preventDefault();
      selectRoute(next, true);
    }
  });
  el('routePanel').addEventListener('click', (e) => {
    const b = closest<HTMLButtonElement>(e.target, '.rp-step-btn');
    if (!b) return;
    openWork(Number(b.dataset.work), b);
  });
}
