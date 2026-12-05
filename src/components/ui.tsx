import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import {
  Animated, Keyboard, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View,
  type ScrollViewInstance, type StyleProp, type TextInputProps, type TextProps, type TextStyle, type ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle, Ellipse, Path } from 'react-native-svg';

import { BottomTabInset, MaxContentWidth, Spacing, TYPE_COLOR, type ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { budgetState } from '@/lib/calc';
import { dayLabel } from '@/lib/dates';
import { money } from '@/lib/money';
import type { Account, Category, Tx } from '@/lib/types';
import { useI18n } from '@/i18n';
import { useStore } from '@/store';

/* ---------- text ---------- */
type TxtType = 'body' | 'small' | 'smallBold' | 'caption' | 'title' | 'heading' | 'big' | 'amount';
export function Txt({ type = 'body', color = 'text', style, ...rest }: TextProps & { type?: TxtType; color?: ThemeColor }) {
  const c = useTheme();
  return <Text style={[{ color: c[color] }, ts[type], style]} {...rest} />;
}
const ts = StyleSheet.create({
  body: { fontSize: 15, lineHeight: 21 },
  small: { fontSize: 13, lineHeight: 18 },
  smallBold: { fontSize: 13, lineHeight: 18, fontWeight: '600' },
  caption: { fontSize: 12, lineHeight: 16, letterSpacing: 0.3 },
  title: { fontSize: 28, lineHeight: 34, fontWeight: '700', letterSpacing: -0.3 },
  heading: { fontSize: 16, lineHeight: 22, fontWeight: '600' },
  big: { fontSize: 34, lineHeight: 40, fontWeight: '700', fontVariant: ['tabular-nums'] },
  amount: { fontSize: 15, fontWeight: '600', fontVariant: ['tabular-nums'] },
});

/* ---------- layout ---------- */
/** A tab screen: safe area at the top, room for the tab bar at the bottom. */
export function Page({ children, scroll = true }: { children: ReactNode; scroll?: boolean }) {
  const c = useTheme();
  const body = scroll ? (
    <ScrollView contentContainerStyle={styles.pageContent} keyboardShouldPersistTaps="handled">{children}</ScrollView>
  ) : <View style={[styles.pageContent, { flex: 1 }]}>{children}</View>;
  return (
    <View style={{ flex: 1, backgroundColor: c.background, alignItems: 'center' }}>
      <SafeAreaView edges={['top']} style={{ flex: 1, width: '100%', maxWidth: MaxContentWidth }}>{body}</SafeAreaView>
    </View>
  );
}

/** A pushed screen with a native header. */
export function SubPage({ children }: { children: ReactNode }) {
  const c = useTheme();
  const ref = useRef<ScrollViewInstance>(null);
  const offset = useRef(0);
  const [kb, setKb] = useState(0);
  // Android draws edge-to-edge, so the window doesn't shrink for the keyboard (iOS adjusts insets itself).
  // Add room below the content and scroll the focused field above the keyboard.
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const show = Keyboard.addListener('keyboardDidShow', (e) => {
      setKb(e.endCoordinates.height);
      setTimeout(() => {
        TextInput.State.currentlyFocusedInput()?.measureInWindow((_x, y, _w, h) => {
          const over = y + h + 16 - e.endCoordinates.screenY;
          if (over > 0) ref.current?.scrollTo({ y: offset.current + over, animated: true });
        });
      }, 60);
    });
    const hide = Keyboard.addListener('keyboardDidHide', () => setKb(0));
    return () => { show.remove(); hide.remove(); };
  }, []);
  return (
    <ScrollView
      ref={ref}
      style={{ flex: 1, backgroundColor: c.background }}
      contentContainerStyle={[styles.subContent, kb ? { paddingBottom: kb + 24 } : null]}
      contentInsetAdjustmentBehavior="automatic"
      automaticallyAdjustKeyboardInsets
      keyboardShouldPersistTaps="handled"
      scrollEventThrottle={32}
      onScroll={(e) => { offset.current = e.nativeEvent.contentOffset.y; }}>
      {children}
    </ScrollView>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const c = useTheme();
  return <View style={[styles.card, { backgroundColor: c.backgroundElement }, style]}>{children}</View>;
}

