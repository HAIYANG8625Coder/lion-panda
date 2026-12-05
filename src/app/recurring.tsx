import { useState } from 'react';
import { Alert, Pressable, View } from 'react-native';

import { Btn, Card, CatIcon, Chip, Chips, Field, Group, Seg, SubPage, Toggle, Txt, useToast } from '@/components/ui';
import { useTheme } from '@/hooks/use-theme';
import { useI18n } from '@/i18n';
import { nextRun } from '@/lib/calc';
import { money, parseCents } from '@/lib/money';
import type { CatKind } from '@/lib/types';
import { uid, useStore } from '@/store';

export default function RecurringScreen() {
  const { data, today, saveRecurring, removeRecurring } = useStore();
  const { L, nm } = useI18n();
  const c = useTheme();
  const toast = useToast();
  const [kind, setKind] = useState<CatKind>('expense');
  const [note, setNote] = useState('');
  const [amt, setAmt] = useState('');
  const [day, setDay] = useState('1');
  const [acc, setAcc] = useState(data.accounts[0]?.id ?? '');
  const cats = data.categories.filter((x) => x.kind === kind && !x.hidden);
  const [cat, setCat] = useState(cats[0]?.id ?? '');
  const catOk = cats.some((x) => x.id === cat) ? cat : cats[0]?.id ?? '';

  const add = () => {
    const amount = parseCents(amt);
    const d = Math.round(Number(day));
    if (!amount) return toast(L('先填金额', 'Enter an amount first'));
    if (!(d >= 1 && d <= 28)) return toast(L('日期填 1 到 28', 'Use a day from 1 to 28'));
    if (!acc || !catOk) return toast(L('选好账户和分类', 'Pick an account and a category'));
    const r = { id: uid(), kind, amount, acc, cat: catOk, day: d, note: note.trim(), on: true, start: today, done: [] };
    saveRecurring(r);
    setNote(''); setAmt('');
    const next = nextRun(r, today);
    toast(next ? L(`已添加，下次 ${next}`, `Added. Next one on ${next}`) : L('已添加', 'Added'));
  };

  return (
    <SubPage>
      <Txt type="small" color="textSecondary">{L('每月到了这一天，会自动记一笔。适合房租、订阅、话费、工资。', 'Each month on its day, the app adds the record for you. Good for rent, subscriptions, phone bills and salary.')}</Txt>
      <Group>
        {data.recurring.length ? data.recurring.map((r, i) => {
          const a = data.accounts.find((x) => x.id === r.acc), cc = data.categories.find((x) => x.id === r.cat);
          return (
            <View key={r.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingVertical: 10, borderBottomWidth: i === data.recurring.length - 1 ? 0 : 0.5, borderBottomColor: c.line }}>
              <CatIcon cat={cc} />
              <View style={{ flex: 1 }}>
                <Txt numberOfLines={1}>{r.note || nm(cc)}</Txt>
                <Txt type="caption" color="textSecondary" numberOfLines={1}>{L(`每月 ${r.day} 日`, `Monthly on day ${r.day}`)} · {nm(a)}</Txt>
                <Txt type="amount" color={r.kind === 'expense' ? 'expense' : 'income'} style={{ fontSize: 13 }}>{a ? money(r.amount, a.currency, r.kind === 'expense' ? '-' : '+') : ''}</Txt>
              </View>
              <Toggle label={L('开启', 'On')} value={r.on} onChange={(on) => saveRecurring({ ...r, on, ...(on ? { start: today } : {}) })} />
              <Pressable hitSlop={8} accessibilityLabel={L('删除', 'Delete')} onPress={() => Alert.alert(L('删除这个定期项目？', 'Delete this recurring item?'), L('以后不会再自动记账，已经生成的记录保留。', 'It stops adding records. The ones it already added stay.'), [
                { text: L('取消', 'Cancel'), style: 'cancel' },
                { text: L('删除', 'Delete'), style: 'destructive', onPress: () => removeRecurring(r.id) },
              ])}>
                <Txt color="textSecondary" style={{ fontSize: 20 }}>×</Txt>
              </Pressable>
            </View>
          );
        }) : <Txt type="small" color="textSecondary" style={{ textAlign: 'center', padding: 20 }}>{L('还没有定期项目', 'No recurring items yet')}</Txt>}
      </Group>

      <Card>
        <Txt type="heading">{L('添加定期项目', 'Add a recurring item')}</Txt>
        <Seg options={[['expense', L('支出', 'Expense')], ['income', L('收入', 'Income')]]} value={kind} onChange={setKind} />
        <Field label={L('备注', 'Note')} value={note} onChangeText={setNote} placeholder={L('例如：房租', 'e.g. Rent')} />
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Field label={L('金额', 'Amount')} value={amt} onChangeText={setAmt} keyboardType="decimal-pad" placeholder="0.00" />
          <Field label={L('每月几号（1-28）', 'Day (1-28)')} value={day} onChangeText={setDay} keyboardType="number-pad" maxLength={2} />
        </View>
        <Txt type="caption" color="textSecondary">{L('账户', 'Account')}</Txt>
        <Chips>{data.accounts.map((a) => <Chip key={a.id} label={nm(a)} sub={a.currency} on={acc === a.id} onPress={() => setAcc(a.id)} />)}</Chips>
        <Txt type="caption" color="textSecondary">{L('分类', 'Category')}</Txt>
        <Chips>{cats.map((x) => <Chip key={x.id} label={nm(x)} on={catOk === x.id} onPress={() => setCat(x.id)} />)}</Chips>
        <Btn label={L('添加', 'Add')} onPress={add} />
      </Card>
    </SubPage>
  );
}
