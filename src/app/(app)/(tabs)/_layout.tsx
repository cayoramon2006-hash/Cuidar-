import Tabs from 'expo-router/js-tabs';

import { AppTabBar } from '@/components/app-tab-bar';
import { useTheme } from '@/theme/theme-context';

export default function TabsLayout() {
  const { colors } = useTheme();

  return (
    <Tabs
      tabBar={(props) => <AppTabBar {...props} />}
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.bg } }}
    >
      <Tabs.Screen name="index" options={{ title: 'Início' }} />
      <Tabs.Screen name="remedios" options={{ title: 'Remédios' }} />
      <Tabs.Screen name="saude" options={{ title: 'Saúde' }} />
      <Tabs.Screen name="contatos" options={{ title: 'Contatos' }} />
      <Tabs.Screen name="perfil" options={{ title: 'Perfil' }} />
    </Tabs>
  );
}
