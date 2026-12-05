import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { CurSeg, useCurView } from '@/components/cur-seg';
import { MicIcon, PlusIcon } from '@/components/icons';
import { Bar, Fab, Mark, Page, Txt, TxRow } from '@/components/ui';
import { useTheme } from '@/hooks/use-theme';
import { useI18n } from '@/i18n';
import { budgetState, byNewest, inCurrency, monthTx, sumKind, viewCurrency } from '@/lib/calc';
import { daysInMonth, monthLabel, ym } from '@/lib/dates';
import { money } from '@/lib/money';
import { useStore } from '@/store';

export default function HomeScreen() {
  const { data, today } = useStore();
  const { L, lang } = useI18n();
  const c = useTheme();
  const [cur] = useCurView();
  const m = ym(today);
  const dc = viewCurrency(cur);
  const rate = data.settings.rate;
  const list = monthTx(data.tx, m);
  const ex = sumKind(list, 'expense', cur, rate);
  const inc = sumKind(list, 'income', cur, rate);
  const recent = data.tx.filter((t) => inCurrency(t, cur, data.accounts)).sort(byNewest).slice(0, 8);
  const fresh = data.tx.length === 0 && data.accounts.every((a) => a.start === 0);

  let budget = null;
  if (cur !== 'ALL' && data.budgets[cur].total) {
    const b = data.budgets[cur].total, p = ex / b, st = budgetState(p);
    const left = daysInMonth(m) - Number(today.slice(8)) + 1;
    budget = (
      <View style={{ gap: 6 }}>
        <View style={s.line}>
          <Text style={[s.muted, { color: c.inkMuted }]}>{L('预算', 'Budget')} {money(b, cur)} · {L('已用', 'used')} {Math.round(p * 100)}%</Text>
          {st !== 'ok' ? <Text style={[s.tag, { color: st === 'over' ? c.inkExpense : '#FFC94D' }]}>{st === 'over' ? L('超支', 'Over') : L('快用完', 'Almost used')}</Text> : null}
        </View>
        <Bar p={p} track={c.inkTrack} />
        <View style={s.line}>
          <Text style={[s.muted, { color: c.inkMuted }]}>{p >= 1 ? L('超出 ', 'Over by ') + money(ex - b, cur) : L('剩余 ', 'Left ') + money(b - ex, cur)}</Text>
          {p < 1 ? <Text style={[s.muted, { color: c.inkMuted }]}>{L(`还剩 ${left} 天 · 每天 ${money((b - ex) / left, cur)}`, `${left} days left · ${money((b - ex) / left, cur)}/day`)}</Text> : null}
        </View>
      </View>
    );
  } else if (cur === 'ALL') {
    budget = (
      <View style={s.line}>
        <Text style={[s.muted, { color: c.inkMuted }]}>{L(`按 1 SGD = ${rate} CNY 折算`, `Converted at 1 SGD = ${rate} CNY`)}</Text>
        <Pressable onPress={() => router.push('/rate')}><Text style={[s.muted, { color: c.inkIncome }]}>{L('改汇率', 'Edit rate')}</Text></Pressable>
      </View>
    );
  }

  return (
    <View style={{ flex: 1 }}>
      <Page>
        <View style={s.top}>
          <View>
            <Txt type="caption" color="textSecondary">{monthLabel(m, lang)}</Txt>
            <Txt type="title">{L('狮熊账本', 'Lion & Panda')}</Txt>
          </View>
          <Mark />
        </View>
        <CurSeg />
        <View style={[s.sum, { backgroundColor: c.ink }]}>
          <View>
            <Text style={[s.muted, { color: c.inkMuted }]}>{L('本月支出', 'Spent this month')}{cur === 'ALL' ? ' (CNY)' : ''}</Text>
            <Text style={[s.big, { color: c.inkText }]}>{money(ex, dc)}</Text>
          </View>
          <View style={{ flexDirection: 'row' }}>
            <View style={{ flex: 1 }}>
              <Text style={[s.muted, { color: c.inkMuted }]}>{L('收入', 'Income')}</Text>
              <Text style={[s.mid, { color: c.inkIncome }]}>{money(inc, dc)}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[s.muted, { color: c.inkMuted }]}>{L('结余', 'Net')}</Text>
              <Text style={[s.mid, { color: c.inkText }]}>{money(inc - ex, dc)}</Text>
            </View>
          </View>
          {budget}
        </View>

        {fresh ? (
          <Pressable onPress={() => router.push('/accounts')} style={[s.hint, { backgroundColor: c.accentSoft }]}>
            <Txt type="smallBold" color="accent">{L('第一步：填好账户余额', 'First step: set your account balances')}</Txt>
            <Txt type="small" color="text">{L('到「我的 → 账户」，改名字、填现在的余额，余额才会准确。', 'Go to Me → Accounts to rename them and enter what is in each now, so balances are right.')}</Txt>
          </Pressable>
        ) : null}

        <View style={s.secH}>
          <Txt type="heading">{L('最近记录', 'Recent')}</Txt>
          <Pressable onPress={() => router.navigate('/records')} hitSlop={8}><Txt type="small" color="accent">{L('查看全部', 'See all')}</Txt></Pressable>
        </View>
        <View>
          {recent.length ? recent.map((t) => <TxRow key={t.id} t={t} onPress={() => router.push({ pathname: '/add', params: { id: t.id } })} />)
            : <Txt type="small" color="textSecondary" style={s.empty}>{L('还没有记录。点 + 记一笔，或点麦克风说一句。', 'No records yet. Tap + to add one, or tap the mic and say it.')}</Txt>}
        </View>
      </Page>
      <Fab small label={L('语音记账', 'Voice entry')} onPress={() => router.push('/voice')}><MicIcon color={c.inkText} /></Fab>
      <Fab label={L('记一笔', 'Add a record')} onPress={() => router.push('/add')}><PlusIcon color={c.accentText} /></Fab>
    </View>
  );
}

const s = StyleSheet.create({
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: 4 },
  sum: { borderRadius: 22, padding: 18, gap: 14 },
  big: { fontSize: 34, fontWeight: '700', fontVariant: ['tabular-nums'], marginTop: 2 },
  mid: { fontSize: 17, fontWeight: '600', fontVariant: ['tabular-nums'], marginTop: 2 },
  muted: { fontSize: 12 },
  tag: { fontSize: 11, fontWeight: '700' },
  line: { flexDirection: 'row', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' },
  secH: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginTop: 4 },
  empty: { textAlign: 'center', paddingVertical: 28 },
  hint: { borderRadius: 14, padding: 14, gap: 4 },
});
