import { useState } from 'react';
import { View } from 'react-native';

import { Bar, Card, CatIcon, Field, Group, Seg, SubPage, Txt, useToast } from '@/components/ui';
import { useI18n } from '@/i18n';
import { budgetState, spent } from '@/lib/calc';
import { ym } from '@/lib/dates';
import { centsStr, money, parseCents } from '@/lib/money';
import type { Currency } from '@/lib/types';
import { useStore } from '@/store';

export default function BudgetScreen() {
  const { data, today, setBudget } = useStore();
  const { L, nm } = useI18n();
  const toast = useToast();
  const [cur, setCur] = useState<Currency>('SGD');
  const m = ym(today), b = data.budgets[cur], tot = spent(data.tx, cur, m);
  const cats = data.categories.filter((x) => x.kind === 'expense' && !x.hidden);
  const commit = (cat: string, text: string) => {
    const v = parseCents(text);
    const old = cat === '' ? b.total : b.cats[cat] ?? 0;
    if (v === old) return;
    setBudget(cur, cat, v);
    toast(L('预算已保存', 'Budget saved'));
  };

  return (
    <SubPage>
      <Seg options={[['SGD', 'SGD'], ['CNY', 'CNY']]} value={cur} onChange={setCur} />
      <Card>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' }}>
          <View>
            <Txt type="caption" color="textSecondary">{L('每月总预算', 'Monthly budget')}</Txt>
            <Txt type="big" style={{ fontSize: 26 }}>{money(tot, cur)}<Txt color="textSecondary"> / {money(b.total, cur)}</Txt></Txt>
          </View>
          {b.total ? <Txt type="smallBold" color={({ ok: 'income', warn: 'warn', over: 'expense' } as const)[budgetState(tot / b.total)]}>{Math.round((tot / b.total) * 100)}%</Txt> : null}
        </View>
        {b.total ? <Bar p={tot / b.total} /> : null}
        <Field key={`${cur}-total`} label={L(`设置总预算（${cur}）`, `Monthly budget (${cur})`)} defaultValue={b.total ? centsStr(b.total) : ''}
          placeholder={L('不设置', 'No budget')} keyboardType="decimal-pad" returnKeyType="done" onEndEditing={(e) => commit('', e.nativeEvent.text)} />
      </Card>
      <Group label={L('分类预算（可选）', 'Category limits (optional)')}>
        {cats.map((x, i) => {
          const s = spent(data.tx, cur, m, x.id), lim = b.cats[x.id] ?? 0;
          return (
            <View key={x.id} style={{ paddingHorizontal: 14, paddingVertical: 10, gap: 8, borderBottomWidth: i === cats.length - 1 ? 0 : 0.5, borderBottomColor: '#8883' }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <CatIcon cat={x} />
                <View style={{ flex: 1 }}>
                  <Txt>{nm(x)}</Txt>
                  <Txt type="caption" color="textSecondary">{L('本月 ', 'This month ')}{money(s, cur)}{lim ? ` · ${Math.round((s / lim) * 100)}%` : ''}</Txt>
                </View>
                <Field key={`${cur}-${x.id}`} defaultValue={lim ? centsStr(lim) : ''} placeholder={L('不限', 'No limit')} keyboardType="decimal-pad"
                  returnKeyType="done" style={{ width: 96 }} accessibilityLabel={nm(x)} onEndEditing={(e) => commit(x.id, e.nativeEvent.text)} />
              </View>
              {lim ? <Bar p={s / lim} /> : null}
            </View>
          );
        })}
      </Group>
      <Txt type="caption" color="textSecondary">{L('用到 80% 变黄，超出变红。记账时跨过这两条线会提醒你。', 'Bars turn amber at 80% and red when you go over. You get a reminder when a new record crosses either line.')}</Txt>
    </SubPage>
  );
}
