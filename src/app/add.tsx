import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { DateField } from '@/components/date-field';
import { BackspaceIcon } from '@/components/icons';
import { CatIcon, Chip, Chips, Seg, Txt, useToast } from '@/components/ui';
import { useTheme } from '@/hooks/use-theme';
import { useI18n } from '@/i18n';
import { centsStr, convert, money, SYM } from '@/lib/money';
import type { Kind } from '@/lib/types';
import { useStore } from '@/store';

/**
 * Add or edit a record. Params:
 *  - id: edit that record
 *  - kind: start as expense / income / transfer
 *  - voice: index of a voice-entry row to edit (changes the row, saves nothing)
 */
export default function AddScreen() {
  const { data, today, saveTx, removeTx, voice, setVoice } = useStore();
  const { L, nm } = useI18n();
  const c = useTheme();
  const toast = useToast();
  const p = useLocalSearchParams<{ id?: string; kind?: Kind; voice?: string }>();
  const editing = p.id ? data.tx.find((t) => t.id === p.id) : undefined;
  const vIndex = p.voice != null ? Number(p.voice) : null;
  const vItem = vIndex != null ? voice[vIndex] : undefined;

  const firstCat = (k: 'expense' | 'income') => data.categories.find((x) => x.kind === k && !x.hidden)?.id ?? null;
  const defaultAcc = () => {
    const last = data.accounts.find((a) => a.id === data.settings.lastAcc);
    return (last ?? data.accounts[0])?.id ?? '';
  };
  const init = useMemo(() => {
    const src = editing ?? vItem;
    if (src) return {
      kind: src.kind, amt: centsStr(src.amount), acc: src.acc,
      cat: src.cat ?? firstCat('expense'), to: src.to ?? otherAcc(src.acc), date: src.date, note: src.note,
    };
    const kind: Kind = p.kind ?? 'expense';
    const acc = defaultAcc();
    return { kind, amt: '0', acc, cat: firstCat(kind === 'income' ? 'income' : 'expense'), to: otherAcc(acc), date: today, note: '' };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  function otherAcc(id: string) {
    const a = data.accounts.find((x) => x.id === id);
    return (data.accounts.find((x) => x.id !== id && x.currency !== a?.currency) ?? data.accounts.find((x) => x.id !== id))?.id ?? null;
  }

  const [kind, setKind] = useState<Kind>(init.kind);
  const [amt, setAmt] = useState(init.amt);
  const [acc, setAcc] = useState(init.acc);
  const [to, setTo] = useState<string | null>(init.to);
  const [cat, setCat] = useState<string | null>(init.cat);
  const [date, setDate] = useState(init.date);
  const [note, setNote] = useState(init.note);

  if (!data.accounts.length) {
    return (
      <SafeAreaView style={[s.wrap, { backgroundColor: c.background, padding: 24, gap: 12 }]}>
        <Txt type="heading">{L('先添加一个账户', 'Add an account first')}</Txt>
        <Pressable onPress={() => { router.back(); router.push('/accounts'); }}><Txt color="accent">{L('去添加', 'Add an account')}</Txt></Pressable>
      </SafeAreaView>
    );
  }

  const a = data.accounts.find((x) => x.id === acc) ?? data.accounts[0];
  const toAcc = data.accounts.find((x) => x.id === to);
  const cents = Math.round(parseFloat(amt || '0') * 100);
  const cats = data.categories.filter((x) => x.kind === (kind === 'income' ? 'income' : 'expense') && (!x.hidden || x.id === cat));

  const changeKind = (k: Kind) => {
    setKind(k);
    if (k !== 'transfer' && data.categories.find((x) => x.id === cat)?.kind !== k) setCat(firstCat(k));
    if (k === 'transfer' && (!to || to === acc)) setTo(otherAcc(acc));
  };

  const key = (k: string) => {
    Haptics.selectionAsync().catch(() => {});
    let x = amt;
    if (k === 'del') x = x.length > 1 ? x.slice(0, -1) : '0';
    else if (k === '.') { if (!x.includes('.')) x += '.'; }
    else {
      if (k === '00' && x === '0') return;
      const n = x === '0' ? k : x + k;
      if (n.includes('.') && n.split('.')[1].length > 2) return;
      if (n.replace('.', '').length > 9) return;
      x = n;
    }
    setAmt(x);
  };

  const save = (again: boolean) => {
    if (!cents) return toast(L('先输入金额', 'Enter an amount first'));
    if (kind === 'transfer' && (!to || to === acc)) return toast(L('转出和转入要选不同的账户', 'Pick two different accounts'));
    if (kind !== 'transfer' && !cat) return toast(L('先选一个分类', 'Pick a category'));
    const draft = { kind, amount: cents, acc, to: kind === 'transfer' ? to : null, cat: kind === 'transfer' ? null : cat, date, note };
    if (vIndex != null && vItem) {
      setVoice(voice.map((v, i) => (i === vIndex ? { ...v, ...draft, err: undefined, warn: [] } : v)));
      toast(L('已改好，确认后点「全部保存」', 'Updated. Tap Save all when ready'));
      return router.back();
    }
    const r = saveTx(draft, editing?.id);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    let msg = editing ? L('已保存修改', 'Changes saved') : L('已记一笔', 'Saved');
    if (r.budget) {
      const pct = Math.round(r.budget.pct * 100);
      const catName = r.budget.cat ? nm(data.categories.find((x) => x.id === r.budget!.cat)) : '';
      msg = r.budget.cat
        ? L(`${catName}预算${r.budget.state === 'over' ? '已超出' : `已用 ${pct}%`}`, `${catName} budget ${r.budget.state === 'over' ? 'is over' : `is at ${pct}%`}`)
        : L(`本月 ${r.budget.currency} 预算${r.budget.state === 'over' ? '已超出' : `已用 ${pct}%`}`, `This month’s ${r.budget.currency} budget ${r.budget.state === 'over' ? 'is over' : `is at ${pct}%`}`);
    }
    toast(msg);
    if (again && !editing) { setAmt('0'); setNote(''); } else router.back();
  };

  const remove = () => {
    if (vIndex != null) { setVoice(voice.filter((_, i) => i !== vIndex)); return router.back(); }
    Alert.alert(L('删除这笔记录？', 'Delete this record?'), L('删除后不能恢复。', 'This can’t be undone.'), [
      { text: L('取消', 'Cancel'), style: 'cancel' },
      { text: L('删除', 'Delete'), style: 'destructive', onPress: () => { removeTx(editing!.id); toast(L('已删除', 'Deleted')); router.back(); } },
    ]);
  };

  const accChips = (sel: string | null, onPick: (id: string) => void) => (
    <Chips>{data.accounts.map((x) => <Chip key={x.id} label={nm(x)} sub={x.currency} on={x.id === sel} onPress={() => onPick(x.id)} />)}</Chips>
  );

  return (
    <SafeAreaView style={[s.wrap, { backgroundColor: c.background }]} edges={['top', 'bottom']}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={s.top}>
          <Pressable onPress={() => router.back()} hitSlop={8} style={{ width: 64 }}><Txt color="textSecondary">{L('取消', 'Cancel')}</Txt></Pressable>
          <Seg style={{ flex: 1, maxWidth: 240 }} value={kind} onChange={changeKind}
            options={[['expense', L('支出', 'Expense')], ['income', L('收入', 'Income')], ['transfer', L('转账', 'Transfer')]]} />
          <Pressable onPress={editing || vIndex != null ? remove : undefined} hitSlop={8} style={{ width: 64, alignItems: 'flex-end' }}>
            {editing ? <Txt color="expense">{L('删除', 'Delete')}</Txt> : vIndex != null ? <Txt color="expense">{L('移除', 'Remove')}</Txt> : null}
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={s.body} keyboardShouldPersistTaps="handled">
          <View style={[s.amt, { borderBottomColor: c.accent }]}>
            <Txt type="small" color="textSecondary">{a.currency} · {nm(a)}</Txt>
            <Text style={[s.amtText, { color: c.text }]} numberOfLines={1} adjustsFontSizeToFit accessibilityLabel={L('金额', 'Amount')}>{SYM[a.currency]}{amt}</Text>
          </View>
          {kind === 'transfer' && toAcc && toAcc.currency !== a.currency ? (
            <Txt type="caption" color="textSecondary" style={{ textAlign: 'right', marginTop: -6 }}>
              {L('到账', 'Receives')} {money(convert(cents, a.currency, toAcc.currency, data.settings.rate), toAcc.currency)} · 1 SGD = {data.settings.rate} CNY
            </Txt>
          ) : null}

          {kind === 'transfer' ? (
            <>
              <Txt type="caption" color="textSecondary">{L('从', 'From')}</Txt>
              {accChips(acc, setAcc)}
              <Txt type="caption" color="textSecondary">{L('到', 'To')}</Txt>
              {accChips(to, setTo)}
            </>
          ) : accChips(acc, setAcc)}

          <View style={s.dn}>
            <DateField value={date} onChange={setDate} />
            <TextInput value={note} onChangeText={setNote} placeholder={L('备注（可选）', 'Note (optional)')} placeholderTextColor={c.textSecondary}
              style={[s.note, { backgroundColor: c.backgroundElement, color: c.text }]} returnKeyType="done" maxLength={60} accessibilityLabel={L('备注', 'Note')} />
          </View>

          {kind !== 'transfer' ? (
            <View style={s.cats}>
              {cats.map((x) => {
                const on = x.id === cat;
                return (
                  <Pressable key={x.id} onPress={() => setCat(x.id)} style={s.cat} accessibilityState={{ selected: on }} accessibilityLabel={nm(x)}>
                    <View style={on ? { borderRadius: 14, borderWidth: 2, borderColor: x.color } : { borderWidth: 2, borderColor: 'transparent' }}>
                      <CatIcon cat={x} size={38} />
                    </View>
                    <Txt type="caption" color={on ? 'text' : 'textSecondary'} numberOfLines={1} style={on ? { fontWeight: '600' } : undefined}>{nm(x)}</Txt>
                  </Pressable>
                );
              })}
            </View>
          ) : null}
        </ScrollView>

        <View style={[s.keys, { backgroundColor: c.backgroundElement }]}>
          <View style={s.digits}>
            {['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', '00'].map((k) => (
              <Pressable key={k} onPress={() => key(k)} accessibilityLabel={k}
                style={({ pressed }) => [s.key, { backgroundColor: pressed ? c.backgroundSelected : c.background }]}>
                <Text style={{ color: c.text, fontSize: 22, fontWeight: '500' }}>{k}</Text>
              </Pressable>
            ))}
          </View>
          <View style={s.side}>
            <Pressable onPress={() => key('del')} accessibilityLabel={L('删除一位', 'Backspace')}
              style={({ pressed }) => [s.sideKey, { backgroundColor: pressed ? c.backgroundSelected : c.background }]}>
              <BackspaceIcon color={c.text} />
            </Pressable>
            <Pressable onPress={() => save(true)} disabled={!!editing || vIndex != null} accessibilityLabel={L('再记一笔', 'Save and add another')}
              style={({ pressed }) => [s.sideKey, { backgroundColor: pressed ? c.backgroundSelected : c.background, opacity: editing || vIndex != null ? 0.35 : 1 }]}>
              <Text style={{ color: c.text, fontSize: 13, fontWeight: '600' }}>{L('再记一笔', 'Save + next')}</Text>
            </Pressable>
            <Pressable onPress={() => save(false)} accessibilityRole="button"
              style={({ pressed }) => [s.sideKey, { flex: 2, backgroundColor: c.accent, opacity: pressed ? 0.85 : 1 }]}>
              <Text style={{ color: c.accentText, fontSize: 16, fontWeight: '700' }}>{L('保存', 'Save')}</Text>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  wrap: { flex: 1 },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 10, gap: 8 },
  body: { paddingHorizontal: 16, paddingBottom: 12, gap: 12 },
  amt: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', borderBottomWidth: 2, paddingBottom: 2, gap: 10 },
  amtText: { fontSize: 40, fontWeight: '700', fontVariant: ['tabular-nums'], flexShrink: 1 },
  dn: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  note: { flex: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 9, fontSize: 14 },
  cats: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 10 },
  cat: { width: '20%', alignItems: 'center', gap: 4 },
  keys: { flexDirection: 'row', padding: 8, gap: 6 },
  digits: { flex: 3, flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  key: { width: '31.6%', height: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  side: { flex: 1, gap: 6 },
  sideKey: { flex: 1, minHeight: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
});
