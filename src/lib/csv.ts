import type { Account, Category, Lang, Tx } from './types';

const q = (v: unknown) => {
  const s = String(v ?? '');
  return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
};

/** CSV with one row per record, oldest first. Names follow the app language. */
export function toCsv(list: Tx[], accounts: Account[], categories: Category[], lang: Lang) {
  const nm = (o?: { zh: string; en: string }) => (o ? (lang === 'zh' ? o.zh : o.en) : '');
  const acc = (id: string | null) => accounts.find((a) => a.id === id);
  const rows = [['date', 'type', 'amount', 'currency', 'category', 'account', 'to_account', 'to_amount', 'note'].join(',')];
  [...list]
    .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.seq - b.seq))
    .forEach((t) => {
      const b = acc(t.to);
      rows.push(
        [
          t.date, t.kind, (t.amount / 100).toFixed(2), t.currency,
          nm(categories.find((c) => c.id === t.cat)), nm(acc(t.acc)),
          b ? nm(b) : '', b && t.toAmount != null ? (t.toAmount / 100).toFixed(2) : '', t.note,
        ].map(q).join(','),
      );
    });
  return rows.join('\n');
}
