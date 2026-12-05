import { DEFAULT_ACCOUNTS, DEFAULT_CATEGORIES } from '../src/db/defaults';
import { balance, crossed, dueRecurring, nextRun, spent } from '../src/lib/calc';
import { toCsv } from '../src/lib/csv';
import { convert, money } from '../src/lib/money';
import type { Data, Tx } from '../src/lib/types';
import { cnToNum, parseVoice } from '../src/lib/voice-parse';

let fails = 0;
const eq = (name: string, got: unknown, want: unknown) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) fails++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok ? '' : `\n      got ${JSON.stringify(got)}\n     want ${JSON.stringify(want)}`}`);
};

const today = '2026-12-05'; // a Saturday
const accounts = [...DEFAULT_ACCOUNTS, { id: 'dbs', zh: 'DBS 储蓄', en: 'DBS savings', type: 'bank' as const, currency: 'SGD' as const, start: 0, sort: 9 }];
const ctx = { accounts, categories: DEFAULT_CATEGORIES, lastAcc: null, lang: 'zh' as const, today };
const p = (s: string) => parseVoice(s, ctx).map((x) => x.err ? `ERR` : `${x.kind}|${x.amount}|${x.acc}|${x.to ?? ''}|${x.cat ?? ''}|${x.date}|${x.note}`);

eq('cnToNum 十八', cnToNum('十八'), 18);
eq('cnToNum 两百五', cnToNum('两百五'), 250);
eq('cnToNum 三千五', cnToNum('三千五'), 3500);
eq('cnToNum 一百零五', cnToNum('一百零五'), 105);
eq('cnToNum 一万二', cnToNum('一万二'), 12000);

eq('午饭 12块5 信用卡', p('午饭 12块5 信用卡'), ['expense|1250|card||food|2026-12-05|午饭']);
eq('昨天打车十八块', p('昨天打车十八块'), ['expense|1800|card||transport|2026-12-04|打车']);
eq('three in one', p('早餐三块五，咖啡4块，晚上吃火锅两百五'), [
  'expense|350|card||food|2026-12-05|早餐', 'expense|400|card||food|2026-12-05|咖啡', 'expense|25000|card||food|2026-12-05|晚上吃火锅']);
eq('transfer DBS→支付宝', p('从 DBS 转 500 到支付宝'), ['transfer|50000|dbs|alipay||2026-12-05|']);
eq('salary 新币', p('收到工资 5200 新币'), ['income|520000|bank||salary|2026-12-05|工资']);
eq('淘宝 人民币', p('淘宝买衣服 199 人民币'), ['expense|19900|alipay||shopping|2026-12-05|淘宝买衣服']);
eq('english + shared cash', p('Lunch 12.50 and Grab 8 with cash'), ['expense|1250|cash||food|2026-12-05|Lunch', 'expense|800|cash||transport|2026-12-05|Grab']);
eq('上周五', p('上周五看电影 25 刀 现金'), ['expense|2500|cash||fun|2026-11-27|看电影']);
eq('3号', p('3号 医院看病 120 新币'), ['expense|12000|card||health|2026-12-03|医院看病']);
eq('thousands comma', p('spent $1,200 on rent yesterday'), ['expense|120000|card||housing|2026-12-04|rent']);
eq('no amount', p('买了一杯奶茶'), ['ERR']);
eq('currency beats shared account', p('午饭 12块5 信用卡，昨天打车十八块，淘宝买衣服 199 人民币'), ['expense|1250|card||food|2026-12-05|午饭', 'expense|1800|card||transport|2026-12-04|打车', 'expense|19900|alipay||shopping|2026-12-05|淘宝买衣服']);
eq('wechat 6块8', p('星巴克 6块8 用微信'), ['expense|680|wechat||food|2026-12-05|星巴克']);

eq('convert SGD→CNY', convert(50000, 'SGD', 'CNY', 5.45), 272500);
eq('money', money(-123456, 'SGD'), '-S$1,234.56');

const tx: Tx[] = [
  { id: 'a', seq: 1, kind: 'expense', amount: 1000, currency: 'SGD', cat: 'food', acc: 'card', to: null, toAmount: null, date: '2026-12-01', note: '', rec: null },
  { id: 'b', seq: 2, kind: 'income', amount: 500000, currency: 'SGD', cat: 'salary', acc: 'bank', to: null, toAmount: null, date: '2026-11-25', note: '', rec: null },
  { id: 'c', seq: 3, kind: 'transfer', amount: 10000, currency: 'SGD', cat: null, acc: 'bank', to: 'alipay', toAmount: 54500, date: '2026-12-02', note: '', rec: null },
];
eq('balance bank', balance(accounts.find((a) => a.id === 'bank')!, tx), 490000);
eq('balance alipay', balance(accounts.find((a) => a.id === 'alipay')!, tx), 54500);
eq('balance card', balance(accounts.find((a) => a.id === 'card')!, tx), -1000);
eq('spent Dec SGD', spent(tx, 'SGD', '2026-12'), 1000);
eq('crossed 80%', crossed(10000, 7000, 8500), 'warn');
eq('crossed 100%', crossed(10000, 9000, 10500), 'over');
eq('crossed none', crossed(10000, 8500, 9000), null);

const data: Data = {
  accounts, categories: DEFAULT_CATEGORIES, tx: [], seq: 0, settings: { lang: 'zh', theme: 'system', rate: 5.45, lastAcc: null, lastBackup: null, lockOn: false },
  budgets: { SGD: { total: 0, cats: {} }, CNY: { total: 0, cats: {} } },
  recurring: [{ id: 'r', kind: 'expense', amount: 160000, acc: 'bank', cat: 'housing', day: 1, note: 'Rent', on: true, start: '2026-10-15', done: [] }],
};
let n = 0;
const due = dueRecurring(data, today, () => 'id' + ++n);
eq('recurring dates', due.tx.map((t) => t.date), ['2026-11-01', '2026-12-01']);
eq('recurring done', due.recurring[0].done, ['2026-11', '2026-12']);
eq('recurring again adds none', dueRecurring({ ...data, recurring: due.recurring }, today, () => 'x').tx.length, 0);
eq('next run', nextRun(due.recurring[0], today), '2027-01-01');

const csv = toCsv([...tx, { ...tx[0], id: 'q', seq: 9, note: 'say "hi", ok' }], accounts, DEFAULT_CATEGORIES, 'en');
eq('csv header', csv.split('\n')[0], 'date,type,amount,currency,category,account,to_account,to_amount,note');
eq('csv quoting', csv.split('\n')[3], '2026-12-01,expense,10.00,SGD,Food,Credit card,,,"say ""hi"", ok"');
eq('csv transfer', csv.split('\n')[4], '2026-12-02,transfer,100.00,SGD,,Bank account,Alipay,545.00,');

console.log(fails ? `\n${fails} FAILED` : '\nALL PASSED');
process.exit(fails ? 1 : 0);
