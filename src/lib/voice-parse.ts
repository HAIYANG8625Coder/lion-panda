/**
 * Turns a spoken or typed sentence into records, e.g.
 * "午饭 12块5 信用卡，昨天打车十八块" -> two expenses.
 * Pure: everything it needs comes in through `ctx`.
 */
import { ymd } from './dates';
import type { Account, AccountType, Category, CatKind, Currency, Kind, Lang } from './types';

export type VoiceItem = {
  raw: string;
  /** Set when the segment can't become a record. */
  err?: string;
  kind: Kind;
  amount: number;
  acc: string;
  to: string | null;
  cat: string | null;
  date: string;
  note: string;
  warn: string[];
  guessAcc?: boolean;
  /** Currency said out loud ("人民币", "S$"), if any. */
  cur?: Currency | null;
  accWarn?: string;
};

export type ParseCtx = {
  accounts: Account[];
  categories: Category[];
  lastAcc: string | null;
  lang: Lang;
  today: string;
};

const CN: Record<string, number> = { 零: 0, 〇: 0, 一: 1, 二: 2, 两: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9 };
const CNU: Record<string, number> = { 十: 10, 百: 100, 千: 1000, 万: 10000 };

/** Chinese numerals to a number: 十八 -> 18, 两百五 -> 250, 三千五 -> 3500. */
export function cnToNum(s: string) {
  let total = 0, sec = 0, num = 0, last = 1;
  const a = Array.from(s);
  a.forEach((ch) => {
    if (ch in CN) num = CN[ch];
    else {
      const u = CNU[ch];
      if (u === 10000) { total += (sec + num) * u; sec = 0; }
      else sec += (num || (u === 10 ? 1 : 0)) * u;
      num = 0;
      last = u;
    }
  });
  if (num) sec += last >= 100 && a.length > 1 && a[a.length - 2] in CNU ? (num * last) / 10 : num;
  return total + sec;
}

type Amount = { v: number; strong: boolean; cur: Currency | null; start: number; end: number };

const AMT_RE =
  /(S\$|\$|¥|￥)?\s*(\d+(?:\.\d+)?|[零〇一二两三四五六七八九十百千万]+)\s*(块钱|块|元|刀|毛|角|新币|新元|新加坡元|人民币|dollars?|bucks|sgd|rmb|cny|yuan)?/gi;

export function findAmounts(s: string): Amount[] {
  const out: Amount[] = [];
  AMT_RE.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = AMT_RE.exec(s))) {
    const pre = m[1] || '', n = m[2], unit = (m[3] || '').toLowerCase();
    let end = m.index + m[0].length;
    let v = /^[\d.]+$/.test(n) ? parseFloat(n) : cnToNum(n);
    if (unit === '毛' || unit === '角') v = v / 10;
    if (['块', '块钱', '元', '刀'].includes(unit)) {
      // "12块5" / "三块五毛"
      const t = s.slice(end).match(/^\s*([0-9一二两三四五六七八九])(?![0-9])\s*(毛|角)?/);
      if (t) { v += (/\d/.test(t[1]) ? +t[1] : CN[t[1]]) / 10; end += t[0].length; }
    }
    const strong = !!(pre || unit);
    const next = s.slice(end).trimStart()[0] || '';
    if (!strong && /[号日点月杯个次天位张件瓶岁斤份碗]/.test(next)) continue; // "一杯", "3号"
    if (!strong && /^[一两]$/.test(n)) continue;
    if (!(v > 0)) continue;
    let cur: Currency | null = null;
    if (/\$/.test(pre) || /新币|新元|新加坡元|sgd|dollar|bucks/.test(unit)) cur = 'SGD';
    if (/¥|￥/.test(pre) || /人民币|rmb|cny|yuan/.test(unit)) cur = 'CNY';
    out.push({ v, strong, cur, start: m.index, end });
  }
  return out;
}

const escRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export function parseDate(s: string, today: string): { date: string; re: RegExp | null } {
  const t = new Date(today + 'T00:00:00');
  const back = (n: number) => { const d = new Date(t); d.setDate(d.getDate() - n); return ymd(d); };
  let m: RegExpMatchArray | null;
  if ((m = s.match(/大前天|前天|day before yesterday/i)))
    return { date: back(m[0] === '大前天' ? 3 : 2), re: /大前天|前天|day before yesterday/gi };
  if (/昨天|昨晚|昨日|yesterday|last night/i.test(s)) return { date: back(1), re: /昨天|昨晚|昨日|yesterday|last night/gi };
  if (/今天|今晚|今早|today|tonight|this morning/i.test(s)) return { date: today, re: /今天|今晚|今早|today|tonight|this morning/gi };
  const EN = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
  const weekday = (dow: number, lastWeek: boolean) => {
    if (lastWeek) { const mon = (t.getDay() + 6) % 7; return back(mon + 7 - ((dow + 6) % 7)); }
    return back((t.getDay() - dow + 7) % 7);
  };
  if ((m = s.match(/(上)?(?:周|星期|礼拜)([一二三四五六日天])/)))
    return { date: weekday(m[2] === '天' ? 0 : '日一二三四五六'.indexOf(m[2]), !!m[1]), re: new RegExp(escRe(m[0]), 'g') };
  if ((m = s.match(/(last\s+|on\s+)?(sunday|monday|tuesday|wednesday|thursday|friday|saturday)/i))) {
    const dow = EN.indexOf(m[2].toLowerCase());
    const last = /last/i.test(m[1] || '');
    return { date: last ? back((t.getDay() - dow + 7) % 7 || 7) : weekday(dow, false), re: new RegExp(escRe(m[0]), 'gi') };
  }
  if ((m = s.match(/(\d{1,2}|[一二三四五六七八九十]{1,3})\s*(?:号|日)/)) || (m = s.match(/(?:on\s+)?the\s+(\d{1,2})(?:st|nd|rd|th)?\b/i))) {
    const d = /\d/.test(m[1]) ? +m[1] : cnToNum(m[1]);
    if (d >= 1 && d <= 31) {
      let x = new Date(t.getFullYear(), t.getMonth(), d);
      if (d > t.getDate()) x = new Date(t.getFullYear(), t.getMonth() - 1, d);
      return { date: ymd(x), re: new RegExp(escRe(m[0]), 'gi') };
    }
  }
  return { date: today, re: null };
}

const CATKW: Record<CatKind, [string, RegExp][]> = {
  expense: [
    ['bills', /话费|电话费|网费|宽带|手机费|phone bill|internet|singtel|starhub/],
    ['housing', /房租|租金|水电|物业|rent|utilities/],
    ['groceries', /买菜|超市|菜市场|水果|蔬菜|fairprice|ntuc|giant|cold storage|sheng siong|grocer|supermarket/],
    ['transport', /打车|地铁|公交|巴士|的士|出租车|加油|停车|grab|gojek|taxi|mrt|\bbus\b|uber|ez-?link|petrol|parking/],
    ['health', /药|医院|看病|诊所|牙医|体检|doctor|clinic|medicine|pharmacy|guardian|watsons|dentist|hospital/],
    ['study', /买书|课|学费|培训|考试|book|course|class|tuition/],
    ['travel', /机票|酒店|旅行|旅游|签证|flight|hotel|trip|travel|airbnb/],
    ['fun', /电影|游戏|ktv|唱歌|演唱会|netflix|spotify|disney|movie|game|concert|cinema/],
    ['food', /饭|餐|吃|早点|夜宵|宵夜|咖啡|奶茶|外卖|面|瑞幸|星巴克|麦当劳|kopi|coffee|lunch|dinner|breakfast|brunch|food|meal|restaurant|hawker|bubble tea|starbucks|mcdonald|kfc/],
    ['shopping', /购物|淘宝|京东|拼多多|衣服|鞋|化妆品|shopee|lazada|amazon|uniqlo|clothes|shoes|shopping|买/],
  ],
  income: [
    ['salary', /工资|薪水|薪资|salary|paycheck|payroll|got paid/],
    ['bonus', /奖金|年终|bonus/],
    ['side', /稿费|副业|兼职|外快|freelance|side/],
    ['redpacket', /红包|ang ?bao|hong ?bao|red packet/],
  ],
};

