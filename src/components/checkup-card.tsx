import { useRouter } from 'expo-router';
import { View } from 'react-native';

import { AppText, Button, Card, IconBox } from '@/components/ui';
import { useHealth } from '@/features/health/health-context';
import { LABELS } from '@/features/health/types';
import { clockOf, relativeDay } from '@/lib/dates';
import { useTheme } from '@/theme/theme-context';

// Cartão do Início: convida a fazer o check-up do dia ou mostra que já foi feito.
export function CheckupCard() {
  const router = useRouter();
  const { colors } = useTheme();
  const { today, recent } = useHealth();

  if (today.checkupAt) {
    return (
      <Card style={{ backgroundColor: colors.tealTint, borderColor: colors.tealTint }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <IconBox name="check-circle" />
          <View style={{ flex: 1 }}>
            <AppText variant="label" color={colors.teal}>
              Check-up de hoje feito
            </AppText>
            <AppText variant="muted" color={colors.teal}>
              Às {clockOf(today.checkupAt)}
              {today.feeling ? ` — “${LABELS.feeling[today.feeling]}”` : ''}
            </AppText>
          </View>
        </View>
        <Button label="Refazer ou completar" variant="secondary" onPress={() => router.push('/checkup')} />
      </Card>
    );
  }

  const previous = recent(7)
    .filter((entry) => entry.day?.checkupAt && entry.day.feeling)
    .pop();

  return (
    <Card style={{ borderColor: colors.teal, borderWidth: 1.5 }}>
      <AppText variant="section">Check-up de hoje</AppText>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <IconBox name="heart" />
        <View style={{ flex: 1 }}>
          <AppText variant="label">Como você está hoje?</AppText>
          <AppText variant="muted">Leva cerca de 1 minuto.</AppText>
        </View>
      </View>
      <Button label="Fazer check-up agora" onPress={() => router.push('/checkup')} />
      {previous?.day?.feeling ? (
        <AppText variant="caption">
          Último check-up: {relativeDay(previous.date)} — “{LABELS.feeling[previous.day.feeling]}”
        </AppText>
      ) : null}
    </Card>
  );
}
