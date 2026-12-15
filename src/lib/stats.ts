import type { PeriodDef, Work } from './types';
import { WORKS } from '../data/works';

export const FIRST_YEAR = 1985;
export const LAST_YEAR = 2026;

export function yearCounts(): Record<number, number> {
  const count: Record<number, number> = {};
  for (const w of WORKS) count[w.year] = (count[w.year] || 0) + 1;
  return count;
}

export function periodCount(p: PeriodDef): number {
  return WORKS.filter((w) => w.year >= p.from && w.year <= p.to).length;
}

export function chartNote(count: Record<number, number>): string {
  let maxN = 0;
  for (const k of Object.keys(count)) if (count[Number(k)] > maxN) maxN = count[Number(k)];
  const peakYears: number[] = [];
  const zeros: number[] = [];
  for (let y = FIRST_YEAR; y <= LAST_YEAR; y++) {
    if (count[y] === maxN) peakYears.push(y);
    if (!count[y]) zeros.push(y);
  }
  const peakTxt = peakYears.length > 1
    ? peakYears.slice(0, -1).join('、') + ' 年与 ' + peakYears[peakYears.length - 1] + ' 年并列出书最多（各 ' + maxN + ' 部）'
    : peakYears[0] + ' 年最多（' + maxN + ' 部）';
  return '41 年共出版 <b>106</b> 部：' + peakTxt +
    (zeros.length ? '；' + zeros.map((z) => z + ' 年').join('、') + '没有新书出版' : '') +
    '。点按任意有书的年份，书架会切到那一年；也可以用左右方向键在年份间移动。';
}

export interface YearGroup {
  year: number;
  works: Work[];
}

export function groupByYear(): YearGroup[] {
  const groups: YearGroup[] = [];
  for (const w of WORKS) {
    let g = groups[groups.length - 1];
    if (!g || g.year !== w.year) {
      g = { year: w.year, works: [] };
      groups.push(g);
    }
    g.works.push(w);
  }
  return groups;
}
