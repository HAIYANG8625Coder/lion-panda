import type { Lang } from './types';

export const pad = (n: number) => String(n).padStart(2, '0');
export const ymd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const ym = (s: string) => s.slice(0, 7);
export const todayStr = () => ymd(new Date());
export const parseYmd = (s: string) => new Date(s + 'T00:00:00');

export function shiftMonth(m: string, d: number) {
  const [y, mo] = m.split('-').map(Number);
  const x = new Date(y, mo - 1 + d, 1);
  return `${x.getFullYear()}-${pad(x.getMonth() + 1)}`;
}

export function daysInMonth(m: string) {
  const [y, mo] = m.split('-').map(Number);
  return new Date(y, mo, 0).getDate();
}

export function monthLabel(m: string, lang: Lang) {
  const [y, mo] = m.split('-').map(Number);
  return lang === 'zh'
    ? `${y}年${mo}月`
    : new Date(y, mo - 1, 1).toLocaleString('en-US', { month: 'long', year: 'numeric' });
}

export function dayLabel(ds: string, lang: Lang, today = todayStr()) {
  const d = parseYmd(ds);
  const diff = Math.round((parseYmd(today).getTime() - d.getTime()) / 864e5);
  if (diff === 0) return lang === 'zh' ? '今天' : 'Today';
  if (diff === 1) return lang === 'zh' ? '昨天' : 'Yesterday';
  return lang === 'zh'
    ? `${d.getMonth() + 1}月${d.getDate()}日 周${'日一二三四五六'[d.getDay()]}`
    : d.toLocaleString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}
