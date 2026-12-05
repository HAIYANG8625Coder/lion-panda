import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';

import * as db from '@/db';
import { crossed, dueRecurring, spent } from '@/lib/calc';
import { ym, todayStr } from '@/lib/dates';
import { convert } from '@/lib/money';
import type { Account, Category, Currency, Data, DraftTx, Recurring, Settings, Tx } from '@/lib/types';
import type { VoiceItem } from '@/lib/voice-parse';

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

export type SaveResult = { budget: { state: 'warn' | 'over'; cat: string | null; pct: number; currency: Currency } | null };

type Store = {
  data: Data;
  today: string;
  saveTx: (draft: DraftTx, id?: string) => SaveResult;
  saveMany: (drafts: DraftTx[]) => void;
  removeTx: (id: string) => void;
  saveAccount: (a: Account) => void;
  removeAccount: (id: string) => boolean;
  saveCategory: (c: Category) => void;
  setBudget: (cur: Currency, cat: string, amount: number) => void;
  saveRecurring: (r: Recurring) => void;
  removeRecurring: (id: string) => void;
  setSetting: <K extends keyof Settings>(key: K, value: Settings[K]) => void;
  reload: () => void;
  /** Voice entry keeps its parsed rows here while the add screen edits one. */
  voice: VoiceItem[];
  setVoice: (items: VoiceItem[]) => void;
};

const Ctx = createContext<Store | null>(null);

