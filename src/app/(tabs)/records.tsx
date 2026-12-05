import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { SectionList, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { MicIcon, PlusIcon } from '@/components/icons';
import { Chip, Chips, DayHeader, Fab, Field, Txt, TxRow } from '@/components/ui';
import { BottomTabInset } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useI18n } from '@/i18n';
import { byNewest, inCurrency } from '@/lib/calc';
import { centsStr, money } from '@/lib/money';
import type { Tx } from '@/lib/types';
import { useStore } from '@/store';

type KindF = 'all' | Tx['kind'];
type CurF = 'all' | 'SGD' | 'CNY';

export default function RecordsScreen() {
  const { data } = useStore();
  const { L, nm } = useI18n();
  const c = useTheme();
  const params = useLocalSearchParams<{ acc?: string }>();
  const [q, setQ] = useState('');
  const [kind, setKind] = useState<KindF>('all');
  const [cur, setCur] = useState<CurF>('all');
  const [cat, setCat] = useState<string>('all');
  const [acc, setAcc] = useState<string | null>(params.acc ?? null);

  // Opening Records from an account (Me → Accounts) filters to that account.
  const [seenParam, setSeenParam] = useState(params.acc);
  if (params.acc !== seenParam) {
    setSeenParam(params.acc);
    if (params.acc) { setAcc(params.acc); setQ(''); setKind('all'); setCur('all'); setCat('all'); }
  }

  const list = useMemo(() => {
    const term = q.trim().toLowerCase();
    return data.tx.filter((t) => {
      if (kind !== 'all' && t.kind !== kind) return false;
      if (!inCurrency(t, cur, data.accounts)) return false;
      if (cat !== 'all' && t.cat !== cat) return false;
      if (acc && t.acc !== acc && t.to !== acc) return false;
      if (term) {
        const cc = data.categories.find((x) => x.id === t.cat);
        const a = data.accounts.find((x) => x.id === t.acc), b = data.accounts.find((x) => x.id === t.to);
        const hay = [t.note, cc?.zh, cc?.en, a?.zh, a?.en, b?.zh, b?.en, centsStr(t.amount)].join(' ').toLowerCase();
        if (!hay.includes(term)) return false;
      }
      return true;
    }).sort(byNewest);
  }, [data, q, kind, cur, cat, acc]);

  const sections = useMemo(() => {
    const by = new Map<string, Tx[]>();
    list.forEach((t) => { const g = by.get(t.date); if (g) g.push(t); else by.set(t.date, [t]); });
    return [...by.entries()].map(([date, items]) => ({ date, data: items }));
  }, [list]);

  const totals = (['SGD', 'CNY'] as const).map((k) => {
    const e = list.filter((t) => t.kind === 'expense' && t.currency === k).reduce((s, t) => s + t.amount, 0);
    const i = list.filter((t) => t.kind === 'income' && t.currency === k).reduce((s, t) => s + t.amount, 0);
    return e || i ? `${k}: -${money(e, k, '')} +${money(i, k, '')}` : '';
  }).filter(Boolean);

  const cats = data.categories.filter((x) => !x.hidden);
  const accObj = data.accounts.find((a) => a.id === acc);

  const header = (
    <View style={{ gap: 10, paddingBottom: 4 }}>
      <Txt type="title" style={{ paddingTop: 4 }}>{L('明细', 'Records')}</Txt>
      <Field value={q} onChangeText={setQ} placeholder={L('搜索备注、分类、账户、金额', 'Search notes, categories, accounts, amounts')}
        clearButtonMode="while-editing" returnKeyType="search" accessibilityLabel={L('搜索', 'Search')}
        style={{ backgroundColor: c.backgroundElement, borderColor: 'transparent' }} />
      <Chips>
        {([['all', L('全部', 'All')], ['expense', L('支出', 'Expense')], ['income', L('收入', 'Income')], ['transfer', L('转账', 'Transfer')]] as [KindF, string][])
          .map(([v, l]) => <Chip key={v} label={l} on={kind === v} onPress={() => setKind(v)} />)}
        <View style={{ width: 8 }} />
        {([['all', L('全部货币', 'Any currency')], ['SGD', 'SGD'], ['CNY', 'CNY']] as [CurF, string][])
          .map(([v, l]) => <Chip key={v} label={l} on={cur === v} onPress={() => setCur(v)} />)}
      </Chips>
      <Chips>
        {accObj ? <Chip label={`${nm(accObj)} ✕`} on onPress={() => { setAcc(null); router.setParams({ acc: undefined }); }} /> : null}
        <Chip label={L('所有分类', 'All categories')} on={cat === 'all'} onPress={() => setCat('all')} />
        {cats.map((x) => <Chip key={x.id} label={nm(x)} sub={x.kind === 'income' ? L('收', 'in') : undefined} on={cat === x.id} onPress={() => setCat(cat === x.id ? 'all' : x.id)} />)}
      </Chips>
      <Txt type="caption" color="textSecondary">{[L(`共 ${list.length} 笔`, `${list.length} records`), ...totals].join('   ')}</Txt>
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <SafeAreaView edges={['top']} style={{ flex: 1 }}>
        <SectionList
          sections={sections}
          keyExtractor={(t) => t.id}
          ListHeaderComponent={header}
          renderSectionHeader={({ section }) => <DayHeader date={section.date} items={section.data} />}
          renderItem={({ item }) => <TxRow t={item} onPress={() => router.push({ pathname: '/add', params: { id: item.id } })} />}
          ListEmptyComponent={<Txt type="small" color="textSecondary" style={s.empty}>{data.tx.length ? L('没有符合条件的记录', 'No records match') : L('还没有记录', 'No records yet')}</Txt>}
          contentContainerStyle={s.content}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          initialNumToRender={20}
        />
      </SafeAreaView>
      <Fab small label={L('语音记账', 'Voice entry')} onPress={() => router.push('/voice')}><MicIcon color={c.inkText} /></Fab>
      <Fab label={L('记一笔', 'Add a record')} onPress={() => router.push('/add')}><PlusIcon color={c.accentText} /></Fab>
    </View>
  );
}

const s = StyleSheet.create({
  content: { paddingHorizontal: 18, paddingTop: 8, paddingBottom: BottomTabInset + 110 },
  empty: { textAlign: 'center', paddingVertical: 30 },
});
