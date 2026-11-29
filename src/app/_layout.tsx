import { DarkTheme, DefaultTheme, Stack, ThemeProvider as NavigationThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { AuthProvider, useAuth } from '@/features/auth/auth-context';
import { ContactsProvider } from '@/features/contacts/contacts-context';
import { HealthProvider } from '@/features/health/health-context';
import { MedicinesProvider } from '@/features/medicines/medicines-context';
import { ConnectionProvider } from '@/features/server/connection-context';
import { ThemeProvider, useTheme } from '@/theme/theme-context';

SplashScreen.preventAutoHideAsync();

function Root() {
  const { user, loading } = useAuth();
  const { colors, isDark } = useTheme();

  useEffect(() => {
    if (!loading) SplashScreen.hideAsync();
  }, [loading]);

  if (loading) return null;

  const base = isDark ? DarkTheme : DefaultTheme;
  const navigationTheme = {
    ...base,
    colors: { ...base.colors, background: colors.bg, card: colors.card, text: colors.ink, border: colors.line, primary: colors.blue },
  };

  return (
    <NavigationThemeProvider value={navigationTheme}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}>
        {/* Sem sessão: só login e cadastro. Com sessão: só o app. */}
        <Stack.Protected guard={!!user}>
          <Stack.Screen name="(app)" />
        </Stack.Protected>
        <Stack.Protected guard={!user}>
          <Stack.Screen name="login" />
          <Stack.Screen name="cadastro" />
        </Stack.Protected>
      </Stack>
    </NavigationThemeProvider>
  );
}

export default function RootLayout() {
  return (
    <ThemeProvider>
      <ConnectionProvider>
        <AuthProvider>
          <MedicinesProvider>
            <HealthProvider>
              <ContactsProvider>
                <Root />
              </ContactsProvider>
            </HealthProvider>
          </MedicinesProvider>
        </AuthProvider>
      </ConnectionProvider>
    </ThemeProvider>
  );
}
