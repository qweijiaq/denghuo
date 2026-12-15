import type { TributeMessage } from './types';
import { WORKS, byId } from '../data/works';
import { storage } from './storage';

export const STORE_KEY = 'denghuo.v1.messages';
export const MAX_MSG = 106;
export const MAX_TEXT = 60;
export const MAX_NAME = 16;

interface RawMessage {
  receipt?: unknown;
  id?: unknown;
  name?: unknown;
  text?: unknown;
  at?: unknown;
  bookId?: unknown;
}

export function loadMessages(): TributeMessage[] {
  if (!storage.ok) return [];
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return [];
    const arr: unknown = JSON.parse(raw);
    if (!Array.isArray(arr)) return [];
    return (arr as RawMessage[])
      .filter((m) => m && typeof m.text === 'string' && typeof m.at === 'string' && m.text.trim())
      .slice(0, MAX_MSG)
      .map((m, i) => ({
        ...(typeof m.receipt==='string'&&/^[0-9a-f]{64}$/.test(m.receipt)?{receipt:m.receipt}:{}),
        id: typeof m.id === 'string' && m.id ? m.id : 'legacy-' + i,
        name: typeof m.name === 'string' && m.name.trim() ? m.name.trim().slice(0, MAX_NAME) : '一位读者',
        text: (m.text as string).trim().slice(0, MAX_TEXT),
        at: m.at as string,
        bookId: byId[Number(m.bookId)] ? Number(m.bookId) : null,
      }));
  } catch {
    return [];
  }
}

export function saveMessages(messages: TributeMessage[]): boolean {
  if (!storage.ok) return false;
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(messages));
    return true;
  } catch {
    storage.ok = false;
    return false;
  }
}

export function assignMissingBooks(messages: TributeMessage[]): boolean {
  const used: Record<number, boolean> = {};
  for (const m of messages) {
    if (m.bookId && byId[m.bookId] && !used[m.bookId]) used[m.bookId] = true;
    else m.bookId = null;
  }
  const free = WORKS.filter((w) => !used[w.id]);
  let changed = false;
  for (const m of messages) {
    if (!m.bookId && free.length) {
      m.bookId = free.shift()!.id;
      changed = true;
    }
  }
  return changed;
}

export function litBookIds(messages: TributeMessage[]): Record<number, boolean> {
  const o: Record<number, boolean> = {};
  for (const m of messages) if (m.bookId) o[m.bookId] = true;
  return o;
}

export function fmtDate(iso: string): string {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  const p = (n: number) => String(n).padStart(2, '0');
  return d.getFullYear() + '.' + p(d.getMonth() + 1) + '.' + p(d.getDate());
}
