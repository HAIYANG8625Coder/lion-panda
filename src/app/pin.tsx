import { router } from 'expo-router';
import { useState } from 'react';
import { Platform } from 'react-native';

import { PinPad, savePin } from '@/components/lock';
import { useToast } from '@/components/ui';
import { useI18n } from '@/i18n';
import { useStore } from '@/store';

/** Sets the 4-digit passcode: type it, then type it again. */
export default function PinScreen() {
  const { setSetting } = useStore();
  const { L } = useI18n();
  const toast = useToast();
  const [first, setFirst] = useState<string | null>(null);
  const [error, setError] = useState('');

  return (
    <PinPad
      key={first ? 'confirm' : 'set'}
      title={first ? L('再输入一次', 'Enter it again') : L('设置 4 位密码', 'Set a 4-digit passcode')}
      error={error}
      onCancel={() => router.back()}
      onDone={async (pin) => {
        if (!first) { setFirst(pin); setError(''); return; }
        if (pin !== first) { setFirst(null); setError(L('两次不一样，请重新设置', 'They didn’t match. Set it again.')); return; }
        await savePin(pin);
        setSetting('lockOn', true);
        toast(Platform.OS === 'ios'
          ? L('应用锁已打开。下次打开 App 要输入密码或用面容 ID。', 'App lock is on. You’ll need the passcode or Face ID to open the app.')
          : L('应用锁已打开。下次打开 App 要输入密码或用指纹。', 'App lock is on. You’ll need the passcode or your fingerprint to open the app.'));
        router.back();
      }}
    />
  );
}
