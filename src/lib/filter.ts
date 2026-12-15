import type { FormFilter, SeriesFilter, SortDir, ViewMode, Work } from './types';
import { WORKS } from '../data/works';
import { SERIES, seriesName } from '../data/series';
import { FORMS } from '../data/forms';
import { AWARD_BY_KEY, AWARD_SHORT, awardsOf } from '../data/awards';
import { SEARCH_ALIASES } from '../data/search-aliases';

export interface ShelfState {
  series: SeriesFilter;
  form: FormFilter;
  award: string;
  decade: string;
  q: string;
  novelOnly: boolean;
  view: ViewMode;
  sort: SortDir;
  yearOnly: number | null;
}

export function createShelfState(): ShelfState {
  return { series: 'all', form: 'all', award: 'all', decade: 'all', q: '', novelOnly: false, view: 'wall', sort: 'asc', yearOnly: null };
}

export const DECADES: { key: string; label: string }[] = [
  { key: 'all', label: '全部' }, { key: '1980', label: '1980s' }, { key: '1990', label: '1990s' },
  { key: '2000', label: '2000s' }, { key: '2010', label: '2010s' }, { key: '2020', label: '2020s' },
];

const searchHay: Record<number, string> = {};

export function buildSearchIndex(): void {
  for (const w of WORKS) {
    const aw = awardsOf(w).map((a) => a.chip + ' ' + a.note).join(' ');
    searchHay[w.id] = [
      w.zh, w.ja, w.year, w.alt || '', w.note || '', w.teaser || '',
      FORMS[w.form], w.form === 'essay' ? '随笔 散文' : '小说',
      seriesName(w), w.series === 'standalone' ? '独立' : SERIES[w.series].chip,
      w.series === 'standalone' ? '' : SEARCH_ALIASES[w.series], aw,
    ].join(' ').toLowerCase();
  }
}

export function decadeCount(key: string): number {
  if (key === 'all') return WORKS.length;
  return WORKS.filter((w) => Math.floor(w.year / 10) * 10 === Number(key)).length;
}

export function filteredWorks(state: ShelfState): Work[] {
  const tokens = state.q.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return WORKS.filter((w) => {
    if (state.series !== 'all' && w.series !== state.series) return false;
    if (state.form !== 'all' && w.form !== state.form) return false;
    if (state.novelOnly && w.form === 'essay') return false;
    if (state.decade !== 'all' && Math.floor(w.year / 10) * 10 !== Number(state.decade)) return false;
    if (state.yearOnly !== null && w.year !== state.yearOnly) return false;
    if (state.award !== 'all') {
      const aw = AWARD_BY_KEY[state.award];
      if (!aw || !aw.items[w.id]) return false;
    }
    if (tokens.length) {
      const hay = searchHay[w.id] || '';
      for (const t of tokens) if (hay.indexOf(t) === -1) return false;
    }
    return true;
  });
}

export function awardShortOf(w: Work): string[] {
  return awardsOf(w).map((a) => AWARD_SHORT[a.key] || a.chip);
}