export function Group({ label, children }: { label?: string; children: ReactNode }) {
  const c = useTheme();
  return (
    <View style={{ gap: 6 }}>
      {label ? <Txt type="caption" color="textSecondary" style={{ paddingHorizontal: 4 }}>{label}</Txt> : null}
      <View style={[styles.group, { backgroundColor: c.backgroundElement }]}>{children}</View>
    </View>
  );
}

/** A settings row. Shows a chevron when it has onPress and no `right`. */
export function Item({ label, value, right, onPress, danger, last, children }: {
  label?: string; value?: string; right?: ReactNode; onPress?: () => void; danger?: boolean; last?: boolean; children?: ReactNode;
}) {
  const c = useTheme();
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      style={({ pressed }) => [styles.item, !last && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.line }, pressed && { opacity: 0.6 }]}>
      {children}
      {label ? <Txt style={{ flexShrink: 1 }} color={danger ? 'expense' : 'text'}>{label}</Txt> : null}
      <View style={{ flex: 1 }} />
      {value ? <Txt type="small" color="textSecondary" numberOfLines={1} style={{ flexShrink: 1, textAlign: 'right' }}>{value}</Txt> : null}
      {right}
      {onPress && !right && !danger ? <Txt color="textSecondary" style={{ fontSize: 20, marginLeft: 2 }}>›</Txt> : null}
    </Pressable>
  );
}

export function Toggle({ value, onChange, label }: { value: boolean; onChange: (v: boolean) => void; label: string }) {
  const c = useTheme();
  if (Platform.OS === 'ios') {
    return <Switch value={value} onValueChange={onChange} trackColor={{ true: c.income, false: c.backgroundSelected }} accessibilityLabel={label} />;
  }
  // Android's native Switch can fire a stray change event when `value` changes from outside
  // (e.g. app lock turned on after the passcode screen), so draw a plain controlled toggle.
  return (
    <Pressable
      onPress={() => onChange(!value)} hitSlop={8}
      accessibilityRole="switch" accessibilityState={{ checked: value }} accessibilityLabel={label}
      style={[styles.toggle, { backgroundColor: value ? c.income : c.backgroundSelected }]}>
      <View style={[styles.knob, { alignSelf: value ? 'flex-end' : 'flex-start' }]} />
    </Pressable>
  );
}

