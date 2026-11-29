import type Tabs from 'expo-router/js-tabs';
import type { ComponentProps } from 'react';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText, Button, Icon, type IconName } from '@/components/ui';
import { callSamu } from '@/lib/call';
import { useTheme } from '@/theme/theme-context';

type TabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

const TABS: Record<string, { label: string; icon: IconName }> = {
  index: { label: 'Início', icon: 'home' },
  remedios: { label: 'Remédios', icon: 'pill' },
  saude: { label: 'Saúde', icon: 'heart' },
  contatos: { label: 'Contatos', icon: 'phone' },
  perfil: { label: 'Perfil', icon: 'user' },
};

// Barra inferior com o botão de emergência sempre visível acima das abas.
export function AppTabBar({ state, navigation }: TabBarProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <View style={{ backgroundColor: colors.card, borderTopWidth: 1, borderTopColor: colors.line }}>
      <View style={{ paddingHorizontal: 20, paddingTop: 10, width: '100%', maxWidth: 640, alignSelf: 'center' }}>
        <Button label="Emergência — ligar 192" icon="phone" variant="sos" onPress={callSamu} />
      </View>

      <View style={{ flexDirection: 'row', paddingTop: 6, paddingBottom: Math.max(insets.bottom, 10) }}>
        {state.routes.map((route, index) => {
          const meta = TABS[route.name];
          if (!meta) return null;
          const focused = state.index === index;
          const color = focused ? colors.blue : colors.mute;

          return (
            <Pressable
              key={route.key}
              accessibilityRole="tab"
              accessibilityState={{ selected: focused }}
              accessibilityLabel={meta.label}
              onPress={() => {
                const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
                if (!focused && !event.defaultPrevented) navigation.navigate(route.name as never);
              }}
              style={{ flex: 1, minHeight: 52, alignItems: 'center', justifyContent: 'center', gap: 3 }}
            >
              <Icon name={meta.icon} size={22} color={color} />
              <AppText variant="caption" color={color} style={{ fontWeight: focused ? '700' : '500', fontSize: 12.5 }}>
                {meta.label}
              </AppText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
