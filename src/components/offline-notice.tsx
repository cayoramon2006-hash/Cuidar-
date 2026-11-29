import { View } from 'react-native';

import { AppText, Button, Card, IconBox } from '@/components/ui';
import { useContacts } from '@/features/contacts/contacts-context';
import { useHealth } from '@/features/health/health-context';
import { useMedicines } from '@/features/medicines/medicines-context';
import { useTheme } from '@/theme/theme-context';

// Aparece quando a conta é do servidor e não há conexão: mostra os últimos dados salvos.
export function OfflineNotice() {
  const { colors } = useTheme();
  const medicines = useMedicines();
  const health = useHealth();
  const contacts = useContacts();

  if (!medicines.offline && !health.offline && !contacts.offline) return null;

  function retry() {
    medicines.reload();
    health.reload();
    contacts.reload();
  }

  return (
    <Card style={{ backgroundColor: colors.amberTint, borderColor: colors.amberTint }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }} accessibilityLiveRegion="polite">
        <IconBox name="wifi-off" tone="amber" />
        <View style={{ flex: 1 }}>
          <AppText variant="label" color={colors.amberInk}>
            Sem conexão com o servidor
          </AppText>
          <AppText variant="muted" color={colors.amberInk}>
            Mostrando os últimos dados salvos. Alterações precisam de conexão.
          </AppText>
        </View>
      </View>
      <Button label="Tentar de novo" icon="refresh-cw" variant="secondary" onPress={retry} />
    </Card>
  );
}