/* ---------- controls ---------- */
export function Seg<T extends string>({ options, value, onChange, style }: {
  options: [T, string][]; value: T; onChange: (v: T) => void; style?: StyleProp<ViewStyle>;
}) {
  const c = useTheme();
  return (
    <View style={[styles.seg, { backgroundColor: c.backgroundElement }, style]} accessibilityRole="tablist">
      {options.map(([v, label]) => {
        const on = v === value;
        return (
          <Pressable key={v} onPress={() => onChange(v)} accessibilityRole="tab" accessibilityState={{ selected: on }}
            style={[styles.segBtn, on && { backgroundColor: c.segOn, shadowColor: '#000', shadowOpacity: 0.12, shadowRadius: 2, shadowOffset: { width: 0, height: 1 }, elevation: 1 }]}>
            <Txt type={on ? 'smallBold' : 'small'} color={on ? 'text' : 'textSecondary'} numberOfLines={1}>{label}</Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Chip({ label, sub, on, onPress }: { label: string; sub?: string; on?: boolean; onPress: () => void }) {
  const c = useTheme();
  return (
    <Pressable onPress={onPress} accessibilityState={{ selected: !!on }}
      style={[styles.chip, { backgroundColor: on ? c.accentSoft : c.backgroundElement }]}>
      <Txt type={on ? 'smallBold' : 'small'} color={on ? 'accent' : 'text'}>{label}</Txt>
      {sub ? <Txt type="caption" color={on ? 'accent' : 'textSecondary'} style={{ marginLeft: 4, opacity: 0.75 }}>{sub}</Txt> : null}
    </Pressable>
  );
}

export function Chips({ children }: { children: ReactNode }) {
  return <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }} keyboardShouldPersistTaps="handled">{children}</ScrollView>;
}

export function Btn({ label, onPress, kind = 'primary', disabled, style }: {
  label: string; onPress: () => void; kind?: 'primary' | 'ghost' | 'danger'; disabled?: boolean; style?: StyleProp<ViewStyle>;
}) {
  const c = useTheme();
  const bg = kind === 'primary' ? c.accent : kind === 'danger' ? c.expense : c.backgroundSelected;
  const fg = kind === 'primary' ? c.accentText : kind === 'danger' ? '#FFFFFF' : c.text;
  return (
    <Pressable onPress={onPress} disabled={disabled} accessibilityRole="button"
      style={({ pressed }) => [styles.btn, { backgroundColor: bg, opacity: disabled ? 0.4 : pressed ? 0.8 : 1 }, style]}>
      <Text style={{ color: fg, fontSize: 15, fontWeight: '600' }}>{label}</Text>
    </Pressable>
  );
}

export function Field({ label, style, ...rest }: TextInputProps & { label?: string }) {
  const c = useTheme();
  const input = (
    <TextInput placeholderTextColor={c.textSecondary}
      style={[styles.input, { color: c.text, backgroundColor: c.background, borderColor: c.backgroundSelected }, style as StyleProp<TextStyle>]}
      {...rest} />
  );
  if (!label) return input;
  return <View style={{ gap: 5, flex: 1 }}><Txt type="caption" color="textSecondary">{label}</Txt>{input}</View>;
}

export function Fab({ onPress, label, children, small }: { onPress: () => void; label: string; children: ReactNode; small?: boolean }) {
  const c = useTheme();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label}
      style={({ pressed }) => [small ? styles.fabSmall : styles.fab, { backgroundColor: small ? c.ink : c.accent, opacity: pressed ? 0.85 : 1 }]}>
      {children}
    </Pressable>
  );
}

/* ---------- money pieces ---------- */
const firstChar = (s: string) => (Array.from(s || '?')[0] || '?').toUpperCase();

export function Badge({ color, text, size = 36 }: { color: string; text: string; size?: number }) {
  return (
    <View style={{ width: size, height: size, borderRadius: size / 3, backgroundColor: color + '2B', alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ color, fontWeight: '700', fontSize: size * 0.42 }}>{firstChar(text)}</Text>
    </View>
  );
}

export function CatIcon({ cat, size }: { cat?: Category | null; size?: number }) {
  const { nm } = useI18n();
  const c = useTheme();
  return <Badge color={cat?.color ?? c.textSecondary} text={cat ? nm(cat) : '?'} size={size} />;
}

export function AccIcon({ acc, size }: { acc: Account; size?: number }) {
  const { nm } = useI18n();
  return <Badge color={TYPE_COLOR[acc.type]} text={nm(acc)} size={size} />;
}

export function Bar({ p, track }: { p: number; track?: string }) {
  const c = useTheme();
  const st = budgetState(p);
  const fill = st === 'over' ? c.expense : st === 'warn' ? c.warn : c.income;
  return (
    <View style={{ height: 8, borderRadius: 4, backgroundColor: track ?? c.backgroundSelected, overflow: 'hidden' }}>
      <View style={{ height: '100%', width: `${Math.min(100, Math.max(0, p * 100))}%`, backgroundColor: fill, borderRadius: 4 }} />
    </View>
  );
}

export function TxRow({ t, onPress }: { t: Tx; onPress: () => void }) {
  const { data } = useStore();
  const { L, nm } = useI18n();
  const a = data.accounts.find((x) => x.id === t.acc);
  let icon: ReactNode, title: string, sub: string, amount: string, color: ThemeColor = 'text';
  if (t.kind === 'transfer') {
    const b = data.accounts.find((x) => x.id === t.to);
    icon = <Badge color="#8A8F98" text="⇄" />;
    title = t.note || L('转账', 'Transfer');
    sub = `${nm(a)} → ${nm(b)}`;
    amount = b && a && b.currency !== a.currency
      ? `${money(t.amount, t.currency, '')} → ${money(t.toAmount ?? 0, b.currency, '')}`
      : money(t.amount, t.currency, '');
    color = 'textSecondary';
  } else {
    const c = data.categories.find((x) => x.id === t.cat);
    icon = <CatIcon cat={c} />;
    title = t.note || nm(c);
    sub = [t.note ? nm(c) : '', nm(a), t.rec ? L('定期', 'Recurring') : ''].filter(Boolean).join(' · ');
    amount = money(t.amount, t.currency, t.kind === 'expense' ? '-' : '+');
    color = t.kind === 'expense' ? 'expense' : 'income';
  }
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.row, pressed && { opacity: 0.6 }]} accessibilityRole="button">
      {icon}
      <View style={{ flex: 1, minWidth: 0 }}>
        <Txt numberOfLines={1}>{title}</Txt>
        <Txt type="caption" color="textSecondary" numberOfLines={1}>{sub}</Txt>
      </View>
      <Txt type="amount" color={color} style={t.kind === 'transfer' ? { fontSize: 13 } : undefined}>{amount}</Txt>
    </Pressable>
  );
}

