import { el, qa, closest, esc, svgIcon } from '../lib/dom';
import { byId } from '../data/works';
import { THEMES } from '../data/themes';
import { openWork } from './dialog';

export function buildThemes(): void {
  el('themeTabs').innerHTML = THEMES.map((t, i) =>
    '<button class="theme-tab" type="button" role="tab" id="tt-' + i + '" aria-controls="tp-' + i + '" aria-selected="' + (i === 0) + '" tabindex="' + (i === 0 ? 0 : -1) + '">' +
      '<span class="tt-char" aria-hidden="true">' + t.ch + '</span><span class="tt-name">' + esc(t.name) + '</span></button>',
  ).join('');
  const right = svgIcon('i-arrow-right');
  el('themePanels').innerHTML = THEMES.map((t, i) => {
    const rows = t.rows.map((r) => {
      const w = byId[r.id];
      return '<button class="tb-row" type="button" data-work="' + w.id + '">' +
        '<span class="tb-main"><span class="tb-title">' + esc(w.zh) + '<span class="tb-year">' + w.year + '</span></span>' +
        '<span class="tb-why">' + esc(r.why) + '</span></span>' +
        '<span class="tb-go">翻开' + right + '</span></button>';
    }).join('');
    return '<div class="theme-panel" role="tabpanel" id="tp-' + i + '" aria-labelledby="tt-' + i + '" tabindex="0"' + (i === 0 ? '' : ' hidden') + '>' +
      '<h4 class="tp-title">' + esc(t.title) + '</h4>' +
      '<p class="tp-intro">' + esc(t.intro) + '</p>' +
      '<div class="tb-list">' + rows + '</div></div>';
  }).join('');
}

function selectTheme(i: number, focus: boolean): void {
  qa<HTMLButtonElement>('#themeTabs .theme-tab').forEach((tab, k) => {
    const on = k === i;
    tab.setAttribute('aria-selected', String(on));
    tab.tabIndex = on ? 0 : -1;
    if (on && focus) tab.focus();
  });
  qa<HTMLElement>('#themePanels .theme-panel').forEach((p, k) => {
    p.hidden = k !== i;
  });
}

export function bindThemes(): void {
  const tabsEl = el('themeTabs');
  tabsEl.addEventListener('click', (e) => {
    const tab = closest<HTMLButtonElement>(e.target, '.theme-tab');
    if (!tab) return;
    selectTheme(qa('.theme-tab', tabsEl).indexOf(tab), false);
  });
  tabsEl.addEventListener('keydown', (e) => {
    const tabs = qa<HTMLButtonElement>('.theme-tab', tabsEl);
    const cur = tabs.indexOf(document.activeElement as HTMLButtonElement);
    if (cur < 0) return;
    let next = -1;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = (cur + 1) % tabs.length;
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = (cur - 1 + tabs.length) % tabs.length;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = tabs.length - 1;
    if (next >= 0) {
      e.preventDefault();
      selectTheme(next, true);
    }
  });
  el('themePanels').addEventListener('click', (e) => {
    const b = closest<HTMLButtonElement>(e.target, '.tb-row');
    if (!b) return;
    openWork(Number(b.dataset.work), b);
  });
}
