import type { Currency } from './types';

export const SYM: Record<Currency, string> = { CNY: '¥', SGD: 'S$' };

/** Formats cents. `sign` replaces the minus sign: pass '-' or '+' for records, '' for none. */
export function money(cents: number, cur: Currency, sign?: string) {
  const v = (Math.abs(cents) / 100).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `${sign !== undefined ? sign : cents < 0 ? '-' : ''}${SYM[cur]}${v}`;
}

/** Whole units, with "k" above 10,000. For chart axes and small labels. */
export function moneyShort(cents: number, cur: Currency) {
  const v = Math.abs(cents) / 100;
  const s = v >= 10000 ? (v / 1000).toFixed(1) + 'k' : Math.round(v).toLocaleString('en-US');
  return `${cents < 0 ? '-' : ''}${SYM[cur]}${s}`;
}

/** Cents to the shortest plain string: 1250 -> "12.5", 1200 -> "12". */
export const centsStr = (c: number) =>
  (c / 100).toFixed(2).replace(/\.00$/, '').replace(/(\.\d)0$/, '$1');

/** Converts between SGD and CNY with a manual rate (1 SGD = rate CNY). */
export function convert(cents: number, from: Currency, to: Currency, rate: number) {
  if (from === to) return cents;
  return from === 'SGD' ? Math.round(cents * rate) : Math.round(cents / rate);
}

/** Parses user input like "12.5" into cents; 0 when invalid. */
export function parseCents(s: string) {
  const v = parseFloat(String(s).replace(/,/g, ''));
  return Number.isFinite(v) && v > 0 ? Math.round(v * 100) : 0;
}
