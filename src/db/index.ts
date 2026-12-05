/**
 * Local SQLite storage. Everything is small, so the app loads it all into
 * memory at start (`loadAll`) and writes each change straight through.
 */
import { openDatabaseSync, type SQLiteDatabase } from 'expo-sqlite';

import type { Account, Budgets, Category, Data, Recurring, Settings, Tx } from '@/lib/types';

import { DEFAULT_ACCOUNTS, DEFAULT_CATEGORIES, DEFAULT_RATE } from './defaults';

const VERSION = 1;
let db: SQLiteDatabase | null = null;

function open() {
  if (db) return db;
  db = openDatabaseSync('lionpanda.db');
  db.execSync('PRAGMA journal_mode = WAL;');
  const v = db.getFirstSync<{ user_version: number }>('PRAGMA user_version')?.user_version ?? 0;
  if (v < 1) {
    db.withTransactionSync(() => {
      db!.execSync(`
        CREATE TABLE IF NOT EXISTS accounts(id TEXT PRIMARY KEY, zh TEXT NOT NULL, en TEXT NOT NULL, type TEXT NOT NULL, currency TEXT NOT NULL, start INTEGER NOT NULL DEFAULT 0, sort INTEGER NOT NULL DEFAULT 0);
        CREATE TABLE IF NOT EXISTS categories(id TEXT PRIMARY KEY, kind TEXT NOT NULL, zh TEXT NOT NULL, en TEXT NOT NULL, color TEXT NOT NULL, hidden INTEGER NOT NULL DEFAULT 0, sort INTEGER NOT NULL DEFAULT 0);
        CREATE TABLE IF NOT EXISTS tx(id TEXT PRIMARY KEY, seq INTEGER NOT NULL, kind TEXT NOT NULL, amount INTEGER NOT NULL, currency TEXT NOT NULL, cat TEXT, acc TEXT NOT NULL, to_acc TEXT, to_amount INTEGER, date TEXT NOT NULL, note TEXT NOT NULL DEFAULT '', rec TEXT);
        CREATE INDEX IF NOT EXISTS tx_date ON tx(date);
        CREATE TABLE IF NOT EXISTS budgets(currency TEXT NOT NULL, cat TEXT NOT NULL, amount INTEGER NOT NULL, PRIMARY KEY(currency, cat));
        CREATE TABLE IF NOT EXISTS recurring(id TEXT PRIMARY KEY, kind TEXT NOT NULL, amount INTEGER NOT NULL, acc TEXT NOT NULL, cat TEXT NOT NULL, day INTEGER NOT NULL, note TEXT NOT NULL DEFAULT '', on_ INTEGER NOT NULL DEFAULT 1, start TEXT NOT NULL, done TEXT NOT NULL DEFAULT '[]');
        CREATE TABLE IF NOT EXISTS settings(key TEXT PRIMARY KEY, value TEXT NOT NULL);
      `);
      seedDefaults(db!);
      db!.execSync(`PRAGMA user_version = ${VERSION}`);
    });
  }
  return db;
}

function seedDefaults(d: SQLiteDatabase) {
  DEFAULT_ACCOUNTS.forEach((a) => putAccount(a, d));
  DEFAULT_CATEGORIES.forEach((c) => putCategory(c, d));
  setSetting('rate', String(DEFAULT_RATE), d);
}

type TxRow = { id: string; seq: number; kind: Tx['kind']; amount: number; currency: Tx['currency']; cat: string | null; acc: string; to_acc: string | null; to_amount: number | null; date: string; note: string; rec: string | null };
type RecRow = Omit<Recurring, 'on' | 'done'> & { on_: number; done: string };

export function loadAll(): Data {
  const d = open();
  const accounts = d.getAllSync<Account>('SELECT * FROM accounts ORDER BY sort, rowid');
  const categories = d
    .getAllSync<Omit<Category, 'hidden'> & { hidden: number }>('SELECT * FROM categories ORDER BY sort, rowid')
    .map((c) => ({ ...c, hidden: !!c.hidden }));
  const tx = d.getAllSync<TxRow>('SELECT * FROM tx').map(
    (r): Tx => ({ id: r.id, seq: r.seq, kind: r.kind, amount: r.amount, currency: r.currency, cat: r.cat, acc: r.acc, to: r.to_acc, toAmount: r.to_amount, date: r.date, note: r.note, rec: r.rec }),
  );
  const budgets: Budgets = { SGD: { total: 0, cats: {} }, CNY: { total: 0, cats: {} } };
  d.getAllSync<{ currency: 'SGD' | 'CNY'; cat: string; amount: number }>('SELECT * FROM budgets').forEach((b) => {
    if (!budgets[b.currency]) return;
    if (b.cat === '') budgets[b.currency].total = b.amount;
    else budgets[b.currency].cats[b.cat] = b.amount;
  });
  const recurring = d
    .getAllSync<RecRow>('SELECT * FROM recurring ORDER BY rowid')
    .map(({ on_, done, ...r }) => ({ ...r, on: !!on_, done: safeJson<string[]>(done, []) }));
  const kv = Object.fromEntries(d.getAllSync<{ key: string; value: string }>('SELECT * FROM settings').map((r) => [r.key, r.value]));
  const settings: Settings = {
    lang: (kv.lang as Settings['lang']) || 'system',
    theme: (kv.theme as Settings['theme']) || 'system',
    rate: parseFloat(kv.rate) || DEFAULT_RATE,
    lastAcc: kv.lastAcc || null,
    lastBackup: kv.lastBackup || null,
    lockOn: kv.lockOn === '1',
  };
  const seq = tx.reduce((m, t) => Math.max(m, t.seq), 0);
  return { accounts, categories, tx, budgets, recurring, settings, seq };
}

