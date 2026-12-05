import { createContext, useContext, useState, type ReactNode } from 'react';

import { Seg } from '@/components/ui';
import { useI18n } from '@/i18n';
import type { CurView } from '@/lib/calc';

/** The SGD / CNY / All choice is shared by Home and Stats. */
const Ctx = createContext<[CurView, (v: CurView) => void]>(['SGD', () => {}]);

export function CurViewProvider({ children }: { children: ReactNode }) {
  const state = useState<CurView>('SGD');
  return <Ctx.Provider value={state}>{children}</Ctx.Provider>;
}

export const useCurView = () => useContext(Ctx);

export function CurSeg() {
  const { L } = useI18n();
  const [cur, setCur] = useCurView();
  return <Seg options={[['SGD', 'SGD'], ['CNY', 'CNY'], ['ALL', L('合计', 'All')]]} value={cur} onChange={setCur} />;
}
