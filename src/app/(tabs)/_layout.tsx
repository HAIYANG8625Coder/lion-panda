import AppTabs from '@/components/app-tabs';
import { CurViewProvider } from '@/components/cur-seg';

export default function TabLayout() {
  return (
    <CurViewProvider>
      <AppTabs />
    </CurViewProvider>
  );
}
