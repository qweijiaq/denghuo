import type { FormFilter, FormKey, Work } from '../lib/types';

export const FORMS: Record<FormKey, string> = { novel: '长篇', short: '短篇集', essay: '随笔' };

export const FORM_ORDER: FormFilter[] = ['all', 'novel', 'short', 'essay'];

const CLOTH: Record<FormKey, string[]> = {
  novel: ['#20304c', '#1d2b45', '#243655'],
  short: ['#1b3b40', '#1a353a', '#1f4147'],
  essay: ['#4a3a22', '#453620', '#503f26'],
};

export function clothOf(w: Work): string {
  const tones = CLOTH[w.form] ?? CLOTH.novel;
  return tones[w.id % tones.length];
}
