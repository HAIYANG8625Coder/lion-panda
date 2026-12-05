import { requireOptionalNativeModule } from 'expo';
import { router } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { MicIcon } from '@/components/icons';
import { Badge, Btn, CatIcon, Chip, Txt, useToast } from '@/components/ui';
import { useTheme } from '@/hooks/use-theme';
import { useI18n } from '@/i18n';
import { dayLabel } from '@/lib/dates';
import { money } from '@/lib/money';
import { parseVoice, type VoiceItem } from '@/lib/voice-parse';
import { useStore } from '@/store';

type SpeechPkg = typeof import('expo-speech-recognition');
// The speech module is native code: it exists in a development or store build, not in Expo Go.
const Speech: SpeechPkg | null = requireOptionalNativeModule('ExpoSpeechRecognition')
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  ? (require('expo-speech-recognition') as SpeechPkg)
  : null;

const EXAMPLES = ['午饭 12块5 信用卡', '昨天打车十八块', '收到工资 5200 新币', '淘宝买衣服 199 人民币', 'Lunch 12.50 and Grab 8 with cash'];

export default function VoiceScreen() {
  const { data, today, voice, setVoice, saveMany } = useStore();
  const { L, nm, lang } = useI18n();
  const c = useTheme();
  const toast = useToast();
  const [text, setText] = useState('');
  const [listening, setListening] = useState(false);
  const base = useRef('');
  const [pulse] = useState(() => new Animated.Value(0));
  const ctx = useMemo(() => ({ accounts: data.accounts, categories: data.categories, lastAcc: data.settings.lastAcc, lang, today }), [data.accounts, data.categories, data.settings.lastAcc, lang, today]);

  // Start empty each time the screen opens.
  useEffect(() => { setVoice([]); }, [setVoice]);

  const update = (t: string) => { setText(t); setVoice(t.trim() ? parseVoice(t, ctx) : []); };
  const join = (a: string, b: string) => (a.trim() ? `${a.trim()}${/[一-鿿]$/.test(a.trim()) ? '，' : ', '}${b.trim()}` : b.trim());

  useEffect(() => {
    if (!Speech) return;
    const m = Speech.ExpoSpeechRecognitionModule;
    const subs = [
      m.addListener('start', () => setListening(true)),
      m.addListener('end', () => setListening(false)),
      m.addListener('result', (e) => {
        const t = e.results[0]?.transcript ?? '';
        const full = join(base.current, t);
        if (e.isFinal) base.current = full;
        update(full);
      }),
      m.addListener('error', (e) => {
        setListening(false);
        if (e.error === 'no-speech' || e.error === 'aborted') return;
        toast(e.error === 'not-allowed'
          ? L('没有麦克风或语音识别权限，请在系统设置里打开。', 'Microphone or speech recognition is off. Turn it on in Settings.')
          : e.error === 'language-not-supported'
            ? L('这台手机不支持这种语言的语音识别', 'This phone doesn’t support speech recognition for this language')
            : L('语音识别出错了，再试一次', 'Speech recognition failed. Try again.'));
      }),
    ];
    return () => { subs.forEach((s) => s.remove()); m.abort(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ctx]);

  useEffect(() => {
    if (!listening) { pulse.stopAnimation(); pulse.setValue(0); return; }
    const loop = Animated.loop(Animated.timing(pulse, { toValue: 1, duration: 1200, easing: Easing.out(Easing.quad), useNativeDriver: true }));
    loop.start();
    return () => loop.stop();
  }, [listening, pulse]);

  const mic = async () => {
    if (!Speech) return toast(L('这个版本没有语音功能（Expo Go 里不能用），可以打字。', 'Voice isn’t in this build (it doesn’t run in Expo Go). Type instead.'));
    const m = Speech.ExpoSpeechRecognitionModule;
    if (listening) return m.stop();
    const perm = await m.requestPermissionsAsync();
    if (!perm.granted) return toast(L('需要麦克风和语音识别权限，请在系统设置里打开。', 'Allow the microphone and speech recognition in Settings.'));
    base.current = text;
    m.start({ lang: lang === 'zh' ? 'zh-CN' : 'en-SG', interimResults: true, continuous: true, addsPunctuation: true });
  };

  const ok = voice.filter((v) => !v.err);
  const saveAll = () => {
    if (Speech && listening) Speech.ExpoSpeechRecognitionModule.stop();
    saveMany(ok.map(({ kind, amount, acc, to, cat, date, note }) => ({ kind, amount, acc, to, cat, date, note })));
    const skipped = voice.length - ok.length;
    toast(L(`已记 ${ok.length} 笔`, `Saved ${ok.length} record${ok.length > 1 ? 's' : ''}`) + (skipped ? L(`，${skipped} 句没听到金额，没记`, `. ${skipped} without an amount skipped`) : ''));
    setVoice([]);
    router.back();
  };

  const status = listening ? L('正在听…说完再点一下', 'Listening… tap again when done')
    : Speech ? L('点麦克风，一次可以说好几笔', 'Tap the mic. You can say several records at once.')
      : L('这个版本没有语音功能，可以打字或点例句。', 'Voice isn’t in this build. Type, or tap an example.');

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.background }} edges={['top', 'bottom']}>
      <View style={s.top}>
        <Pressable onPress={() => router.back()} hitSlop={8} style={{ width: 60 }}><Txt color="textSecondary">{L('取消', 'Cancel')}</Txt></Pressable>
        <Txt type="heading">{L('语音记账', 'Voice entry')}</Txt>
        <Pressable onPress={() => { base.current = ''; update(''); }} hitSlop={8} style={{ width: 60, alignItems: 'flex-end' }}><Txt color="textSecondary">{L('清空', 'Clear')}</Txt></Pressable>
      </View>
      <ScrollView contentContainerStyle={s.body} keyboardShouldPersistTaps="handled">
        <View style={{ alignItems: 'center', gap: 10, paddingVertical: 4 }}>
          <View style={{ width: 92, height: 92, alignItems: 'center', justifyContent: 'center' }}>
            {listening ? <Animated.View style={[s.ring, { borderColor: c.expense, opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.6, 0] }), transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.85, 1.25] }) }] }]} /> : null}
            <Pressable onPress={mic} accessibilityRole="button" accessibilityLabel={L('开始或停止说话', 'Start or stop speaking')}
              style={[s.mic, { backgroundColor: listening ? c.expense : c.accent }]}>
              <MicIcon color={listening ? '#FFFFFF' : c.accentText} size={34} />
            </Pressable>
          </View>
          <Txt type="small" color="textSecondary" style={{ textAlign: 'center' }}>{status}</Txt>
        </View>

        <TextInput value={text} onChangeText={(t) => { base.current = t; update(t); }} multiline
          placeholder={L('说或打一句话，比如：午饭 12块5 信用卡', 'Say or type a sentence, e.g. lunch 12.50 credit card')}
          placeholderTextColor={c.textSecondary} accessibilityLabel={L('说的话', 'What you said')}
          style={[s.input, { backgroundColor: c.backgroundElement, color: c.text }]} />

        <View style={{ gap: 8 }}>
          {voice.map((it, i) => <VoiceRow key={i} it={it} onPress={() => router.push({ pathname: '/add', params: { voice: String(i) } })} />)}
          {voice.length ? <Txt type="caption" color="textSecondary">{L('点一条可以修改。确认没问题再保存。', 'Tap a row to change it. Nothing is saved until you tap Save.')}</Txt> : null}
        </View>

        <Txt type="caption" color="textSecondary">{L('例句（点一下加进去）', 'Examples (tap to add)')}</Txt>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {EXAMPLES.map((e) => <Chip key={e} label={e} onPress={() => { const t = join(text, e); base.current = t; update(t); }} />)}
        </View>
      </ScrollView>
      <View style={[s.foot, { borderTopColor: c.line }]}>
        <Btn label={ok.length ? L(`全部保存（${ok.length} 笔）`, `Save all (${ok.length})`) : L('保存', 'Save')} disabled={!ok.length} onPress={saveAll} />
      </View>
    </SafeAreaView>
  );

  function VoiceRow({ it, onPress }: { it: VoiceItem; onPress: () => void }) {
    if (it.err) {
      return (
        <View style={[s.row, { borderWidth: 1, borderStyle: 'dashed', borderColor: c.warn }]}>
          <Badge color={c.warn} text="?" />
          <View style={{ flex: 1 }}>
            <Txt numberOfLines={2}>“{it.raw}”</Txt>
            <Txt type="caption" color="warn">{it.err}</Txt>
          </View>
        </View>
      );
    }
    const a = data.accounts.find((x) => x.id === it.acc), b = data.accounts.find((x) => x.id === it.to);
    const cc = data.categories.find((x) => x.id === it.cat);
    const kl = { expense: L('支出', 'Expense'), income: L('收入', 'Income'), transfer: L('转账', 'Transfer') }[it.kind];
    const sub = [kl, it.kind === 'transfer' ? `${nm(a)} → ${nm(b)}` : `${nm(cc)} · ${nm(a)}`, dayLabel(it.date, lang, today)].join(' · ');
    return (
      <Pressable onPress={onPress} style={({ pressed }) => [s.row, { backgroundColor: c.backgroundElement, opacity: pressed ? 0.7 : 1 }]}>
        {it.kind === 'transfer' ? <Badge color="#8A8F98" text="⇄" /> : <CatIcon cat={cc} />}
        <View style={{ flex: 1, minWidth: 0 }}>
          <Txt numberOfLines={1}>{it.note || (it.kind === 'transfer' ? kl : nm(cc))}</Txt>
          <Txt type="caption" color="textSecondary" numberOfLines={1}>{sub}</Txt>
          {it.warn.length ? <Txt type="caption" color="warn">{it.warn.join(' · ')}</Txt> : null}
        </View>
        <Txt type="amount" color={it.kind === 'expense' ? 'expense' : it.kind === 'income' ? 'income' : 'textSecondary'}>
          {a ? money(it.amount, a.currency, it.kind === 'expense' ? '-' : it.kind === 'income' ? '+' : '') : ''}
        </Txt>
      </Pressable>
    );
  }
}

const s = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 10 },
  body: { paddingHorizontal: 16, paddingBottom: 16, gap: 12 },
  mic: { width: 76, height: 76, borderRadius: 38, alignItems: 'center', justifyContent: 'center' },
  ring: { position: 'absolute', width: 92, height: 92, borderRadius: 46, borderWidth: 3 },
  input: { borderRadius: 12, padding: 12, minHeight: 76, fontSize: 15, lineHeight: 21, textAlignVertical: 'top' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 14 },
  foot: { paddingHorizontal: 16, paddingTop: 10, paddingBottom: 6, borderTopWidth: StyleSheet.hairlineWidth },
});
