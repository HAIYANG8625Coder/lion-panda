import { convert } from './money';
import { ym } from './dates';
import type { Account, Currency, Data, Recurring, Tx } from './types';

export type CurView = Currency | 'ALL';

export const byNewest = (a: Tx, b: Tx) =>
  a.date < b.date ? 1 : a.date > b.date ? -1 : b.seq - a.seq;

export const monthTx = (tx: Tx[], m: string) => tx.filter((t) => ym(t.date) === m);

/** Value of a record in the view's currency; "ALL" converts everything to CNY. */
export const valueIn = (t: Tx, cur: CurView, rate: number) =>
  cur === 'ALL' ? convert(t.amount, t.currency, 'CNY', rate) : t.amount;

export const viewCurrency = (cur: CurView): Currency => (cur === 'ALL' ? 'CNY' : cur);

export function sumKind(list: Tx[], kind: Tx['kind'], cur: CurView, rate: number) {
  return list
    .filter((t) => t.kind === kind && (cur === 'ALL' || t.currency === cur))
    .reduce((s, t) => s + valueIn(t, cur, rate), 0);
}

/** Does a record belong in a currency view? A transfer counts for both of its currencies. */
export function inCurrency(t: Tx, cur: CurView | 'all', accounts: Account[]) {
  if (cur === 'ALL' || cur === 'all' || t.currency === cur) return true;
  if (t.kind === 'transfer' && t.to) return accounts.find((a) => a.id === t.to)?.currency === cur;
  return false;
}

export function balance(a: Account, tx: Tx[]) {
  return tx.reduce((s, t) => {
    if (t.acc === a.id) s += t.kind === 'income' ? t.amount : -t.amount;
    if (t.kind === 'transfer' && t.to === a.id) s += t.toAmount ?? 0;
    return s;
  }, a.start);
}

export function spent(tx: Tx[], cur: Currency, m: string, cat?: string) {
  return tx
    .filter((t) => t.kind === 'expense' && t.currency === cur && ym(t.date) === m && (!cat || t.cat === cat))
    .reduce((s, t) => s + t.amount, 0);
}

export type BudgetState = 'ok' | 'warn' | 'over';
export const budgetState = (p: number): BudgetState => (p >= 1 ? 'over' : p >= 0.8 ? 'warn' : 'ok');

/** Which budget line (80% or 100%) a new expense crosses, if any. */
export function crossed(limit: number | undefined, before: number, after: number): 'warn' | 'over' | null {
  if (!limit) return null;
  if (before < limit && after >= limit) return 'over';
  if (before < limit * 0.8 && after >= limit * 0.8) return 'warn';
  return null;
}

/** Records the recurring items owe up to `today`. Returns new records and the updated items. */
export function dueRecurring(data: Data, today: string, newId: () => string) {
  const out: Tx[] = [];
  let seq = data.seq;
  const items: Recurring[] = data.recurring.map((rc) => {
    if (!rc.on) return rc;
    const done = [...rc.done];
    const acc = data.accounts.find((a) => a.id === rc.acc);
    let y = +rc.start.slice(0, 4);
    let m = +rc.start.slice(5, 7) - 1;
    while (acc && `${y}-${String(m + 1).padStart(2, '0')}` <= ym(today)) {
      const dim = new Date(y, m + 1, 0).getDate();
      const ds = `${y}-${String(m + 1).padStart(2, '0')}-${String(Math.min(rc.day, dim)).padStart(2, '0')}`;
      if (ds >= rc.start && ds <= today && !done.includes(ym(ds))) {
        out.push({
          id: newId(), seq: ++seq, kind: rc.kind, amount: rc.amount, currency: acc.currency,
          cat: rc.cat, acc: rc.acc, to: null, toAmount: null, date: ds, note: rc.note, rec: rc.id,
        });
        done.push(ym(ds));
      }
      m++;
      if (m > 11) { m = 0; y++; }
    }
    return done.length === rc.done.length ? rc : { ...rc, done };
  });
  return { tx: out, recurring: items, seq };
}

/** Next date a recurring item will add a record. */
export function nextRun(rc: Recurring, today: string) {
  const t = new Date(today + 'T00:00:00');
  for (let i = 0; i < 3; i++) {
    const y = t.getFullYear(), m = t.getMonth() + i;
    const dim = new Date(y, m + 1, 0).getDate();
    const d = new Date(y, m, Math.min(rc.day, dim));
    const ds = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    if (ds >= rc.start && !rc.done.includes(ds.slice(0, 7)) && ds >= today) return ds;
  }
  return null;
}
