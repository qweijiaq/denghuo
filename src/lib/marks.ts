import { byId } from '../data/works';
import { storage } from './storage';

export const SHELF_KEY = 'denghuo.v1.shelf';
export const readIds = new Set<number>();
export const wantIds = new Set<number>();

type MarksListener = () => void;
const listeners: MarksListener[] = [];

export function onMarksChanged(fn: MarksListener): void {
  listeners.push(fn);
}

export function notifyMarksChanged(): void {
  for (const fn of listeners) fn();
}

export function loadMyShelf(): void {
  readIds.clear();
  wantIds.clear();
  if (!storage.ok) return;
  try {
    const raw = localStorage.getItem(SHELF_KEY);
    if (!raw) return;
    const obj: unknown = JSON.parse(raw);
    if (!obj || typeof obj !== 'object') return;
    const data = obj as { read?: unknown; want?: unknown };
    (Array.isArray(data.read) ? data.read : []).forEach((id) => {
      const n = Number(id);
      if (byId[n]) readIds.add(n);
    });
    (Array.isArray(data.want) ? data.want : []).forEach((id) => {
      const n = Number(id);
      if (byId[n] && !readIds.has(n)) wantIds.add(n);
    });
  } catch {
    readIds.clear();
    wantIds.clear();
  }
}

export function saveMyShelf(): boolean {
  if (!storage.ok) return false;
  try {
    localStorage.setItem(SHELF_KEY, JSON.stringify({ read: Array.from(readIds), want: Array.from(wantIds) }));
    return true;
  } catch {
    storage.ok = false;
    return false;
  }
}

export function clearMarks(): void {
  readIds.clear();
  wantIds.clear();
}

export function applyMark(id: number, kind: string, on: boolean): string {
  const w = byId[id];
  if (!w) return '';
  if (on) {
    if (kind === 'read') {
      readIds.add(id);
      wantIds.delete(id);
    } else {
      wantIds.add(id);
      readIds.delete(id);
    }
  } else if (kind === 'read') {
    readIds.delete(id);
  } else {
    wantIds.delete(id);
  }
  saveMyShelf();
  notifyMarksChanged();
  const title = '《' + w.zh + '》';
  let msg = on
    ? (kind === 'read' ? '已记入书单 · 读过：' : '已记入书单 · 想读：') + title
    : (kind === 'read' ? '已取消「读过」：' : '已取消「想读」：') + title;
  if (!storage.ok) msg += '（这个浏览器无法保存书单，刷新后会丢失）';
  return msg;
}
