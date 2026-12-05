import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Appearance, useColorScheme } from 'react-native';

import { LockGate } from '@/components/lock';
import { ToastProvider } from '@/components/ui';
import { Colors } from '@/constants/theme';
import { useI18n } from '@/i18n';
import { StoreProvider, useStore } from '@/store';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  return (
    <StoreProvider>
      <App />
    </StoreProvider>
  );
}

function App() {
  const { data } = useStore();
  const { L } = useI18n();
  const theme = data.settings.theme;
  useEffect(() => {
    Appearance.setColorScheme(theme === 'system' ? 'unspecified' : theme);
  }, [theme]);
  useEffect(() => {
    SplashScreen.hideAsync();
  }, []);
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const c = Colors[scheme];
  const nav = scheme === 'dark' ? DarkTheme : DefaultTheme;

  return (
    <ThemeProvider value={{ ...nav, colors: { ...nav.colors, primary: c.accent, background: c.background, card: c.background, text: c.text, border: c.line } }}>
      <ToastProvider>
        <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
        <Stack screenOptions={{ statusBarStyle: scheme === 'dark' ? 'light' : 'dark', headerTintColor: c.accent, headerTitleStyle: { color: c.text }, headerBackTitle: L('返回', 'Back'), headerShadowVisible: false }}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false, title: L('首页', 'Home') }} />
          <Stack.Screen name="add" options={{ presentation: 'modal', headerShown: false }} />
          <Stack.Screen name="voice" options={{ presentation: 'modal', headerShown: false }} />
          <Stack.Screen name="pin" options={{ presentation: 'fullScreenModal', headerShown: false }} />
          <Stack.Screen name="accounts" options={{ title: L('账户', 'Accounts') }} />
          <Stack.Screen name="budget" options={{ title: L('预算', 'Budgets') }} />
          <Stack.Screen name="categories" options={{ title: L('分类管理', 'Categories') }} />
          <Stack.Screen name="recurring" options={{ title: L('定期记账', 'Recurring') }} />
          <Stack.Screen name="rate" options={{ title: L('汇率', 'Exchange rate') }} />
          <Stack.Screen name="export" options={{ title: L('导出 CSV', 'Export CSV') }} />
          <Stack.Screen name="backup" options={{ title: L('备份与恢复', 'Backup & restore') }} />
        </Stack>
        <LockGate />
      </ToastProvider>
    </ThemeProvider>
  );
}
