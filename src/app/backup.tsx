import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Alert } from 'react-native';

import { Btn, Card, SubPage, Txt, useToast } from '@/components/ui';
import { eraseAll, exportJson, importJson } from '@/db';
import { useI18n } from '@/i18n';
import { useStore } from '@/store';

export default function BackupScreen() {
  const store = useStore();
  const { data, today, setSetting, reload } = store;
  const { L } = useI18n();
  const toast = useToast();

  const backup = async () => {
    try {
      const f = new File(Paths.cache, `lionpanda-backup-${today}.json`);
      if (f.exists) f.delete();
      f.create();
      f.write(exportJson(data));
      await Sharing.shareAsync(f.uri, { mimeType: 'application/json', UTI: 'public.json', dialogTitle: L('保存备份', 'Save backup') });
      setSetting('lastBackup', new Date().toISOString());
    } catch {
      toast(L('备份失败，再试一次', 'Backup failed. Try again.'));
    }
  };

  const restore = async () => {
    const r = await DocumentPicker.getDocumentAsync({ type: ['application/json', 'public.json', '*/*'], copyToCacheDirectory: true });
    if (r.canceled || !r.assets?.[0]) return;
    let text = '';
    try { text = await new File(r.assets[0].uri).text(); } catch { return toast(L('读不了这个文件', 'Couldn’t read that file')); }
    Alert.alert(
      L('用这个备份替换现在的数据？', 'Replace your data with this backup?'),
      L('现在手机上的所有记录、账户和设置会被备份里的内容替换，不能撤销。', 'Everything on this phone now is replaced by what is in the backup. This can’t be undone.'),
      [
        { text: L('取消', 'Cancel'), style: 'cancel' },
        { text: L('替换', 'Replace'), style: 'destructive', onPress: () => {
          try { importJson(text); reload(); toast(L('已从备份恢复', 'Restored from backup')); }
          catch { toast(L('这不是狮熊账本的备份文件', 'That file isn’t a Lion & Panda backup')); }
        } },
      ],
    );
  };

  const erase = () => Alert.alert(
    L('清空所有数据？', 'Erase all data?'),
    L('所有记录、预算和定期项目都会删除，账户和分类回到默认。建议先备份。不能撤销。', 'All records, budgets and recurring items are deleted, and accounts and categories go back to the defaults. Back up first. This can’t be undone.'),
    [
      { text: L('取消', 'Cancel'), style: 'cancel' },
      { text: L('清空', 'Erase'), style: 'destructive', onPress: () => { eraseAll(); reload(); toast(L('已清空', 'Erased')); } },
    ],
  );

  const last = data.settings.lastBackup;
  return (
    <SubPage>
      <Card>
        <Txt type="caption" color="textSecondary">{L('上次备份', 'Last backup')}</Txt>
        <Txt>{last ? new Date(last).toLocaleString() : L('从未备份', 'Never')}</Txt>
        <Btn label={L('备份到文件', 'Back up to a file')} onPress={backup} />
        <Btn kind="ghost" label={L('从备份文件恢复', 'Restore from a file')} onPress={restore} />
      </Card>
      <Txt type="small" color="textSecondary">
        {L('App 不联网，换手机时靠这个搬数据：把全部数据存成一个 .json 文件，放到 iCloud、Google Drive 或电脑里，在新手机上恢复。',
          'The app is offline, so this is how you move to a new phone: save everything as one .json file to iCloud, Google Drive or your computer, then restore it on the new phone.')}
      </Txt>
      <Btn kind="danger" label={L('清空所有数据', 'Erase all data')} onPress={erase} style={{ marginTop: 16 }} />
    </SubPage>
  );
}
