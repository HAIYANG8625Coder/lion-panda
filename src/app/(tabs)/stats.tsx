import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { DailyBars, Donut } from '@/components/charts';
import { CurSeg, useCurView } from '@/components/cur-seg';
import { Card, CatIcon, Page, Seg, Txt } from '@/components/ui';
import { useTheme } from '@/hooks/use-theme';
import { useI18n } from '@/i18n';
import { monthTx, valueIn, viewCurrency } from '@/lib/calc';
import { daysInMonth, monthLabel, shiftMonth, ym } from '@/lib/dates';
import { money } from '@/lib/money';
import type { Category } from '@/lib/types';
import { useStore } from '@/store';

export default function StatsScreen() {
  const { data, today } = useStore();
  const { L, nm, lang } = useI18n();
  const c = useTheme();
  const [cur] = useCurView();
  const [month, setMonth] = useState(ym(today));
  const [kind, setKind] = useState<'expense' | 'income'>('expense');
  const [width, setWidth] = useState(320);
  const rate = data.settings.rate, dc = viewCurrency(cur);

  const pick = (m: string) => monthTx(data.tx, m).filter((t) => t.kind === kind && (cur === 'ALL' || t.currency === cur));
  const list = pick(month);
  const total = list.reduce((s, t) => s + valueIn(t, cur, rate), 0);
  const prev = pick(shiftMonth(month, -1)).reduce((s, t) => s + valueIn(t, cur, rate), 0);

  const byCat = new Map<string, number>();
  list.forEach((t) => byCat.set(t.cat ?? '', (byCat.get(t.cat ?? '') ?? 0) + valueIn(t, cur, rate)));
  const parts = [...byCat.entries()]
    .map(([id, v]) => ({ cat: data.categories.find((x) => x.id === id), v }))
    .filter((p): p is { cat: Category; v: number } => !!p.cat)
    .sort((a, b) => b.v - a.v);
  const maxV = parts[0]?.v ?? 1;

  const days = Array(daysInMonth(month)).fill(0) as number[];
  list.forEach((t) => { days[Number(t.date.slice(8)) - 1] += valueIn(t, cur, rate); });

  let change = <Txt type="caption" color="textSecondary">{L('上月无记录', 'No data last month')}</Txt>;
  if (prev) {
    const d = (total - prev) / prev, up = d >= 0, bad = kind === 'expense' ? up : !up;
    change = <Txt type="smallBold" color={bad ? 'expense' : 'income'}>{L('比上月', 'vs last month')} {up ? '↑' : '↓'}{Math.abs(Math.round(d * 100))}%</Txt>;
  }
  const isNow = month >= ym(today);

  return (
    <Page>
      <Txt type="title" style={{ paddingTop: 4 }}>{L('统计', 'Stats')}</Txt>
      <View style={s.mnav}>
        <Pressable onPress={() => setMonth(shiftMonth(month, -1))} style={[s.mbtn, { backgroundColor: c.backgroundElement }]} accessibilityLabel={L('上个月', 'Previous month')}>
          <Txt type="heading">‹</Txt>
        </Pressable>
        <Txt type="heading">{monthLabel(month, lang)}</Txt>
        <Pressable disabled={isNow} onPress={() => setMonth(shiftMonth(month, 1))} style={[s.mbtn, { backgroundColor: c.backgroundElement, opacity: isNow ? 0.35 : 1 }]} accessibilityLabel={L('下个月', 'Next month')}>
          <Txt type="heading">›</Txt>
        </Pressable>
      </View>
      <CurSeg />
      <Seg options={[['expense', L('支出', 'Expense')], ['income', L('收入', 'Income')]]} value={kind} onChange={setKind} />

      <Card>
        <View style={s.kpi}>
          <View>
            <Txt type="caption" color="textSecondary">{kind === 'expense' ? L('支出合计', 'Total spent') : L('收入合计', 'Total income')}{cur === 'ALL' ? ' (CNY)' : ''}</Txt>
            <Txt type="big" style={{ fontSize: 28 }}>{money(total, dc)}</Txt>
          </View>
          {change}
        </View>
        {total ? (
          <View style={s.donutWrap}>
            <Donut parts={parts.map((p) => ({ color: p.cat.color, v: p.v }))} total={total} cur={dc} label={kind === 'expense' ? L('支出', 'Spent') : L('收入', 'Income')} />
            <View style={{ flex: 1, gap: 6 }}>
              {parts.slice(0, 5).map((p) => (
                <View key={p.cat.id} style={s.legend}>
                  <View style={{ width: 8, height: 8, borderRadius: 2, backgroundColor: p.cat.color }} />
                  <Txt type="small" numberOfLines={1} style={{ flex: 1 }}>{nm(p.cat)}</Txt>
                  <Txt type="caption" color="textSecondary">{Math.round((p.v / total) * 100)}%</Txt>
                </View>
              ))}
            </View>
          </View>
        ) : <Txt type="small" color="textSecondary" style={{ textAlign: 'center', paddingVertical: 24 }}>{L('这个月没有记录', 'No records this month')}</Txt>}
      </Card>

      {total ? (
        <>
          <Card>
            <Txt type="heading">{L('每日', 'Daily')}</Txt>
            <View onLayout={(e) => setWidth(Math.max(200, e.nativeEvent.layout.width))}>
              <DailyBars days={days} cur={dc} width={width} today={ym(today) === month ? Number(today.slice(8)) : 0} />
            </View>
          </Card>
          <Card>
            <Txt type="heading">{L('分类排行', 'By category')}</Txt>
            {parts.map((p) => (
              <View key={p.cat.id} style={s.rank}>
                <CatIcon cat={p.cat} />
                <View style={{ flex: 1, gap: 6 }}>
                  <View style={s.rankTop}>
                    <Txt numberOfLines={1} style={{ flexShrink: 1 }}>{nm(p.cat)} <Txt type="caption" color="textSecondary">{Math.round((p.v / total) * 100)}%</Txt></Txt>
                    <Txt type="amount">{money(p.v, dc)}</Txt>
                  </View>
                  <View style={{ height: 5, borderRadius: 3, backgroundColor: c.backgroundSelected, overflow: 'hidden' }}>
                    <View style={{ height: '100%', width: `${(p.v / maxV) * 100}%`, backgroundColor: p.cat.color }} />
                  </View>
                </View>
              </View>
            ))}
          </Card>
        </>
      ) : null}
    </Page>
  );
}

const s = StyleSheet.create({
  mnav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  mbtn: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  kpi: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', gap: 10 },
  donutWrap: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  legend: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  rank: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  rankTop: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
});
