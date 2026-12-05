export type Currency = 'CNY' | 'SGD';
export type Kind = 'expense' | 'income' | 'transfer';
export type CatKind = 'expense' | 'income';
export type AccountType = 'pay' | 'bank' | 'credit' | 'cash';
export type Lang = 'zh' | 'en';

export type Account = {
  id: string;
  zh: string;
  en: string;
  type: AccountType;
  currency: Currency;
  /** Starting balance in cents. */
  start: number;
  sort: number;
};

export type Category = {
  id: string;
  kind: CatKind;
  zh: string;
  en: string;
  color: string;
  hidden: boolean;
  sort: number;
};

export type Tx = {
  id: string;
  seq: number;
  kind: Kind;
  /** Amount in cents, always positive. */
  amount: number;
  /** Currency of `acc`. */
  currency: Currency;
  cat: string | null;
  acc: string;
  /** Transfers only: receiving account and the amount it received, in its currency. */
  to: string | null;
  toAmount: number | null;
  /** YYYY-MM-DD */
  date: string;
  note: string;
  /** Id of the recurring item that created it. */
  rec: string | null;
};

export type Budgets = Record<Currency, { total: number; cats: Record<string, number> }>;

export type Recurring = {
  id: string;
  kind: CatKind;
  amount: number;
  acc: string;
  cat: string;
  /** Day of month, 1-28. */
  day: number;
  note: string;
  on: boolean;
  /** YYYY-MM-DD: nothing before this date is generated. */
  start: string;
  /** YYYY-MM months already generated. */
  done: string[];
};

export type Settings = {
  lang: Lang | 'system';
  theme: 'system' | 'light' | 'dark';
  /** 1 SGD = rate CNY */
  rate: number;
  lastAcc: string | null;
  lastBackup: string | null;
  lockOn: boolean;
};

export type Data = {
  accounts: Account[];
  categories: Category[];
  tx: Tx[];
  budgets: Budgets;
  recurring: Recurring[];
  settings: Settings;
  seq: number;
};

/** A record not yet saved, as used by the add screen and voice entry. */
export type DraftTx = {
  kind: Kind;
  amount: number;
  acc: string;
  to: string | null;
  cat: string | null;
  date: string;
  note: string;
};
