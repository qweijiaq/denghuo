export const storage = { ok: true };

export function probeStorage(): boolean {
  try {
    const k = '__denghuo_probe__';
    localStorage.setItem(k, '1');
    localStorage.removeItem(k);
    storage.ok = true;
  } catch {
    storage.ok = false;
  }
  return storage.ok;
}
