import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { Platform, Pressable } from 'react-native';

import { Txt } from '@/components/ui';
import { useTheme } from '@/hooks/use-theme';
import { useI18n } from '@/i18n';
import { dayLabel, parseYmd, ymd } from '@/lib/dates';
import { useStore } from '@/store';

/** A date chip. iOS shows the compact native picker; Android opens the date dialog. */
export function DateField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const c = useTheme();
  const { lang, L } = useI18n();
  const { today } = useStore();
  const max = parseYmd(today);
  if (Platform.OS === 'ios') {
    return (
      <DateTimePicker
        value={parseYmd(value)} mode="date" display="compact" maximumDate={max} accentColor={c.accent}
        locale={lang === 'zh' ? 'zh-CN' : 'en-SG'} accessibilityLabel={L('日期', 'Date')}
        onValueChange={(_, d) => onChange(ymd(d))}
      />
    );
  }
  return (
    <Pressable
      accessibilityRole="button" accessibilityLabel={L('日期', 'Date')}
      onPress={() => DateTimePickerAndroid.open({ value: parseYmd(value), mode: 'date', maximumDate: max, onValueChange: (_, d) => onChange(ymd(d)) })}
      style={{ backgroundColor: c.backgroundElement, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 9 }}>
      <Txt type="small">{dayLabel(value, lang, today)}</Txt>
    </Pressable>
  );
}
