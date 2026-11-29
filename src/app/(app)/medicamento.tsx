import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { AppText, Button, EmptyState, Field, Screen, ScreenHeader } from '@/components/ui';
import { useMedicines } from '@/features/medicines/medicines-context';
import { validateMedicine, type MedicineInput } from '@/features/medicines/types';
import { confirmAction } from '@/lib/confirm';
import { useTheme } from '@/theme/theme-context';

// Aceita só números e coloca os dois pontos sozinho: "0830" -> "08:30".
function formatTime(text: string) {
  const digits = text.replace(/\D/g, '').slice(0, 4);
  return digits.length > 2 ? `${digits.slice(0, 2)}:${digits.slice(2)}` : digits;
}

export default function MedicineFormScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { medicines, add, edit, remove } = useMedicines();

  const existing = id ? medicines.find((m) => m.id === id) : undefined;
  const [name, setName] = useState(existing?.name ?? '');
  const [dose, setDose] = useState(existing?.dose ?? '');
  const [time, setTime] = useState(existing?.time ?? '');
  const [notes, setNotes] = useState(existing?.notes ?? '');
  const [errors, setErrors] = useState<Partial<Record<keyof MedicineInput, string>>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

  if (id && !existing) {
    return (
      <Screen bottomInset>
        <ScreenHeader back title="Remédio" />
        <EmptyState icon="alert-circle" title="Remédio não encontrado" text="Ele pode ter sido excluído." actionLabel={undefined} />
        <Button label="Voltar" variant="secondary" onPress={close} />
      </Screen>
    );
  }

  async function save() {
    const input: MedicineInput = { name, dose, time, notes };
    const found = validateMedicine(input);
    setErrors(found);
    setFormError(null);
    if (Object.keys(found).length > 0) return;

    setBusy(true);
    const result = existing ? await edit(existing.id, input) : await add(input);
    setBusy(false);

    if (result.ok) close();
    else setFormError(result.error);
  }

  async function destroy() {
    if (!existing) return;
    const ok = await confirmAction('Excluir remédio?', `"${existing.name}" será removido da sua lista.`, 'Excluir');
    if (!ok) return;

    setBusy(true);
    const result = await remove(existing.id);
    setBusy(false);

    if (result.ok) close();
    else setFormError(result.error);
  }

  return (
    <Screen keyboard bottomInset>
      <ScreenHeader back title={existing ? 'Editar remédio' : 'Novo remédio'} subtitle="Preencha o nome, a dose e o horário." />

      <View style={{ gap: 16 }}>
        <Field label="Nome do remédio" icon="edit-3" value={name} onChangeText={setName} placeholder="Ex.: Losartana" autoCapitalize="sentences" error={errors.name} returnKeyType="next" />
        <Field label="Dose" icon="droplet" value={dose} onChangeText={setDose} placeholder="Ex.: 50 mg ou 1 comprimido" autoCapitalize="none" error={errors.dose} returnKeyType="next" />
        <Field
          label="Horário"
          icon="clock"
          value={time}
          onChangeText={(t) => setTime(formatTime(t))}
          placeholder="08:30"
          keyboardType="number-pad"
          maxLength={5}
          error={errors.time}
          hint="Digite só os números, por exemplo 0830."
        />
        <Field label="Observações (opcional)" icon="file-text" value={notes} onChangeText={setNotes} placeholder="Ex.: tomar após o café" autoCapitalize="sentences" multiline />

        {formError ? (
          <AppText variant="body" color={colors.danger} style={{ fontWeight: '600' }}>
            {formError}
          </AppText>
        ) : null}

        <Button label={existing ? 'Salvar alterações' : 'Salvar remédio'} icon="check" onPress={save} loading={busy} />
        <Button label="Cancelar" variant="secondary" onPress={close} disabled={busy} />
        {existing ? <Button label="Excluir remédio" icon="trash-2" variant="danger" onPress={destroy} disabled={busy} /> : null}
      </View>
    </Screen>
  );
}
