import { Stack } from 'expo-router';

import { useTheme } from '@/theme/theme-context';

export default function AppLayout() {
  const { colors } = useTheme();

  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="medicamento" options={{ presentation: 'modal' }} />
      <Stack.Screen name="contato" options={{ presentation: 'modal' }} />
      <Stack.Screen name="hospitais" />
      <Stack.Screen name="checkup" />
      <Stack.Screen name="registro" options={{ presentation: 'modal' }} />
    </Stack>
  );
}
