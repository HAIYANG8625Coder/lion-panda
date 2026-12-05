import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { lockNow, turnOffLock } from '@/components/lock';
import { Group, Item, Mark, Page, Seg, Toggle, Txt, useToast } from '@/components/ui';
import { useI18n } from '@/i18n';
import { balance } from '@/lib/calc';
import { money } from '@/lib/money';
import type { Currency, Settings } from '@/lib/types';
import { useStore } from '@/store';

export default function MeScreen() {
  const store = useStore();
  const { data, setSetting } = store;
  const { L, setting } = useI18n();
  const toast = useToast();
  const nw = (cur: Currency) => data.accounts.filter((a) => a.currency === cur).reduce((s, a) => s + balance(a, data.tx), 0);
  const fmtBudget = (cur: Currency) => (data.budgets[cur].total ? money(data.budgets[cur].total, cur) : L('未设置', 'None'));

  return (
    <Page>
      <Txt type="title" style={{ paddingTop: 4 }}>{L('我的', 'Me')}</Txt>
      <View style={s.profile}>
        <Mark size={52} />
        <View style={{ flex: 1 }}>
          <Txt type="heading" style={{ fontSize: 20 }}>{L('狮熊账本', 'Lion & Panda')}</Txt>
          <Txt type="caption" color="textSecondary">{L('数据只存在这台手机上 · 不联网', 'Data stays on this phone · Works offline')}</Txt>
        </View>
      </View>

      <Group label={L('钱', 'Money')}>
        <Item label={L('账户', 'Accounts')} value={`${money(nw('SGD'), 'SGD')} · ${money(nw('CNY'), 'CNY')}`} onPress={() => router.push('/accounts')} />
        <Item label={L('预算', 'Budgets')} value={`${fmtBudget('SGD')} · ${fmtBudget('CNY')}`} onPress={() => router.push('/budget')} />
        <Item label={L('分类管理', 'Categories')} value={String(data.categories.filter((c) => !c.hidden).length)} onPress={() => router.push('/categories')} />
        <Item label={L('定期记账', 'Recurring')} value={L(`${data.recurring.filter((r) => r.on).length} 项开启`, `${data.recurring.filter((r) => r.on).length} on`)} onPress={() => router.push('/recurring')} />
        <Item last label={L('汇率', 'Exchange rate')} value={`1 SGD = ${data.settings.rate} CNY`} onPress={() => router.push('/rate')} />
      </Group>

      <Group label={L('偏好', 'Preferences')}>
        <Item label={L('语言', 'Language')} right={
          <Seg style={s.seg} options={[['system', L('系统', 'Auto')], ['zh', '中文'], ['en', 'EN']]} value={setting}
            onChange={(v) => setSetting('lang', v as Settings['lang'])} />} />
        <Item label={L('外观', 'Theme')} right={
          <Seg style={s.seg} options={[['system', L('系统', 'Auto')], ['light', L('浅色', 'Light')], ['dark', L('深色', 'Dark')]]} value={data.settings.theme}
            onChange={(v) => setSetting('theme', v as Settings['theme'])} />} />
        <Item last={!data.settings.lockOn} label={L('应用锁', 'App lock')} right={
          <Toggle label={L('应用锁', 'App lock')} value={data.settings.lockOn} onChange={async (on) => {
            if (on) router.push({ pathname: '/pin', params: { mode: 'set' } });
            else { await turnOffLock(store); toast(L('应用锁已关闭', 'App lock is off')); }
          }} />} />
        {data.settings.lockOn ? <Item last label={L('立即锁定', 'Lock now')} onPress={lockNow} /> : null}
      </Group>

      <Group label={L('数据', 'Data')}>
        <Item label={L('导出 CSV', 'Export CSV')} onPress={() => router.push('/export')} />
        <Item last label={L('备份与恢复', 'Backup & restore')} value={data.settings.lastBackup ? L('上次 ', 'Last ') + data.settings.lastBackup.slice(0, 10) : L('从未备份', 'Never')} onPress={() => router.push('/backup')} />
      </Group>
      <Txt type="caption" color="textSecondary" style={{ textAlign: 'center' }}>{L('狮熊账本 1.0', 'Lion & Panda 1.0')}</Txt>
    </Page>
  );
}

const s = StyleSheet.create({
  profile: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 4 },
  seg: { width: 190 },
});
