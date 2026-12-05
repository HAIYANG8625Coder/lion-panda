import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, View } from 'react-native';

import { AccIcon, Btn, Card, Chip, Chips, Field, Group, Item, SubPage, Txt, useToast } from '@/components/ui';
import { useI18n } from '@/i18n';
import { balance } from '@/lib/calc';
import { centsStr, money } from '@/lib/money';
import type { Account, AccountType, Currency } from '@/lib/types';
import { uid, useStore } from '@/store';

const TYPES: AccountType[] = ['pay', 'bank', 'credit', 'cash'];

export default function AccountsScreen() {
  const { data, saveAccount, removeAccount } = useStore();
  const { L, nm, lang } = useI18n();
  const toast = useToast();
  const typeName = (t: AccountType) => ({ pay: L('电子钱包', 'E-wallet'), bank: L('储蓄卡', 'Debit card'), credit: L('信用卡', 'Credit card'), cash: L('现金', 'Cash') })[t];

  // One form for both adding and editing.
  const [editId, setEditId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [type, setType] = useState<AccountType>('bank');
  const [cur, setCur] = useState<Currency>('SGD');
  const [bal, setBal] = useState('');

  const startEdit = (a: Account) => {
    setEditId(a.id); setName(nm(a)); setType(a.type); setCur(a.currency);
    setBal(centsStr(balance(a, data.tx)));
  };
  const reset = () => { setEditId(null); setName(''); setType('bank'); setCur('SGD'); setBal(''); };

  const submit = () => {
    const n = name.trim();
    if (!n) return toast(L('先填名称', 'Enter a name first'));
    const want = Math.round((parseFloat(bal.replace(/,/g, '')) || 0) * 100);
    const old = data.accounts.find((a) => a.id === editId);
    if (old) {
      // Typing the balance you see now: keep the records and move the starting balance.
      const diff = want - balance(old, data.tx);
      saveAccount({ ...old, [lang]: n, ...(old.zh === old.en ? { zh: n, en: n } : {}), type, start: old.start + diff });
      toast(L('已保存', 'Saved'));
    } else {
      saveAccount({ id: uid(), zh: n, en: n, type, currency: cur, start: want, sort: data.accounts.length });
      toast(L('已添加账户', 'Account added'));
    }
    reset();
  };

  const remove = () => {
    if (!editId) return;
    Alert.alert(L('删除这个账户？', 'Delete this account?'), '', [
      { text: L('取消', 'Cancel'), style: 'cancel' },
      { text: L('删除', 'Delete'), style: 'destructive', onPress: () => {
        if (removeAccount(editId)) { toast(L('已删除', 'Deleted')); reset(); }
        else toast(L('这个账户有记录或定期项目，不能删除', 'This account has records or recurring items, so it can’t be deleted'));
      } },
    ]);
  };

  const group = (c: Currency) => {
    const list = data.accounts.filter((a) => a.currency === c);
    const total = list.reduce((s, a) => s + balance(a, data.tx), 0);
    return (
      <Group key={c} label={`${c} · ${c === 'SGD' ? L('新加坡元', 'Singapore dollar') : L('人民币', 'Chinese yuan')}   ${L('净资产 ', 'Net ')}${money(total, c)}`}>
        {list.length ? list.map((a, i) => {
          const b = balance(a, data.tx);
          return (
            <Item key={a.id} last={i === list.length - 1} onPress={() => router.navigate({ pathname: '/records', params: { acc: a.id } })}
              right={<View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <Txt type="amount" color={b < 0 ? 'expense' : 'text'}>{money(b, c)}</Txt>
                <Txt type="small" color="accent" onPress={() => startEdit(a)} suppressHighlighting>{L('编辑', 'Edit')}</Txt>
              </View>}>
              <AccIcon acc={a} />
              <View style={{ flexShrink: 1 }}>
                <Txt numberOfLines={1}>{nm(a)}</Txt>
                <Txt type="caption" color="textSecondary">{typeName(a.type)}</Txt>
              </View>
            </Item>
          );
        }) : <Item last label={L('还没有账户', 'No accounts')} />}
      </Group>
    );
  };

  return (
    <SubPage>
      {group('SGD')}
      {group('CNY')}
      <Txt type="caption" color="textSecondary">{L('点账户看它的全部记录。信用卡余额为负表示欠款。', 'Tap an account to see its records. A negative credit card balance is what you owe.')}</Txt>

      <Card>
        <Txt type="heading">{editId ? L('编辑账户', 'Edit account') : L('添加账户', 'Add account')}</Txt>
        <Field label={L('名称', 'Name')} value={name} onChangeText={setName} placeholder={L('例如：DBS 储蓄', 'e.g. DBS savings')} />
        <Txt type="caption" color="textSecondary">{L('类型', 'Type')}</Txt>
        <Chips>{TYPES.map((t) => <Chip key={t} label={typeName(t)} on={type === t} onPress={() => setType(t)} />)}</Chips>
        {!editId ? (
          <>
            <Txt type="caption" color="textSecondary">{L('货币（添加后不能改）', 'Currency (can’t change later)')}</Txt>
            <Chips>{(['SGD', 'CNY'] as Currency[]).map((x) => <Chip key={x} label={x} on={cur === x} onPress={() => setCur(x)} />)}</Chips>
          </>
        ) : null}
        <Field label={L(`现在的余额（${cur}）`, `Balance now (${cur})`)} value={bal} onChangeText={setBal} keyboardType="decimal-pad" placeholder="0.00" />
        <Btn label={editId ? L('保存', 'Save') : L('添加', 'Add')} onPress={submit} />
        {editId ? (
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Btn kind="ghost" label={L('取消', 'Cancel')} onPress={reset} style={{ flex: 1 }} />
            <Btn kind="danger" label={L('删除账户', 'Delete')} onPress={remove} style={{ flex: 1 }} />
          </View>
        ) : null}
      </Card>
    </SubPage>
  );
}
