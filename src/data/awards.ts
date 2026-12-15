import type { Award, AwardRef, Work } from '../lib/types';

export const AWARDS: Award[] = [
  { key: 'shinpu', chip: '新风奖', items: {
    64: { tag: '新风奖 · 第 43 届', note: '第 43 届新风奖' } } },
  { key: 'rampo', chip: '江户川乱步奖', items: {
    1: { tag: '江户川乱步奖 · 第 31 届', note: '第 31 届江户川乱步奖（1985 年）' } } },
  { key: 'naoki', chip: '直木奖', items: {
    56: { tag: '直木奖 · 第 134 届', note: '第 134 届直木奖（2006 年）' } } },
  { key: 'honya', chip: '本屋大赏', items: {
    56: { tag: '本屋大赏 · 第 3 回第 4 位', note: '本屋大赏第 3 回第 4 位（2006 年）' },
    64: { tag: '本屋大赏 · 第 6 回第 9 位', note: '本屋大赏第 6 回第 9 位（2009 年）' },
    68: { tag: '本屋大赏 · 第 7 回第 9 位', note: '本屋大赏第 7 回第 9 位（2010 年）' } } },
  { key: 'misu', chip: '日本推理作家协会奖', items: {
    39: { tag: '日本推理作家协会奖 · 第 52 届', note: '第 52 届日本推理作家协会奖·长篇部门（1999 年）' } } },
  { key: 'honkaku', chip: '本格推理大奖', items: {
    56: { tag: '本格推理大奖 · 第 6 回', note: '第 6 回本格推理大奖·小说部门（2006 年）' } } },
  { key: 'yoshikawa', chip: '吉川英治文学奖', items: {
    80: { tag: '吉川英治文学奖 · 第 48 届', note: '第 48 届吉川英治文学奖（2014 年）' } } },
  { key: 'shibata', chip: '柴田炼三郎奖', items: {
    79: { tag: '柴田炼三郎奖 · 第 26 回', note: '第 26 回柴田炼三郎奖（2013 年）' } } },
  { key: 'chuo', chip: '中央公论文艺奖', items: {
    77: { tag: '中央公论文艺奖 · 第 7 回', note: '第 7 回中央公论文艺奖（2012 年）' } } },
  { key: 'top1', chip: '年度榜单第 1 位', items: {
    1: { tag: '年度榜单第 1 位', note: '周刊文春推理小说 Best 10（1985 年度）第 1 位' },
    41: { tag: '年度榜单第 1 位', note: '周刊文春推理小说 Best 10（1999 年度）第 1 位' },
    56: { tag: '年度榜单第 1 位', note: '周刊文春推理小说 Best 10（2005 年度）、这本推理小说了不起！（2006 年度）、本格推理小说 Best 10（2006 年度）三榜第 1 位' },
    68: { tag: '年度榜单第 1 位', note: '周刊文春推理小说 Best 10（2009 年度）、这本推理小说了不起！（2010 年度）第 1 位' },
    93: { tag: '年度榜单第 1 位', note: '周刊文春推理小说 Best 10（2018 年度）第 1 位' } } },
];

export const AWARD_BY_KEY: Record<string, Award> = {};
for (const a of AWARDS) AWARD_BY_KEY[a.key] = a;

export function awardsOf(w: Work): AwardRef[] {
  const out: AwardRef[] = [];
  for (const a of AWARDS) {
    const it = a.items[w.id];
    if (it) out.push({ key: a.key, chip: a.chip, tag: it.tag, note: it.note });
  }
  return out;
}

export const AWARD_SHORT: Record<string, string> = {
  shinpu:'新风奖', rampo: '江户川乱步奖', naoki: '直木奖', honya: '本屋大赏', misu: '推理作家协会奖',
  honkaku: '本格推理大奖', yoshikawa: '吉川英治文学奖', shibata: '柴田炼三郎奖',
  chuo: '中央公论文艺奖', top1: '年度榜首',
};
