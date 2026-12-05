import type { Account, Category } from '@/lib/types';

export const PALETTE = ['#E07A2F', '#3B82C4', '#C2577F', '#4E9F5C', '#7A6AD8', '#2C9FA3', '#D9A320', '#D2473D', '#5C7CFA', '#1F8A70', '#8A8F98'];

/** First-run accounts, all at zero. The person sets real balances in Me → Accounts. */
export const DEFAULT_ACCOUNTS: Account[] = [
  { id: 'cash', zh: '现金', en: 'Cash', type: 'cash', currency: 'SGD', start: 0, sort: 0 },
  { id: 'card', zh: '信用卡', en: 'Credit card', type: 'credit', currency: 'SGD', start: 0, sort: 1 },
  { id: 'bank', zh: '储蓄卡', en: 'Bank account', type: 'bank', currency: 'SGD', start: 0, sort: 2 },
  { id: 'alipay', zh: '支付宝', en: 'Alipay', type: 'pay', currency: 'CNY', start: 0, sort: 3 },
  { id: 'wechat', zh: '微信支付', en: 'WeChat Pay', type: 'pay', currency: 'CNY', start: 0, sort: 4 },
];

const cat = (kind: Category['kind']) => ([id, zh, en, color]: [string, string, string, number], sort: number): Category =>
  ({ id, kind, zh, en, color: PALETTE[color], hidden: false, sort });

export const DEFAULT_CATEGORIES: Category[] = [
  ...([
    ['food', '餐饮', 'Food', 0], ['transport', '交通', 'Transport', 1], ['shopping', '购物', 'Shopping', 2],
    ['groceries', '买菜', 'Groceries', 3], ['housing', '住房', 'Housing', 4], ['bills', '话费网费', 'Bills', 5],
    ['fun', '娱乐', 'Fun', 6], ['health', '医疗', 'Health', 7], ['study', '学习', 'Study', 8],
    ['travel', '旅行', 'Travel', 9], ['other', '其他', 'Other', 10],
  ] as [string, string, string, number][]).map(cat('expense')),
  ...([
    ['salary', '工资', 'Salary', 3], ['bonus', '奖金', 'Bonus', 6], ['side', '副业', 'Side income', 1],
    ['redpacket', '红包', 'Red packet', 7], ['otherin', '其他', 'Other', 10],
  ] as [string, string, string, number][]).map(cat('income')),
];

export const DEFAULT_RATE = 5.45;
