import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { useState } from 'react';
import { ScrollView, Text } from 'react-native';

import { Btn, Card, Seg, SubPage, Txt, useToast } from '@/components/ui';
import { useTheme } from '@/hooks/use-theme';
import { useI18n } from '@/i18n';
import { toCsv } from '@/lib/csv';
import { shiftMonth, ym } from '@/lib/dates';
import { useStore } from '@/store';

type Range = 'this' | 'last' | 'all';

export default function ExportScreen() {
  const { data, today } = useStore();
  const { L, lang } = useI18n();
  const c = useTheme();
  const toast = useToast();
  const [range, setRange] = useState<Range>('this');
  const m = ym(today), lm = shiftMonth(m, -1);
  const list = data.tx.filter((t) => range === 'all' || ym(t.date) === (range === 'this' ? m : lm));
  const csv = toCsv(list, data.accounts, data.categories, lang);

  const share = async () => {
    try {
      const name = `lionpanda-${range === 'all' ? 'all' : range === 'this' ? m : lm}.csv`;
      const f = new File(Paths.cache, name);
      if (f.exists) f.delete();
      f.create();
      // BOM so Excel opens Chinese text correctly.
      f.write('﻿' + csv);
      await Sharing.shareAsync(f.uri, { mimeType: 'text/csv', UTI: 'public.comma-separated-values-text', dialogTitle: name });
    } catch {
      toast(L('导出失败，再试一次', 'Export failed. Try again.'));
    }
  };

  return (
    <SubPage>
      <Seg options={[['this', L('本月', 'This month')], ['last', L('上月', 'Last month')], ['all', L('全部', 'Everything')]]} value={range} onChange={setRange} />
      <Txt type="small" color="textSecondary">{L(`${list.length} 笔记录。点下面的按钮，可以存到「文件」、发微信或邮件。`, `${list.length} records. Tap below to save to Files or send it by WeChat or email.`)}</Txt>
      <Btn label={L('导出并分享', 'Export and share')} onPress={share} disabled={!list.length} />
      <Card style={{ padding: 12 }}>
        <ScrollView horizontal>
          <Text selectable style={{ color: c.text, fontFamily: 'Menlo', fontSize: 11, lineHeight: 16 }}>
            {csv.split('\n').slice(0, 40).join('\n')}{list.length > 39 ? '\n…' : ''}
          </Text>
        </ScrollView>
      </Card>
    </SubPage>
  );
}
