import { qa } from '../lib/dom';

export function bindRoving(
  container: HTMLElement,
  itemSelector: string,
  getCols?: (items: HTMLElement[]) => number,
): void {
  container.addEventListener('keydown', (e) => {
    const items = qa<HTMLElement>(itemSelector, container).filter((el) => !(el as HTMLButtonElement).disabled);
    if (!items.length) return;
    const cur = items.indexOf(document.activeElement as HTMLElement);
    if (cur < 0) return;
    const cols = getCols ? getCols(items) : 1;
    let next = -1;
    if (e.key === 'ArrowRight') next = cur + 1;
    else if (e.key === 'ArrowLeft') next = cur - 1;
    else if (e.key === 'ArrowDown') next = cur + cols;
    else if (e.key === 'ArrowUp') next = cur - cols;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = items.length - 1;
    else return;
    e.preventDefault();
    if (next < 0 || next >= items.length) return;
    for (const el of items) el.tabIndex = -1;
    items[next].tabIndex = 0;
    items[next].focus();
  });
}
