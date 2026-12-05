import { getLocales } from 'expo-localization';
import { useCallback } from 'react';

import type { Lang } from '@/lib/types';
import { useStore } from '@/store';

export function systemLang(): Lang {
  return getLocales()[0]?.languageCode === 'zh' ? 'zh' : 'en';
}

/**
 * Strings live next to the code that uses them: `L('支出', 'Expense')`.
 * `nm(x)` picks the name of an account or category in the current language.
 */
export function useI18n() {
  const { data } = useStore();
  const setting = data.settings.lang;
  const lang: Lang = setting === 'system' ? systemLang() : setting;
  const L = useCallback((zh: string, en: string) => (lang === 'zh' ? zh : en), [lang]);
  const nm = useCallback((o?: { zh: string; en: string } | null) => (o ? (lang === 'zh' ? o.zh : o.en) : ''), [lang]);
  return { lang, setting, L, nm };
}
