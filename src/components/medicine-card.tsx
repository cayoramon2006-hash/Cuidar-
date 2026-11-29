import { Pressable, View } from 'react-native';

import { AppText, Badge, Button, Card, IconBox } from '@/components/ui';
import { useTheme } from '@/theme/theme-context';
import type { Medicine } from '@/features/medicines/types';

export function MedicineCard({
  medicine,
  taken,
  onToggle,
  onEdit,
  compact,
}: {
  medicine: Medicine;
  taken: boolean;
  onToggle: () => void;
  onEdit?: () => void;
  compact?: boolean;
}) {
  const { colors } = useTheme();

  return (
    <Card>
      <Pressable
        accessibilityRole={onEdit ? 'button' : undefined}
        accessibilityLabel={`${medicine.name}, ${medicine.dose}, às ${medicine.time}${onEdit ? '. Toque para editar' : ''}`}
        disabled={!onEdit}
        onPress={onEdit}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}
      >
        <IconBox name="pill" tone={taken ? 'teal' : 'blue'} />
        <View style={{ flex: 1 }}>
          <AppText variant="label">{medicine.name}</AppText>
          <AppText variant="muted">
            {medicine.dose} · {medicine.time}
          </AppText>
        </View>
        {taken ? <Badge label="Tomado" icon="check" tone="teal" /> : compact ? null : <Badge label="Pendente" tone="amber" />}
      </Pressable>

      {medicine.notes && !compact ? (
        <AppText variant="muted" color={colors.mute}>
          {medicine.notes}
        </AppText>
      ) : null}

      {taken ? (
        <Button label="Desfazer" variant="secondary" onPress={onToggle} accessibilityLabel={`Desfazer: ${medicine.name} tomado`} />
      ) : (
        <Button label="Marcar como tomado" icon="check" onPress={onToggle} accessibilityLabel={`Marcar ${medicine.name} como tomado`} />
      )}
    </Card>
  );
}