function safeJson<T>(s: string, fallback: T): T {
  try { return JSON.parse(s) as T; } catch { return fallback; }
}

export function putAccount(a: Account, d = open()) {
  d.runSync('INSERT OR REPLACE INTO accounts(id, zh, en, type, currency, start, sort) VALUES (?,?,?,?,?,?,?)', a.id, a.zh, a.en, a.type, a.currency, a.start, a.sort);
}
export const deleteAccount = (id: string) => open().runSync('DELETE FROM accounts WHERE id = ?', id);

export function putCategory(c: Category, d = open()) {
  d.runSync('INSERT OR REPLACE INTO categories(id, kind, zh, en, color, hidden, sort) VALUES (?,?,?,?,?,?,?)', c.id, c.kind, c.zh, c.en, c.color, c.hidden ? 1 : 0, c.sort);
}

export function putTx(t: Tx, d = open()) {
  d.runSync(
    'INSERT OR REPLACE INTO tx(id, seq, kind, amount, currency, cat, acc, to_acc, to_amount, date, note, rec) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)',
    t.id, t.seq, t.kind, t.amount, t.currency, t.cat, t.acc, t.to, t.toAmount, t.date, t.note, t.rec,
  );
}
export const deleteTx = (id: string) => open().runSync('DELETE FROM tx WHERE id = ?', id);

export function putTxs(list: Tx[]) {
  const d = open();
  d.withTransactionSync(() => list.forEach((t) => putTx(t, d)));
}

export function setBudget(currency: string, cat: string, amount: number) {
  if (amount > 0) open().runSync('INSERT OR REPLACE INTO budgets(currency, cat, amount) VALUES (?,?,?)', currency, cat, amount);
  else open().runSync('DELETE FROM budgets WHERE currency = ? AND cat = ?', currency, cat);
}

export function putRecurring(r: Recurring, d = open()) {
  d.runSync(
    'INSERT OR REPLACE INTO recurring(id, kind, amount, acc, cat, day, note, on_, start, done) VALUES (?,?,?,?,?,?,?,?,?,?)',
    r.id, r.kind, r.amount, r.acc, r.cat, r.day, r.note, r.on ? 1 : 0, r.start, JSON.stringify(r.done),
  );
}
export const deleteRecurring = (id: string) => open().runSync('DELETE FROM recurring WHERE id = ?', id);

export function setSetting(key: string, value: string | null, d = open()) {
  if (value == null) d.runSync('DELETE FROM settings WHERE key = ?', key);
  else d.runSync('INSERT OR REPLACE INTO settings(key, value) VALUES (?,?)', key, value);
}

/** Backups: the whole database as one JSON object. */
export const BACKUP_FORMAT = 'lionpanda-backup';

export function exportJson(data: Data) {
  const { settings, ...rest } = data;
  const { lockOn: _lock, ...portable } = settings;
  return JSON.stringify({ format: BACKUP_FORMAT, version: VERSION, exportedAt: new Date().toISOString(), ...rest, settings: portable }, null, 1);
}

/** Replaces everything with a backup. Throws if the file isn't a backup. */
export function importJson(text: string) {
  const b = JSON.parse(text);
  if (b?.format !== BACKUP_FORMAT || !Array.isArray(b.accounts) || !Array.isArray(b.tx)) throw new Error('not_backup');
  const d = open();
  d.withTransactionSync(() => {
    d.execSync('DELETE FROM accounts; DELETE FROM categories; DELETE FROM tx; DELETE FROM budgets; DELETE FROM recurring;');
    (b.accounts as Account[]).forEach((a) => putAccount(a, d));
    (b.categories as Category[]).forEach((c) => putCategory(c, d));
    (b.tx as Tx[]).forEach((t) => putTx(t, d));
    (['SGD', 'CNY'] as const).forEach((cur) => {
      const bc = b.budgets?.[cur];
      if (!bc) return;
      if (bc.total) d.runSync('INSERT INTO budgets VALUES (?,?,?)', cur, '', bc.total);
      Object.entries(bc.cats || {}).forEach(([cat, amt]) => d.runSync('INSERT INTO budgets VALUES (?,?,?)', cur, cat, amt as number));
    });
    (b.recurring as Recurring[] | undefined)?.forEach((r) => putRecurring(r, d));
    const s = b.settings || {};
    ['lang', 'theme', 'rate', 'lastAcc'].forEach((k) => { if (s[k] != null) setSetting(k, String(s[k]), d); });
  });
}

/** Deletes every record and resets accounts and categories to the defaults. Keeps language, theme and lock. */
export function eraseAll() {
  const d = open();
  d.withTransactionSync(() => {
    d.execSync('DELETE FROM accounts; DELETE FROM categories; DELETE FROM tx; DELETE FROM budgets; DELETE FROM recurring;');
    DEFAULT_ACCOUNTS.forEach((a) => putAccount(a, d));
    DEFAULT_CATEGORIES.forEach((c) => putCategory(c, d));
    setSetting('lastAcc', null, d);
  });
}