/** Brands people say instead of an account's full name. */
const BRANDS = [
  ['支付宝', 'alipay', 'zfb'], ['微信', 'wechat', 'weixin'], ['招商', '招行', 'cmb'],
  ['dbs', '星展', 'posb'], ['ocbc', '华侨银行'], ['uob', '大华银行'], ['工商', '工行', 'icbc'], ['建设银行', '建行', 'ccb'],
];
const TYPE_ALIAS: Record<AccountType, string[]> = {
  credit: ['信用卡', 'credit card', 'visa', 'mastercard'],
  cash: ['现金', 'cash'],
  pay: [],
  bank: ['储蓄卡', '借记卡', 'debit card'],
};

function aliases(a: Account, accounts: Account[]) {
  const names = [a.zh, a.en].filter(Boolean).map((x) => x.toLowerCase());
  const out = new Set(names);
  BRANDS.forEach((b) => { if (b.some((x) => names.some((n) => n.includes(x)))) b.forEach((x) => out.add(x)); });
  if (accounts.filter((x) => x.type === a.type).length === 1) TYPE_ALIAS[a.type].forEach((x) => out.add(x));
  return [...out];
}

function findCat(lw: string, kind: CatKind, cats: Category[]) {
  const vis = cats.filter((c) => c.kind === kind && !c.hidden);
  const byName = vis.find((c) => [c.zh, c.en].some((n) => n && n.length >= 2 && lw.includes(n.toLowerCase())));
  if (byName) return byName.id;
  const hit = CATKW[kind].find(([id, re]) => re.test(lw) && vis.some((c) => c.id === id));
  return hit ? hit[0] : null;
}

const T = (lang: Lang, zh: string, en: string) => (lang === 'zh' ? zh : en);
const blankOut = (s: string, a: number, b: number) => s.slice(0, a) + ' '.repeat(b - a) + s.slice(b);
const nm = (o: { zh: string; en: string }, lang: Lang) => (lang === 'zh' ? o.zh : o.en);

function pickDefault(ctx: ParseCtx, kind: CatKind, want: Currency) {
  const last = ctx.accounts.find((a) => a.id === ctx.lastAcc);
  if (kind === 'expense' && last && last.currency === want) return last;
  const order: AccountType[] = kind === 'income' ? ['bank', 'pay', 'cash', 'credit'] : ['credit', 'pay', 'cash', 'bank'];
  for (const t of order) {
    const a = ctx.accounts.find((x) => x.currency === want && x.type === t);
    if (a) return a;
  }
  return ctx.accounts.find((a) => a.currency === want) || ctx.accounts[0];
}

