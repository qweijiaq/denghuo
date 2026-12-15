import { describe, it, expect } from 'vitest';
import { WORKS, byId } from '../src/data/works';
import { SERIES, SERIES_ORDER, seriesList } from '../src/data/series';
import { FORMS, FORM_ORDER } from '../src/data/forms';
import { AWARDS, AWARD_BY_KEY, AWARD_SHORT, awardsOf } from '../src/data/awards';
import { EXTRA } from '../src/data/extra';
import { SEARCH_ALIASES } from '../src/data/search-aliases';
import { SERIES_GUIDE } from '../src/data/series-guide';
import { ROUTES } from '../src/data/routes';
import { MYSTERY_CARDS } from '../src/data/mystery-cards';
import { THEMES } from '../src/data/themes';
import { PERIODS } from '../src/data/periods';
import { CHIP_TAG, YEAR_NOTES } from '../src/data/timeline-notes';

const valid = (id: number) => !!byId[id];

describe('作品数据', () => {
  it('共 106 部，id 为 1..106 且升序排列', () => {
    expect(WORKS).toHaveLength(106);
    expect(WORKS.map((w) => w.id)).toEqual(Array.from({ length: 106 }, (_, i) => i + 1));
  });

  it('每部都有日文原名、中文名、年份、系列、体裁、谜面', () => {
    for (const w of WORKS) {
      expect(w.ja.length).toBeGreaterThan(0);
      expect(w.zh.length).toBeGreaterThan(0);
      expect(w.teaser.length).toBeGreaterThan(4);
      expect(w.year).toBeGreaterThanOrEqual(1985);
      expect(w.year).toBeLessThanOrEqual(2026);
      expect(SERIES[w.series]).toBeTruthy();
      expect(FORMS[w.form]).toBeTruthy();
    }
  });

  it('年份按出版顺序非递减', () => {
    for (let i = 1; i < WORKS.length; i++) expect(WORKS[i].year).toBeGreaterThanOrEqual(WORKS[i - 1].year);
  });

  it('体裁分布：75 长篇 / 26 短篇集 / 5 随笔', () => {
    const n = (f: string) => WORKS.filter((w) => w.form === f).length;
    expect(n('novel')).toBe(75);
    expect(n('short')).toBe(26);
    expect(n('essay')).toBe(5);
    expect(n('novel') + n('short') + n('essay')).toBe(106);
  });

  it('系列分布与汇总一致', () => {
    const expected: Record<string, number> = {
      standalone: 57, kaga: 12, galileo: 11, masq: 5, ski: 4, warai: 4,
      laplace: 3, naniwa: 2, tenkaichi: 2, kusunoki: 2, showman: 2, godo: 2,
    };
    for (const [key, n] of Object.entries(expected)) expect(seriesList(key as never)).toHaveLength(n);
    const total = Object.values(expected).reduce((a, b) => a + b, 0);
    expect(total).toBe(106);
    expect(SERIES_ORDER.filter((k) => k !== 'all').sort()).toEqual(Object.keys(SERIES).sort());
    expect(FORM_ORDER).toEqual(['all', 'novel', 'short', 'essay']);
  });

  it('随笔不属于任何系列（独立作品）', () => {
    for (const w of WORKS.filter((x) => x.form === 'essay')) expect(w.series).toBe('standalone');
  });
});

