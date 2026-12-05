import * as LocalAuthentication from 'expo-local-authentication';
import * as SecureStore from 'expo-secure-store';
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Animated, AppState, BackHandler, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BackspaceIcon } from '@/components/icons';
import { Mark, Txt } from '@/components/ui';
import { useTheme } from '@/hooks/use-theme';
import { useI18n } from '@/i18n';
import { useStore } from '@/store';

export const PIN_KEY = 'lionpanda.pin';

/* A tiny global switch, so "Lock now" works from any screen. */
let locked = false;
const subs = new Set<() => void>();
const setLocked = (v: boolean) => { locked = v; subs.forEach((f) => f()); };
const useLocked = () => useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, () => locked);
export const lockNow = () => setLocked(true);

export async function savePin(pin: string) {
  await SecureStore.setItemAsync(PIN_KEY, pin);
}

export async function turnOffLock(store: ReturnType<typeof useStore>) {
  await SecureStore.deleteItemAsync(PIN_KEY);
  store.setSetting('lockOn', false);
}

/** 4-digit pad used both to unlock and to set the passcode. */
export function PinPad({ title, error, onDone, onCancel, onBiometric, biometricLabel }: {
  title: string; error?: string; onDone: (pin: string) => void; onCancel?: () => void; onBiometric?: () => void; biometricLabel?: string;
}) {
  const c = useTheme();
  const { L } = useI18n();
  const [val, setVal] = useState('');
  const [shake] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (!error) return;
    Animated.sequence([-10, 10, -6, 6, 0].map((x) => Animated.timing(shake, { toValue: x, duration: 50, useNativeDriver: true }))).start();
  }, [error, shake]);
  const press = (d: string) => {
    const v = val + d;
    if (v.length < 4) return setVal(v);
    setVal('');
    onDone(v);
  };
  return (
    <SafeAreaView style={[s.wrap, { backgroundColor: c.background }]}>
      <Mark size={56} />
      <Txt type="heading" style={{ fontSize: 18 }}>{title}</Txt>
      <Animated.View style={[s.dots, { transform: [{ translateX: shake }] }]}>
        {[0, 1, 2, 3].map((i) => <View key={i} style={[s.dot, { borderColor: c.text, backgroundColor: i < val.length ? c.text : 'transparent' }]} />)}
      </Animated.View>
      <Txt type="small" color="expense" style={{ height: 18 }}>{error ?? ''}</Txt>
      <View style={s.pad}>
        {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => <PinKey key={d} d={d} onPress={press} />)}
        {onBiometric ? (
          <Pressable onPress={onBiometric} style={s.side}><Txt type="small" color="accent">{biometricLabel}</Txt></Pressable>
        ) : onCancel ? (
          <Pressable onPress={onCancel} style={s.side}><Txt type="small" color="accent">{L('取消', 'Cancel')}</Txt></Pressable>
        ) : <View style={s.side} />}
        <PinKey d="0" onPress={press} />
        <Pressable onPress={() => setVal(val.slice(0, -1))} style={s.side} accessibilityLabel={L('删除', 'Delete')}><BackspaceIcon color={c.text} /></Pressable>
      </View>
    </SafeAreaView>
  );
}

function PinKey({ d, onPress }: { d: string; onPress: (d: string) => void }) {
  const c = useTheme();
  return (
    <Pressable onPress={() => onPress(d)} style={({ pressed }) => [s.key, { backgroundColor: pressed ? c.backgroundSelected : c.backgroundElement }]} accessibilityLabel={d}>
      <Text style={[s.keyText, { color: c.text }]}>{d}</Text>
    </Pressable>
  );
}

/** Covers the whole app while it's locked. Locks on start and whenever the app goes to the background. */
export function LockGate() {
  const { data } = useStore();
  const { L } = useI18n();
  const on = data.settings.lockOn;
  const isLocked = useLocked();
  const [error, setError] = useState('');
  const [bio, setBio] = useState<string | null>(null);
  const started = useRef(false);

  useEffect(() => {
    if (!started.current) { started.current = true; if (on) setLocked(true); }
    const sub = AppState.addEventListener('change', (st) => { if (st === 'background' && on) setLocked(true); });
    return () => sub.remove();
  }, [on]);

  useEffect(() => {
    (async () => {
      if (!(await LocalAuthentication.hasHardwareAsync()) || !(await LocalAuthentication.isEnrolledAsync())) return setBio(null);
      const types = await LocalAuthentication.supportedAuthenticationTypesAsync();
      setBio(types.includes(LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION) ? L('面容 ID', 'Face ID') : L('指纹', 'Fingerprint'));
    })().catch(() => setBio(null));
  }, [L]);

  // Android: the back button must not move the screens behind the lock.
  useEffect(() => {
    if (!on || !isLocked) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => true);
    return () => sub.remove();
  }, [on, isLocked]);

  const biometric = useCallback(async () => {
    const r = await LocalAuthentication.authenticateAsync({ promptMessage: L('解锁狮熊账本', 'Unlock Lion & Panda'), disableDeviceFallback: true, cancelLabel: L('用密码', 'Use passcode') });
    if (r.success) { setError(''); setLocked(false); }
  }, [L]);

  // Offer Face ID / fingerprint as soon as the lock screen shows.
  useEffect(() => {
    if (!on || !isLocked || !bio) return;
    LocalAuthentication.authenticateAsync({ promptMessage: L('解锁狮熊账本', 'Unlock Lion & Panda'), disableDeviceFallback: true, cancelLabel: L('用密码', 'Use passcode') })
      .then((r) => { if (r.success) setLocked(false); })
      .catch(() => {});
  }, [on, isLocked, bio, L]);

  if (!on || !isLocked) return null;
  return (
    <View style={StyleSheet.absoluteFill}>
      <PinPad
        title={L('输入密码', 'Enter passcode')}
        error={error}
        onBiometric={bio ? biometric : undefined}
        biometricLabel={bio ?? undefined}
        onDone={async (pin) => {
          const saved = await SecureStore.getItemAsync(PIN_KEY);
          if (pin === saved) { setError(''); setLocked(false); }
          else setError(L('密码不对，再试一次', 'Wrong passcode. Try again.'));
        }}
      />
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { flex: 1, alignItems: 'center', paddingTop: 70, gap: 14 },
  dots: { flexDirection: 'row', gap: 16 },
  dot: { width: 13, height: 13, borderRadius: 7, borderWidth: 1.5 },
  pad: { flexDirection: 'row', flexWrap: 'wrap', width: 3 * 72 + 2 * 24, columnGap: 24, rowGap: 14, marginTop: 6 },
  key: { width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center' },
  keyText: { fontSize: 28, fontWeight: '500' },
  side: { width: 72, height: 72, alignItems: 'center', justifyContent: 'center' },
});