export function parseSegment(seg: string, ctx: ParseCtx): VoiceItem {
  const { lang } = ctx;
  let w = seg;
  const dt = parseDate(w, ctx.today);
  if (dt.re) w = w.replace(dt.re, (x) => ' '.repeat(x.length));
  const amts = findAmounts(w);
  const pick = amts.filter((a) => a.strong).pop() || amts[amts.length - 1];
  const empty = { kind: 'expense' as Kind, amount: 0, acc: '', to: null, cat: null, date: dt.date, note: '', warn: [] };
  if (!pick) return { raw: seg, err: T(lang, '没听到金额，没法记', 'No amount heard, so this can’t be saved'), ...empty };
  if (!ctx.accounts.length) return { raw: seg, err: T(lang, '先添加一个账户', 'Add an account first'), ...empty };
  w = blankOut(w, pick.start, pick.end);
  const lw = w.toLowerCase();

  const found: { a: Account; i: number; n: string }[] = [];
  ctx.accounts.forEach((a) => {
    let best = -1, bn = '';
    aliases(a, ctx.accounts).forEach((n) => {
      const i = lw.indexOf(n);
      if (i >= 0 && (best < 0 || i < best || (i === best && n.length > bn.length))) { best = i; bn = n; }
    });
    if (best >= 0) found.push({ a, i: best, n: bn });
  });
  found.sort((x, y) => x.i - y.i);

  const cur: Currency | null =
    pick.cur || (/人民币|rmb|cny|yuan/.test(lw) ? 'CNY' : /新币|新元|sgd|新加坡/.test(lw) ? 'SGD' : null);
  const warn: string[] = [];
  let kind: Kind = 'expense';
  let acc: Account;
  let to: Account | null = null;
  let guessAcc = false, accWarn = '';
  if (found.length >= 2 && /转|换汇|充值|transfer|top ?up|move/.test(lw)) {
    kind = 'transfer'; acc = found[0].a; to = found[1].a;
  } else {
    if (/工资|薪水|薪资|收入|收到|进账|奖金|稿费|退款|赚|salary|income|got paid|received|bonus|refund|earned|红包/.test(lw) &&
      !/发红包|给.{0,6}红包|送|send|gave/.test(lw)) kind = 'income';
    if (found[0]) acc = found[0].a;
    else {
      const last = ctx.accounts.find((a) => a.id === ctx.lastAcc);
      acc = pickDefault(ctx, kind as CatKind, cur || (last ? last.currency : 'SGD'));
      guessAcc = true;
      accWarn = T(lang, `没说账户，先用${nm(acc, lang)}`, `No account said, using ${nm(acc, lang)}`);
      warn.push(accWarn);
    }
    if (cur && cur !== acc.currency)
      warn.push(T(lang, `${nm(acc, lang)}是 ${acc.currency} 账户，按 ${acc.currency} 记`, `${nm(acc, lang)} is in ${acc.currency}, so it’s recorded in ${acc.currency}`));
  }

  let cat: string | null = null;
  if (kind !== 'transfer') {
    const k = kind as CatKind;
    cat = findCat(lw, k, ctx.categories);
    if (!cat) {
      const fallback = k === 'expense' ? 'other' : 'otherin';
      const fb = ctx.categories.find((c) => c.id === fallback && !c.hidden) || ctx.categories.find((c) => c.kind === k && !c.hidden);
      cat = fb ? fb.id : null;
      warn.push(T(lang, '分类没听出来，先放「其他」', 'Category unclear, put in Other'));
    }
  }

  let n = w;
  found.forEach((f) => { n = n.replace(new RegExp(escRe(f.n), 'gi'), ' '); });
  n = n
    .replace(/花了|花费|花|用了|用|付了|付款|付|刷了|刷|一共|总共|大概|左右|从|转账|转到|转给|转入|转去|换汇|充值|转|到|收到|进账|了|的|在|新币|人民币/g, ' ')
    .replace(/\b(spent|spend|paid|pay|for|on|with|using|via|by|my|from|to|the|a|an|transfer(?:red)?|top ?up|got|received|i)\b/gi, ' ')
    .replace(/[，,。.!！?？:：\s]+/g, ' ')
    .trim();

  return {
    raw: seg, kind, amount: Math.round(pick.v * 100), acc: acc.id, to: to ? to.id : null, cat, cur,
    date: dt.date, note: n.slice(0, 24), warn, guessAcc, accWarn,
  };
}

export function parseVoice(text: string, ctx: ParseCtx): VoiceItem[] {
  const parts = text
    .replace(/(\d),(\d{3})/g, '$1$2')
    .split(/[，,；;。！!？?\n]+|\s+and\s+|\s*然后\s*|\s*还有\s*|\s*另外\s*/i)
    .map((x) => x.trim())
    .filter(Boolean);
  // A part without an amount ("用信用卡") belongs to the record before it.
  const segs: string[] = [];
  let carry = '';
  parts.forEach((p) => {
    const d = parseDate(p, ctx.today);
    const w = d.re ? p.replace(d.re, (x) => ' '.repeat(x.length)) : p;
    if (findAmounts(w).length) { segs.push(carry ? carry + ' ' + p : p); carry = ''; }
    else if (segs.length) segs[segs.length - 1] += ' ' + p;
    else carry = carry ? carry + ' ' + p : p;
  });
  if (carry) segs.push(carry);
  const items = segs.map((s) => parseSegment(s, ctx));
  // One account said anywhere in the sentence applies to the records that named none.
  const said = [...new Set(items.filter((x) => !x.err && x.kind !== 'transfer' && !x.guessAcc).map((x) => x.acc))];
  if (said.length === 1) {
    const kindOfSaid = items.find((y) => y.acc === said[0] && !y.guessAcc)!.kind;
    const saidCur = ctx.accounts.find((a) => a.id === said[0])?.currency;
    items.forEach((x) => {
      // Never move a record into an account of another currency than the one spoken ("199 人民币").
      if (x.guessAcc && x.kind === kindOfSaid && (!x.cur || x.cur === saidCur)) {
        x.acc = said[0];
        x.guessAcc = false;
        x.warn = x.warn.filter((w) => w !== x.accWarn);
      }
    });
  }
  return items;
}