describe('奖项、别名与扩展数据', () => {
  it('奖项条目都指向真实作品，且 id 不重复出现在同一奖项', () => {
    for (const a of AWARDS) {
      const items = a.items;
      expect(Object.keys(items).length).toBeGreaterThan(0);
      for (const key of Object.keys(items)) {
        const id = Number(key);
        expect(valid(id)).toBe(true);
        expect(AWARD_BY_KEY[a.key].items[id]).toBeTruthy();
        expect(items[id].tag.length).toBeGreaterThan(0);
      }
    }
  });

  it('直木奖只有《嫌疑人X的献身》(id 56)', () => {
    expect(Object.keys(AWARD_BY_KEY['naoki'].items)).toEqual(['56']);
    expect(Object.keys(AWARD_BY_KEY['rampo'].items)).toEqual(['1']);
    expect(Object.keys(AWARD_BY_KEY['misu'].items)).toEqual(['39']);
  });

  it('每个奖项都有简称', () => {
    for (const a of AWARDS) expect(AWARD_SHORT[a.key]).toBeTruthy();
  });

  it('awardsOf 返回全部命中的奖项', () => {
    const w = byId[56];
    const keys = awardsOf(w).map((a) => a.key);
    expect(keys).toContain('naoki');
    expect(keys).toContain('honya');
    expect(keys).toContain('honkaku');
    expect(keys).toContain('top1');
    expect(awardsOf(byId[2])).toEqual([]);
  });

  it('EXTRA 只挂在真实作品上，且每条都有内容', () => {
    const ids = Object.keys(EXTRA).map(Number);
    expect(ids.length).toBeGreaterThanOrEqual(20);
    for (const id of ids) {
      expect(valid(id)).toBe(true);
      const ex = EXTRA[id];
      expect(!!ex.background || !!(ex.screen && ex.screen.length)).toBe(true);
    }
    expect(EXTRA[96].screen && EXTRA[96].screen[0]).toContain('ブラック・ショーマン');
  });

  it('搜索别名覆盖全部非独立系列', () => {
    for (const key of Object.keys(SERIES)) {
      if (key === 'standalone') continue;
      expect(SEARCH_ALIASES[key as keyof typeof SEARCH_ALIASES].length).toBeGreaterThan(0);
    }
  });
});

describe('导览、路线与停留内容', () => {
  it('系列导览 12 张卡片，覆盖全部系列', () => {
    expect(SERIES_GUIDE).toHaveLength(12);
    expect(SERIES_GUIDE.map((g) => g.key).sort()).toEqual(Object.keys(SERIES).sort());
    for (const g of SERIES_GUIDE) {
      expect(g.role.length).toBeGreaterThan(0);
      expect(g.body.length).toBeGreaterThan(20);
      expect(g.order.length).toBeGreaterThan(0);
    }
  });

  it('7 条入门路线，每本推荐都指向真实作品且不重复', () => {
    expect(ROUTES).toHaveLength(7);
    for (const r of ROUTES) {
      expect(r.books.length).toBeGreaterThanOrEqual(3);
      const ids = r.books.map((b) => b.id);
      expect(new Set(ids).size).toBe(ids.length);
      for (const b of r.books) {
        expect(valid(b.id)).toBe(true);
        expect(b.why.length).toBeGreaterThan(4);
      }
    }
  });

  it('谜面卡片 8 张且各自对应不同作品', () => {
    expect(MYSTERY_CARDS).toHaveLength(8);
    const ids = MYSTERY_CARDS.map((c) => c.id);
    expect(new Set(ids).size).toBe(8);
    for (const c of MYSTERY_CARDS) {
      expect(valid(c.id)).toBe(true);
      expect(c.front.length).toBeGreaterThan(10);
    }
  });

  it('7 个人心主题，每行指向真实作品', () => {
    expect(THEMES).toHaveLength(7);
    for (const t of THEMES) {
      expect(t.title.length).toBeGreaterThan(0);
      expect(t.intro.length).toBeGreaterThan(10);
      expect(t.rows.length).toBeGreaterThanOrEqual(3);
      for (const row of t.rows) expect(valid(row.id)).toBe(true);
    }
  });

  it('5 个创作分期连续覆盖 1985—2026', () => {
    expect(PERIODS).toHaveLength(5);
    expect(PERIODS[0].from).toBe(1985);
    expect(PERIODS[PERIODS.length - 1].to).toBe(2026);
    for (let i = 1; i < PERIODS.length; i++) expect(PERIODS[i].from).toBe(PERIODS[i - 1].to + 1);
  });

  it('年表批注与年份标签都指向真实作品/年份', () => {
    for (const id of Object.keys(CHIP_TAG).map(Number)) expect(valid(id)).toBe(true);
    for (const y of Object.keys(YEAR_NOTES).map(Number)) {
      expect(WORKS.some((w) => w.year === y)).toBe(true);
    }
  });
});