function withRecurring(data: Data, today: string): Data {
  const due = dueRecurring(data, today, uid);
  if (!due.tx.length && due.recurring.every((r, i) => r === data.recurring[i])) return data;
  db.putTxs(due.tx);
  due.recurring.forEach((r, i) => { if (r !== data.recurring[i]) db.putRecurring(r); });
  return { ...data, tx: [...data.tx, ...due.tx], recurring: due.recurring, seq: due.seq };
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [today, setToday] = useState(todayStr);
  const [data, setData] = useState<Data>(() => withRecurring(db.loadAll(), todayStr()));
  const [voice, setVoice] = useState<VoiceItem[]>([]);
  // The latest data, so actions called back to back each see the previous one's result.
  const ref = useRef(data);

  const update = useCallback((fn: (d: Data) => Data) => {
    ref.current = fn(ref.current);
    setData(ref.current);
  }, []);

  // A new day can start while the app is open in the background.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => {
      if (s !== 'active') return;
      const t = todayStr();
      if (t !== today) setToday(t);
      update((d) => withRecurring(d, t));
    });
    return () => sub.remove();
  }, [today, update]);

  const saveTx = useCallback((draft: DraftTx, id?: string): SaveResult => {
    const d = ref.current;
    const acc = d.accounts.find((a) => a.id === draft.acc)!;
    const old = id ? d.tx.find((t) => t.id === id) : undefined;
    const t: Tx = {
      id: old?.id ?? uid(),
      seq: old?.seq ?? d.seq + 1,
      kind: draft.kind,
      amount: draft.amount,
      currency: acc.currency,
      acc: draft.acc,
      cat: draft.kind === 'transfer' ? null : draft.cat,
      to: draft.kind === 'transfer' ? draft.to : null,
      toAmount: null,
      date: draft.date,
      note: draft.note.trim(),
      rec: old?.rec ?? null,
    };
    if (t.kind === 'transfer' && t.to) {
      const to = d.accounts.find((a) => a.id === t.to)!;
      t.toAmount = convert(t.amount, acc.currency, to.currency, d.settings.rate);
    }
    // Budget lines this save crosses (80% / 100%), measured without the old version of the record.
    let budget: SaveResult['budget'] = null;
    if (t.kind === 'expense') {
      const others = d.tx.filter((x) => x.id !== t.id);
      const m = ym(t.date), b = d.budgets[t.currency];
      const before = [spent(others, t.currency, m), spent(others, t.currency, m, t.cat ?? undefined)];
      const after = [before[0] + t.amount, before[1] + t.amount];
      const catLimit = t.cat ? b.cats[t.cat] : undefined;
      const c1 = crossed(catLimit, before[1], after[1]);
      const c0 = crossed(b.total, before[0], after[0]);
      if (c1) budget = { state: c1, cat: t.cat, pct: after[1] / catLimit!, currency: t.currency };
      else if (c0) budget = { state: c0, cat: null, pct: after[0] / b.total, currency: t.currency };
    }
    db.putTx(t);
    if (t.kind !== 'transfer') db.setSetting('lastAcc', t.acc);
    update((x) => ({
      ...x,
      tx: old ? x.tx.map((y) => (y.id === t.id ? t : y)) : [...x.tx, t],
      seq: Math.max(x.seq, t.seq),
      settings: t.kind !== 'transfer' ? { ...x.settings, lastAcc: t.acc } : x.settings,
    }));
    return { budget };
  }, [update]);

  const saveMany = useCallback((drafts: DraftTx[]) => {
    const d = ref.current;
    let seq = d.seq;
    const list: Tx[] = drafts.map((dr) => {
      const acc = d.accounts.find((a) => a.id === dr.acc)!;
      const to = dr.to ? d.accounts.find((a) => a.id === dr.to) : undefined;
      return {
        id: uid(), seq: ++seq, kind: dr.kind, amount: dr.amount, currency: acc.currency, acc: dr.acc,
        cat: dr.kind === 'transfer' ? null : dr.cat, to: dr.kind === 'transfer' ? dr.to : null,
        toAmount: dr.kind === 'transfer' && to ? convert(dr.amount, acc.currency, to.currency, d.settings.rate) : null,
        date: dr.date, note: dr.note.trim(), rec: null,
      };
    });
    db.putTxs(list);
    const lastExp = [...list].reverse().find((t) => t.kind !== 'transfer');
    if (lastExp) db.setSetting('lastAcc', lastExp.acc);
    update((x) => ({
      ...x, tx: [...x.tx, ...list], seq,
      settings: lastExp ? { ...x.settings, lastAcc: lastExp.acc } : x.settings,
    }));
  }, [update]);

  const removeTx = useCallback((id: string) => {
    db.deleteTx(id);
    update((x) => ({ ...x, tx: x.tx.filter((t) => t.id !== id) }));
  }, [update]);

  const saveAccount = useCallback((a: Account) => {
    db.putAccount(a);
    update((x) => ({ ...x, accounts: x.accounts.some((y) => y.id === a.id) ? x.accounts.map((y) => (y.id === a.id ? a : y)) : [...x.accounts, a] }));
  }, [update]);

  /** Only accounts with no records and no recurring items can be removed. */
  const removeAccount = useCallback((id: string) => {
    const d = ref.current;
    if (d.tx.some((t) => t.acc === id || t.to === id) || d.recurring.some((r) => r.acc === id)) return false;
    db.deleteAccount(id);
    update((x) => ({ ...x, accounts: x.accounts.filter((a) => a.id !== id) }));
    return true;
  }, [update]);

  const saveCategory = useCallback((c: Category) => {
    db.putCategory(c);
    update((x) => ({ ...x, categories: x.categories.some((y) => y.id === c.id) ? x.categories.map((y) => (y.id === c.id ? c : y)) : [...x.categories, c] }));
  }, [update]);

  const setBudget = useCallback((cur: Currency, cat: string, amount: number) => {
    db.setBudget(cur, cat, amount);
    update((x) => {
      const b = { total: x.budgets[cur].total, cats: { ...x.budgets[cur].cats } };
      if (cat === '') b.total = amount;
      else if (amount > 0) b.cats[cat] = amount;
      else delete b.cats[cat];
      return { ...x, budgets: { ...x.budgets, [cur]: b } };
    });
  }, [update]);

  const saveRecurring = useCallback((r: Recurring) => {
    db.putRecurring(r);
    update((x) => withRecurring({ ...x, recurring: x.recurring.some((y) => y.id === r.id) ? x.recurring.map((y) => (y.id === r.id ? r : y)) : [...x.recurring, r] }, todayStr()));
  }, [update]);

  const removeRecurring = useCallback((id: string) => {
    db.deleteRecurring(id);
    update((x) => ({ ...x, recurring: x.recurring.filter((r) => r.id !== id) }));
  }, [update]);

  const setSetting = useCallback(<K extends keyof Settings>(key: K, value: Settings[K]) => {
    db.setSetting(key, value == null ? null : typeof value === 'boolean' ? (value ? '1' : '0') : String(value));
    update((x) => ({ ...x, settings: { ...x.settings, [key]: value } }));
  }, [update]);

  const reload = useCallback(() => { update(() => withRecurring(db.loadAll(), todayStr())); setVoice([]); }, [update]);

  const value = useMemo<Store>(() => ({
    data, today, saveTx, saveMany, removeTx, saveAccount, removeAccount, saveCategory, setBudget,
    saveRecurring, removeRecurring, setSetting, reload, voice, setVoice,
  }), [data, today, saveTx, saveMany, removeTx, saveAccount, removeAccount, saveCategory, setBudget, saveRecurring, removeRecurring, setSetting, reload, voice]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const s = useContext(Ctx);
  if (!s) throw new Error('useStore must be used inside StoreProvider');
  return s;
}
