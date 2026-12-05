import { useState } from 'react';

import { Btn, Card, Field, SubPage, Txt, useToast } from '@/components/ui';
import { useI18n } from '@/i18n';
import { useStore } from '@/store';

export default function RateScreen() {
  const { data, setSetting } = useStore();
  const { L } = useI18n();
  const toast = useToast();
  const [text, setText] = useState(String(data.settings.rate));
  const r = parseFloat(text);

  return (
    <SubPage>
      <Card>
        <Field label="1 SGD = ? CNY" value={text} onChangeText={setText} keyboardType="decimal-pad" />
        <Txt type="small" color="textSecondary">{r > 0 ? L(`反过来是 1 CNY = ${(1 / r).toFixed(4)} SGD`, `So 1 CNY = ${(1 / r).toFixed(4)} SGD`) : ' '}</Txt>
        <Btn label={L('保存', 'Save')} disabled={!(r > 0) || r === data.settings.rate} onPress={() => {
          setSetting('rate', Math.round(r * 10000) / 10000);
          toast(L('汇率已更新', 'Rate updated'));
        }} />
      </Card>
      <Txt type="small" color="textSecondary">
        {L('App 不联网，所以汇率由你手动填。它用在两处：首页和统计里的「合计」，以及 SGD 和 CNY 账户之间转账时自动算到账金额。改汇率不会改动已经记好的转账。',
          'The app works offline, so you set the rate yourself. It is used for the "All" totals on Home and Stats, and for the amount received when you transfer between an SGD and a CNY account. Changing it doesn’t change transfers you already saved.')}
      </Txt>
    </SubPage>
  );
}
