import { describe, it, expect, beforeEach } from 'vitest';
import { storage } from '../src/lib/storage';
import {
  loadMessages, saveMessages, assignMissingBooks, litBookIds, fmtDate, MAX_MSG, STORE_KEY,
} from '../src/lib/tribute-store';
import type { TributeMessage } from '../src/lib/types';

const msg = (id: string, bookId: number | null): TributeMessage => ({
  id, name: '读者', text: '谢谢', at: '2026-07-23T00:00:00.000Z', bookId,
});

beforeEach(() => {
  storage.ok = true;
});

describe('献灯存储', () => {
  it('键名与上限保持兼容', () => {
    expect(STORE_KEY).toBe('denghuo.v1.messages');
    expect(MAX_MSG).toBe(106);
  });

  it('存储不可用时读写都安全失败', () => {
    storage.ok = false;
    expect(loadMessages()).toEqual([]);
    expect(saveMessages([msg('a', 1)])).toBe(false);
  });

  it('保留有效书号、丢弃重复与无效书号', () => {
    const list = [msg('a', 5), msg('b', 5), msg('c', 99999), msg('d', null)];
    assignMissingBooks(list);
    const books = list.map((m) => m.bookId);
    expect(books[0]).toBe(5);
    expect(new Set(books).size).toBe(4);
    expect(books.every((b) => b !== null && b >= 1 && b <= 106)).toBe(true);
  });

  it('所有灯都点亮时不抛错', () => {
    const list = Array.from({ length: MAX_MSG }, (_, i) => msg('m' + i, i + 1));
    const changed = assignMissingBooks(list);
    expect(changed).toBe(false);
    expect(Object.keys(litBookIds(list))).toHaveLength(106);
  });

  it('已点亮书号映射正确', () => {
    const lit = litBookIds([msg('a', 1), msg('b', 56), msg('c', null)]);
    expect(lit[1]).toBe(true);
    expect(lit[56]).toBe(true);
    expect(Object.keys(lit)).toEqual(['1', '56']);
  });

  it('日期格式化与异常输入', () => {
    const d = new Date(2026, 6, 23, 12, 0, 0);
    expect(fmtDate(d.toISOString())).toBe('2026.07.23');
    expect(fmtDate('not-a-date')).toBe('');
  });
});
