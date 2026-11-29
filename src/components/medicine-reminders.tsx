import { Pressable, View } from 'react-native';

import { AppText, Card, IconBox, Toggle } from '@/components/ui';
import { useMedicineReminders } from '@/hooks/use-medicine-reminders';
import type { ReminderMedicine } from '@/services/reminders';
import { useTheme } from '@/theme/theme-context';

export function MedicineReminders({ medicines }: { medicines: ReminderMedicine[] }) {
  const { colors } = useTheme();
  const { supported, unavailableReason, enabled, busy, feedback, enable, disable, sendTest } =
    useMedicineReminders(medicines);

  if (!supported) {
    return (
      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <IconBox name="bell-off" tone="amber" />
          <View style={{ flex: 1 }}>
            <AppText variant="label">Lembretes indisponíveis aqui</AppText>
            <AppText variant="muted">
              {unavailableReason === 'expo-go'
                ? 'O Expo Go no Android não permite notificações. Use um development build (npx expo run:android) ou um iPhone.'
                : 'Os avisos nos horários funcionam no aplicativo do celular, não no navegador.'}
            </AppText>
          </View>
        </View>
      </Card>
    );
  }

  return (
    <Card>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <IconBox name={enabled ? 'bell' : 'bell-off'} tone={enabled ? 'teal' : 'amber'} />
        <View style={{ flex: 1 }}>
          <AppText variant="label">{enabled ? 'Lembretes ativados' : 'Lembretes desativados'}</AppText>
          <AppText variant="muted">
            {enabled ? 'Aviso no horário de cada remédio' : 'Ative para receber um aviso no horário'}
          </AppText>
        </View>
        <Toggle
          label="Lembretes de remédios"
          value={enabled}
          disabled={busy}
          onValueChange={(value) => (value ? enable() : disable())}
        />
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Enviar um aviso de teste"
        disabled={busy}
        onPress={sendTest}
        style={{ minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' }}
      >
        <AppText variant="label" color={colors.blue} style={{ textDecorationLine: 'underline' }}>
          Enviar aviso de teste
        </AppText>
      </Pressable>

      {feedback ? (
        <AppText
          variant="muted"
          color={feedback.kind === 'error' ? colors.danger : colors.teal}
          style={{ fontWeight: '600' }}
        >
          {feedback.text}
        </AppText>
      ) : null}
    </Card>
  );
}
