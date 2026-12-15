export type SeriesKey =
  | 'standalone'
  | 'kaga'
  | 'galileo'
  | 'masq'
  | 'ski'
  | 'warai'
  | 'laplace'
  | 'naniwa'
  | 'tenkaichi'
  | 'kusunoki'
  | 'showman'
  | 'godo';

export type FormKey = 'novel' | 'short' | 'essay';
export type SeriesFilter = SeriesKey | 'all';
export type FormFilter = FormKey | 'all';
export type ViewMode = 'wall' | 'table' | 'gallery';
export type SortDir = 'asc' | 'desc';

export interface Work {
  id: number;
  ja: string;
  zh: string;
  year: number;
  series: SeriesKey;
  form: FormKey;
  teaser: string;
  alt?: string;
  note?: string;
}

export interface SeriesInfo {
  name: string;
  chip: string;
  emblem: string;
  accent?: string;
}

export interface AwardItem {
  tag: string;
  note: string;
}

export interface Award {
  key: string;
  chip: string;
  items: Record<number, AwardItem>;
}

export interface AwardRef {
  key: string;
  chip: string;
  tag: string;
  note: string;
}

export interface ExtraInfo {
  background?: string;
  screen?: string[];
}

export interface FlipCard {
  id: number;
  front: string;
}

export interface ThemeRow {
  id: number;
  why: string;
}

export interface Theme {
  ch: string;
  name: string;
  title: string;
  intro: string;
  rows: ThemeRow[];
}

export interface RouteBook {
  id: number;
  why: string;
}

export interface RouteDef {
  n: string;
  tab: string;
  meta: string;
  title: string;
  intro: string;
  fit: string;
  books: RouteBook[];
}

export interface SeriesGuideEntry {
  key: SeriesKey;
  role: string;
  body: string;
  order: string;
}

export interface PeriodDef {
  range: string;
  from: number;
  to: number;
  name: string;
  desc: string;
}

export interface TributeMessage {
  receipt?: string;
  id: string;
  name: string;
  text: string;
  at: string;
  bookId: number | null;
}

export interface GroupDef {
  key: string;
  label: string;
}