/** Day header with that day's spending per currency. */
export function DayHeader({ date, items }: { date: string; items: Tx[] }) {
  const { lang, L } = useI18n();
  const { today } = useStore();
  const c = useTheme();
  const ex = (['SGD', 'CNY'] as const)
    .map((cur) => { const s = items.filter((t) => t.kind === 'expense' && t.currency === cur).reduce((x, t) => x + t.amount, 0); return s ? money(s, cur, '') : ''; })
    .filter(Boolean).join(' · ');
  return (
    <View style={[styles.dayH, { borderBottomColor: c.line, backgroundColor: c.background }]}>
      <Txt type="caption" color="textSecondary">{dayLabel(date, lang, today)}</Txt>
      <Txt type="caption" color="textSecondary" style={{ fontVariant: ['tabular-nums'] }}>{ex ? L('支出 ', 'Spent ') + ex : ''}</Txt>
    </View>
  );
}

/** The app mark, same drawing as the app icon: a lion with a round mane and a panda face. */
export function Mark({ size = 38 }: { size?: number }) {
  const c = useTheme();
  const r = 230, L = { x: 380, y: 525 }, P = { x: 680, y: 525 };
  const ink = '#17191C', lionInk = '#5A2A0C', fx = L.x - r * 0.32;
  return (
    <Svg width={size} height={size} viewBox="80 110 860 860">
      {Array.from({ length: 14 }, (_, i) => {
        const a = (i / 14) * Math.PI * 2;
        return <Circle key={i} cx={L.x + Math.cos(a) * r * 0.98} cy={L.y + Math.sin(a) * r * 0.98} r={r * 0.26} fill="#C9651F" />;
      })}
      <Circle cx={L.x} cy={L.y} r={r} fill="#F08A3E" />
      <Circle cx={fx - r * 0.2} cy={L.y - r * 0.12} r={r * 0.07} fill={lionInk} />
      <Circle cx={fx + r * 0.2} cy={L.y - r * 0.12} r={r * 0.07} fill={lionInk} />
      <Path d={`M ${fx - r * 0.11} ${L.y + r * 0.14} L ${fx + r * 0.11} ${L.y + r * 0.14} L ${fx} ${L.y + r * 0.27} Z`} fill={lionInk} stroke={lionInk} strokeWidth={r * 0.04} strokeLinejoin="round" />
      {[-1, 1].map((d) => <Circle key={`e${d}`} cx={P.x + d * r * 0.68} cy={P.y - r * 0.74} r={r * 0.3} fill={ink} />)}
      <Circle cx={P.x} cy={P.y} r={r} fill="#F4F2EE" stroke={c.line} strokeWidth={c.background === '#FFFFFF' ? 14 : 0} />
      {[-1, 1].map((d) => (
        <Ellipse key={`p${d}`} cx={P.x + d * r * 0.36} cy={P.y - r * 0.08} rx={r * 0.2} ry={r * 0.27} fill={ink}
          rotation={d * -28} originX={P.x + d * r * 0.36} originY={P.y - r * 0.08} />
      ))}
      {[-1, 1].map((d) => <Circle key={`y${d}`} cx={P.x + d * r * 0.34} cy={P.y - r * 0.12} r={r * 0.075} fill="#F4F2EE" />)}
      <Ellipse cx={P.x} cy={P.y + r * 0.25} rx={r * 0.11} ry={r * 0.075} fill={ink} />
    </Svg>
  );
}

