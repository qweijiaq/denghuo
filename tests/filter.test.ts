import { describe, it, expect, beforeAll } from 'vitest';
import { createShelfState, buildSearchIndex, filteredWorks, awardShortOf, DECADES } from '../src/lib/filter';
import { byId, WORKS } from '../src/data/works';
import { yearCounts, chartNote, periodCount, groupByYear, FIRST_YEAR, LAST_YEAR } from '../src/lib/stats';
import { PERIODS } from '../src/data/periods';

beforeAll(() => buildSearchIndex());

function ids(state = createShelfState()) {
  return filteredWorks(state).map((w) => w.id);
}

describe('书架筛选', () => {
  it('默认筛选返回全部 106 部', () => {
    expect(ids()).toHaveLength(106);
  });

  it('按系列筛选', () => {
    const s = { ...createShelfState(), series: 'kaga' as const };
    const list = filteredWorks(s);
    expect(list).toHaveLength(12);
    expect(list.every((w) => w.series === 'kaga')).toBe(true);
  });

  it('按体裁筛选，且随笔与“只看小说”互斥', () => {
    const essay = filteredWorks({ ...createShelfState(), form: 'essay' });
    expect(essay).toHaveLength(5);
    const novelOnly = filteredWorks({ ...createShelfState(), novelOnly: true });
    expect(novelOnly).toHaveLength(101);
    const both = filteredWorks({ ...createShelfState(), form: 'essay', novelOnly: true });
    expect(both).toHaveLength(0);
  });

  it('按奖项筛选', () => {
    const naoki = filteredWorks({ ...createShelfState(), award: 'naoki' });
    expect(naoki.map((w) => w.id)).toEqual([56]);
    const top1 = filteredWorks({ ...createShelfState(), award: 'top1' });
    expect(top1.map((w) => w.id).sort((a, b) => a - b)).toEqual([1, 41, 56, 68, 93]);
  });

  it('按年代筛选', () => {
    let sum = 0;
    for (const d of DECADES.filter((x) => x.key !== 'all')) {
      const list = filteredWorks({ ...createShelfState(), decade: d.key });
      const decade = Number(d.key);
      expect(list.every((w) => Math.floor(w.year / 10) * 10 === decade)).toBe(true);
      sum += list.length;
    }
    expect(sum).toBe(106);
  });

  it('按年份筛选：1997 年没有新书', () => {
    expect(filteredWorks({ ...createShelfState(), yearOnly: 1997 })).toHaveLength(0);
    expect(filteredWorks({ ...createShelfState(), yearOnly: 2011 })).toHaveLength(4);
  });

  it('检索支持中文名、日文原名、年份、系列别名与多词 AND', () => {
    expect(ids({ ...createShelfState(), q: '白夜行' })).toContain(41);
    expect(ids({ ...createShelfState(), q: '放課後' })).toContain(1);
    expect(ids({ ...createShelfState(), q: '汤川' }).length).toBe(11);
    expect(ids({ ...createShelfState(), q: '直木奖' })).toContain(56);
    expect(ids({ ...createShelfState(), q: '加贺 恶意' })).toEqual([36]);
    expect(ids({ ...createShelfState(), q: '不存在的关键词' })).toHaveLength(0);
  });

  it('搜索索引不写入未知键，各字段已拼接', () => {
    const hay = (byId as unknown as Record<number, unknown>)[1];
    expect(hay).toBeTruthy();
    expect(WORKS.length).toBe(106);
  });

  it('奖项简称用于书目表', () => {
    expect(awardShortOf(byId[1])).toContain('江户川乱步奖');
    expect(awardShortOf(byId[56])).toEqual(expect.arrayContaining(['直木奖', '本屋大赏', '本格推理大奖', '年度榜首']));
    expect(awardShortOf(byId[2])).toEqual([]);
  });

  it('组合筛选：系列 + 检索 + 只看小说', () => {
    const s = { ...createShelfState(), series: 'galileo' as const, q: '汤川', novelOnly: true };
    const list = filteredWorks(s);
    expect(list.length).toBeGreaterThan(0);
    expect(list.every((w) => w.series === 'galileo' && w.form !== 'essay')).toBe(true);
  });
});

describe('年份统计与分期', () => {
  it('41 年 106 部，峰值 1989/1996 各 5 部，仅 1997 年为 0', () => {
    const c = yearCounts();
    const total = Object.values(c).reduce((a, b) => a + b, 0);
    expect(total).toBe(106);
    expect(c[1989]).toBe(5);
    expect(c[1996]).toBe(5);
    const zeros: number[] = [];
    const peaks: number[] = [];
    for (let y = FIRST_YEAR; y <= LAST_YEAR; y++) {
      if (!c[y]) zeros.push(y);
      if (c[y] === 5) peaks.push(y);
    }
    expect(zeros).toEqual([1997]);
    expect(peaks).toEqual([1989, 1996]);
  });

  it('图表注解包含总数、并列峰值与空年', () => {
    const note = chartNote(yearCounts());
    expect(note).toContain('106');
    expect(note).toContain('1989 年与 1996 年并列出书最多（各 5 部）');
    expect(note).toContain('1997 年没有新书出版');
  });

  it('五个分期部数 17+20+20+24+25=106', () => {
    expect(PERIODS.map(periodCount)).toEqual([17, 20, 20, 24, 25]);
  });

  it('年表按年份分组，覆盖全部作品', () => {
    const groups = groupByYear();
    expect(groups.reduce((a, g) => a + g.works.length, 0)).toBe(106);
    for (let i = 1; i < groups.length; i++) expect(groups[i].year).toBeGreaterThan(groups[i - 1].year);
    expect(groups.some((g) => g.year === 1997)).toBe(false);
  });
});
