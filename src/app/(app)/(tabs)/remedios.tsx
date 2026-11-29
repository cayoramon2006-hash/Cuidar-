import { useRouter } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, View } from 'react-native';

import { MedicineCard } from '@/components/medicine-card';
import { MedicineReminders } from '@/components/medicine-reminders';
import { OfflineNotice } from '@/components/offline-notice';
import { AppText, EmptyState, Icon, Screen, ScreenHeader } from '@/components/ui';
import { useMedicines } from '@/features/medicines/medicines-context';
import type { Medicine } from '@/features/medicines/types';
import { useTheme } from '@/theme/theme-context';

const PERIODS: { key: string; label: string; test: (hour: number) => boolean }[] = [
  { key: 'manha', label: 'Manhã', test: (h) => h < 12 },
  { key: 'tarde', label: 'Tarde', test: (h) => h >= 12 && h < 18 },
  { key: 'noite', label: 'Noite', test: (h) => h >= 18 },
];

export default function MedicinesScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { medicines, isTakenToday, toggleTaken } = useMedicines();

  const reminderList = useMemo(
    () => medicines.map(({ id, name, dose, time }) => ({ id, name, dose, time })),
    [medicines],
  );

  const groups = PERIODS.map((period) => ({
    ...period,
    items: medicines.filter((m: Medicine) => period.test(Number(m.time.slice(0, 2)))),
  })).filter((group) => group.items.length > 0);

  return (
    <Screen>
      <ScreenHeader
        title="Remédios"
        right={
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Adicionar remédio"
            onPress={() => router.push('/medicamento')}
            style={({ pressed }) => ({
              width: 52,
              height: 52,
              borderRadius: 16,
              backgroundColor: colors.btn,
              alignItems: 'center',
              justifyContent: 'center',
              opacity: pressed ? 0.8 : 1,
            })}
          >
            <Icon name="plus" size={26} color={colors.onBtn} />
          </Pressable>
        }
      />

      <OfflineNotice />

      {medicines.length === 0 ? (
        <EmptyState
          icon="plus-circle"
          title="Nenhum remédio cadastrado"
          text="Toque em + para cadastrar o nome, a dose e o horário. Você pode editar ou excluir depois."
          actionLabel="Adicionar remédio"
          onAction={() => router.push('/medicamento')}
        />
      ) : (
        <>
          <MedicineReminders medicines={reminderList} />

          {groups.map((group) => (
            <View key={group.key} style={{ gap: 10 }}>
              <AppText variant="section" style={{ marginTop: 6 }}>
                {group.label}
              </AppText>
              {group.items.map((medicine) => (
                <MedicineCard
                  key={medicine.id}
                  medicine={medicine}
                  taken={isTakenToday(medicine)}
                  onToggle={() => toggleTaken(medicine.id)}
                  onEdit={() => router.push({ pathname: '/medicamento', params: { id: medicine.id } })}
                />
              ))}
            </View>
          ))}
        </>
      )}
    </Screen>
  );
}
