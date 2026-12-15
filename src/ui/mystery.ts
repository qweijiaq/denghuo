import type { FlipCard } from '../lib/types';
import { el, q, closest, esc, pad2, svgIcon } from '../lib/dom';
import { byId } from '../data/works';
import { seriesName } from '../data/series';
import { FORMS } from '../data/forms';
import { MYSTERY_CARDS } from '../data/mystery-cards';
import { openWork } from './dialog';

function flipHTML(card: FlipCard, i: number): string {
  const w = byId[card.id];
  const n = pad2(i + 1);
  const meta = seriesName(w) + ' · ' + FORMS[w.form] + ' · ' + w.year;
  const right = svgIcon('i-arrow-right');
  return '<article class="flip" data-card="' + i + '">' +
    '<div class="flip-inner">' +
      '<div class="flip-face flip-front">' +
        '<div class="flip-top"><span class="flip-tag">谜面 ' + n + '</span><span class="flip-year">' + FORMS[w.form] + '</span></div>' +
        '<p class="flip-text">' + esc(card.front) + '</p>' +
        '<button class="flip-btn" type="button" data-flip="1" aria-expanded="false">翻开谜底 ' + right + '</button>' +
      '</div>' +
      '<div class="flip-face flip-back" aria-hidden="true" inert>' +
        '<div class="flip-top"><span class="flip-tag">谜底 ' + n + '</span><span class="flip-year">' + w.year + '</span></div>' +
        '<div class="flip-answer">' +
          '<span class="flip-zh">' + esc(w.zh) + '</span>' +
          '<span class="flip-ja" lang="ja">' + esc(w.ja) + '</span>' +
          '<span class="flip-meta">' + esc(meta) + '</span>' +
        '</div>' +
        '<div class="flip-actions">' +
          '<button class="flip-btn" type="button" data-open="' + w.id + '">打开作品卡 ' + right + '</button>' +
          '<button class="flip-unflip" type="button" data-flip="0">翻回去</button>' +
        '</div>' +
      '</div>' +
    '</div>' +
  '</article>';
}

function setFlip(cardEl: Element, flipped: boolean, moveFocus: boolean): void {
  const front = q('.flip-front', cardEl) as HTMLElement;
  const back = q('.flip-back', cardEl) as HTMLElement;
  cardEl.classList.toggle('is-flipped', flipped);
  front.setAttribute('aria-hidden', String(flipped));
  back.setAttribute('aria-hidden', String(!flipped));
  front.inert = flipped;
  back.inert = !flipped;
  const trigger = q<HTMLButtonElement>('[data-flip="1"]', cardEl);
  if (trigger) trigger.setAttribute('aria-expanded', String(flipped));
  if (moveFocus) {
    const target = flipped ? q<HTMLButtonElement>('[data-open]', cardEl) : trigger;
    if (target) target.focus({ preventScroll: true });
  }
}

export function mountFlips(): void {
  el('flipGrid').innerHTML = MYSTERY_CARDS.map(flipHTML).join('');
  el('flipGrid').addEventListener('click', (e) => {
    const flipBtn = closest<HTMLButtonElement>(e.target, '[data-flip]');
    if (flipBtn) {
      const card = flipBtn.closest('.flip');
      if (card) setFlip(card, flipBtn.dataset.flip === '1', true);
      return;
    }
    const openBtn = closest<HTMLButtonElement>(e.target, '[data-open]');
    if (openBtn) openWork(Number(openBtn.dataset.open), openBtn);
  });
}