/* ---------- toast ---------- */
const ToastCtx = createContext<(msg: string) => void>(() => {});
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }: { children: ReactNode }) {
  const c = useTheme();
  const [msg, setMsg] = useState('');
  const [op] = useState(() => new Animated.Value(0));
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const show = useCallback((m: string) => {
    setMsg(m);
    Animated.timing(op, { toValue: 1, duration: 160, useNativeDriver: true }).start();
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => Animated.timing(op, { toValue: 0, duration: 200, useNativeDriver: true }).start(), 2600);
  }, [op]);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  return (
    <ToastCtx.Provider value={show}>
      {children}
      <Animated.View pointerEvents="none" style={[styles.toast, { backgroundColor: c.ink, opacity: op }]} accessibilityLiveRegion="polite">
        <Text style={{ color: c.inkText, fontSize: 13, lineHeight: 19, textAlign: 'center' }}>{msg}</Text>
      </Animated.View>
    </ToastCtx.Provider>
  );
}

export const styles = StyleSheet.create({
  pageContent: { paddingHorizontal: 18, paddingTop: 8, paddingBottom: BottomTabInset + 110, gap: 14 },
  subContent: { padding: 16, paddingBottom: 48, gap: 14 },
  card: { borderRadius: 18, padding: 16, gap: 12 },
  group: { borderRadius: 16, overflow: 'hidden' },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 12, minHeight: 50 },
  seg: { flexDirection: 'row', borderRadius: 10, padding: 3, gap: 2 },
  toggle: { width: 50, height: 30, borderRadius: 15, padding: 3, justifyContent: 'center' },
  knob: { width: 24, height: 24, borderRadius: 12, backgroundColor: '#fff', elevation: 2 },
  segBtn: { flex: 1, paddingVertical: 7, paddingHorizontal: 8, borderRadius: 8, alignItems: 'center' },
  chip: { flexDirection: 'row', alignItems: 'baseline', paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999 },
  btn: { borderRadius: 12, paddingVertical: 13, paddingHorizontal: 16, alignItems: 'center' },
  input: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 11, paddingVertical: 9, fontSize: 15 },
  fab: { position: 'absolute', right: 20, bottom: BottomTabInset + 58, width: 58, height: 58, borderRadius: 29, alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 10, shadowOffset: { width: 0, height: 6 }, elevation: 6 },
  fabSmall: { position: 'absolute', right: 26, bottom: BottomTabInset + 128, width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
  dayH: { flexDirection: 'row', justifyContent: 'space-between', paddingTop: 12, paddingBottom: 4, borderBottomWidth: StyleSheet.hairlineWidth },
  toast: { position: 'absolute', alignSelf: 'center', bottom: 170, maxWidth: '82%', paddingHorizontal: 14, paddingVertical: 10, borderRadius: 12 },
});

export { Spacing };
