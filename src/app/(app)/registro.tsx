import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { AppText, Button, Field, Screen, ScreenHeader } from '@/components/ui';
import { useHealth } from '@/features/health/health-context';
import { parseNumber, validateMeasures } from '@/features/health/types';
import { useTheme } from '@/theme/theme-context';

type Kind = 'pressao' | 'pulso' | 'peso';

const asText = (n: number | null) => (n == null ? '' : String(n).replace('.', ','));

// Registro manual de uma medida (o app não mede: guarda o que a pessoa informa).
export default function RegisterScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { type } = useLocalSearchParams<{ type?: string }>();
  const kind: Kind = type === 'pulso' || type === 'peso' ? type : 'pressao';
  const { today, save } = useHealth();

  const [systolic, setSystolic] = useState(asText(today.systolic));
  const [diastolic, setDiastolic] = useState(asText(today.diastolic));
  const [pulse, setPulse] = useState(asText(today.pulse));
  const [weight, setWeight] = useState(asText(today.weightKg));
  const [errors, setErrors] = useState<ReturnType<typeof validateMeasures>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const title = { pressao: 'Registrar pressão', pulso: 'Registrar pulso', peso: 'Registrar peso' }[kind];

  async function submit() {
    setFormError(null);
    const values =
      kind === 'pressao'
        ? { systolic: parseNumber(systolic), diastolic: parseNumber(diastolic) }
        : kind === 'pulso'
          ? { pulse: parseNumber(pulse) }
          : { weightKg: parseNumber(weight) };

    const entries = Object.entries(values);
    const found: ReturnType<typeof validateMeasures> = validateMeasures(
      Object.fromEntries(entries.map(([k, v]) => [k, typeof v === 'number' && Number.isNaN(v) ? null : v])),
    );
    for (const [key, value] of entries) {
      if (typeof value === 'number' && Number.isNaN(value)) found[key as keyof typeof found] = 'Digite apenas números.';
      else if (value == null && kind !== 'pressao') found[key as keyof typeof found] = 'Digite um valor.';
    }
    if (kind === 'pressao' && values.systolic == null && values.diastolic == null) found.systolic = 'Digite os dois valores.';

    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setBusy(true);
    const result = await save(values);
    setBusy(false);
    if (result.ok) close();
    else setFormError(result.error);
  }

  return (
    <Screen keyboard bottomInset>
      <ScreenHeader back title={title} subtitle="Digite o que o seu aparelho mostrou." />

      <View style={{ gap: 16 }}>
        {kind === 'pressao' ? (
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <View style={{ flex: 1 }}>
              <Field label="Máxima" value={systolic} onChangeText={setSystolic} placeholder="120" keyboardType="number-pad" maxLength={3} error={errors.systolic} hint="O número maior (ex.: 12 → 120)." />
            </View>
            <View style={{ flex: 1 }}>
              <Field label="Mínima" value={diastolic} onChangeText={setDiastolic} placeholder="80" keyboardType="number-pad" maxLength={3} error={errors.diastolic} hint="O número menor." />
            </View>
          </View>
        ) : null}
        {kind === 'pulso' ? <Field label="Batimentos por minuto" value={pulse} onChangeText={setPulse} placeholder="72" keyboardType="number-pad" maxLength={3} error={errors.pulse} /> : null}
        {kind === 'peso' ? <Field label="Peso em kg" value={weight} onChangeText={setWeight} placeholder="68,4" keyboardType="decimal-pad" maxLength={6} error={errors.weightKg} /> : null}

        {formError ? (
          <AppText variant="body" color={colors.danger} style={{ fontWeight: '600' }}>
            {formError}
          </AppText>
        ) : null}

        <Button label="Salvar" icon="check" onPress={submit} loading={busy} />
        <Button label="Cancelar" variant="secondary" onPress={close} disabled={busy} />
        <AppText variant="caption" align="center">
          Valor informado por você. O app não substitui orientação médica.
        </AppText>
      </View>
    </Screen>
  );
}
