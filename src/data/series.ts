import type { SeriesFilter, SeriesInfo, SeriesKey, Work } from '../lib/types';
import { WORKS } from './works';

export const SERIES: Record<SeriesKey, SeriesInfo> = {
  standalone: { name: '独立作品', chip: '独立作品', emblem: '' },
  kaga: { name: '加贺恭一郎系列', chip: '加贺恭一郎', emblem: '加', accent: '#f4c15d' },
  galileo: { name: '伽利略系列', chip: '伽利略', emblem: '伽', accent: '#84c4b8' },
  masq: { name: '假面系列', chip: '假面', emblem: '假', accent: '#f4c15d' },
  ski: { name: '滑雪系列', chip: '滑雪', emblem: '雪', accent: '#a9cfe8' },
  warai: { name: '“笑”系列', chip: '笑', emblem: '笑', accent: '#f8d98f' },
  laplace: { name: '拉普拉斯系列', chip: '拉普拉斯', emblem: '拉', accent: '#e0a0a0' },
  naniwa: { name: '浪花少年侦探团', chip: '浪花少年', emblem: '浪', accent: '#f4c15d' },
  tenkaichi: { name: '天下一大五郎系列', chip: '天下一', emblem: '天', accent: '#e0a0a0' },
  kusunoki: { name: '樟树系列', chip: '樟树', emblem: '樟', accent: '#a8d8a0' },
  showman: { name: '神尾系列', chip: '神尾', emblem: '神', accent: '#f4c15d' },
  godo: { name: '五代努系列', chip: '五代', emblem: '五', accent: '#84c4b8' },
};

export const SERIES_ORDER: SeriesFilter[] = [
  'all', 'kaga', 'galileo', 'masq', 'ski', 'warai', 'laplace', 'naniwa', 'tenkaichi', 'kusunoki', 'showman', 'godo', 'standalone',
];

export function emblemOf(w: Work): { ch: string; accent: string } | null {
  if (w.form === 'essay') return { ch: '随', accent: '#f8d98f' };
  const s = SERIES[w.series];
  return s && s.emblem ? { ch: s.emblem, accent: s.accent ?? '#f4c15d' } : null;
}

export function seriesName(w: Work): string {
  return w.series === 'standalone' ? '独立作品' : SERIES[w.series].name;
}

export function seriesList(s: SeriesKey): Work[] {
  return WORKS.filter((x) => x.series === s);
}

export function seriesPos(w: Work): number {
  if (w.series === 'standalone') return 0;
  return seriesList(w.series).findIndex((x) => x.id === w.id) + 1;
}

export function groupLabel(key: string): string {
  return key === 'standalone' ? '独立作品' : SERIES[key as SeriesKey].name;
}
