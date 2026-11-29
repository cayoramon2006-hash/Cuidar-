import { useRouter } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { View } from 'react-native';

import { CheckupCard } from '@/components/checkup-card';
import { OfflineNotice } from '@/components/offline-notice';
import { WeekHistory } from '@/components/week-history';
import { AppText, Button, Card, Icon, IconBox, Screen, ScreenHeader, type IconName } from '@/components/ui';
import { dailyTip } from '@/data/static-data';
import { useHealth } from '@/features/health/health-context';
import { WATER_GOAL } from '@/features/health/types';
import { relativeDay } from '@/lib/dates';
import { useTheme } from '@/theme/theme-context';

function Metric({
  icon,
  label,
  value,
  unit,
  sub,
  children,
}: {
  icon: IconName;
  label: string;
  value: string;
  unit?: string;
  sub: string;
  children: ReactNode;
}) {
  const { colors } = useTheme();
  return (
    <Card style={{ flexGrow: 1, flexBasis: '45%', gap: 4 }}>
      <Icon name={icon} color={colors.blue} />
      <AppText variant="muted">{label}</AppText>
      <AppText variant="heading">
        {value}
        {unit ? <AppText variant="caption"> {unit}</AppText> : null}
      </AppText>
      <AppText variant="caption">{sub}</AppText>
      <View style={{ marginTop: 6, gap: 8 }}>{children}</View>
    </Card>
  );
}

export default function HealthScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { today, latest, addCup } = useHealth();

  const pressure = latest('systolic');
  const pulse = latest('pulse');
  const weight = latest('weightKg');
  const [cupError, setCupError] = useState<string | null>(null);
  const cups = today.waterCups ?? 0;

  async function changeCups(delta: 1 | -1) {
    const result = await addCup(delta);
    setCupError(result.ok ? null : result.error);
  }

  const informed = (date?: string) => (date ? `Informado ${relativeDay(date) === 'hoje' ? 'hoje' : relativeDay(date) === 'ontem' ? 'ontem' : `em ${relativeDay(date)}`}` : 'Sem registro ainda');

  return (
    <Screen>
      <ScreenHeader title="Saúde" subtitle="Seus registros e o check-up diário." />
      <OfflineNotice />
      <CheckupCard />

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14 }}>
        <Metric
          icon="activity"
          label="Pressão"
          value={pressure?.day.diastolic != null ? `${pressure.value}/${pressure.day.diastolic}` : '—'}
          sub={informed(pressure?.date)}
        >
          <Button label="Registrar" variant="secondary" onPress={() => router.push({ pathname: '/registro', params: { type: 'pressao' } })} />
        </Metric>

        <Metric icon="heart" label="Pulso" value={pulse ? String(pulse.value) : '—'} unit={pulse ? 'bpm' : undefined} sub={informed(pulse?.date)}>
          <Button label="Registrar" variant="secondary" onPress={() => router.push({ pathname: '/registro', params: { type: 'pulso' } })} />
        </Metric>

        <Metric icon="droplet" label="Hidratação" value={String(cups)} unit={`de ${WATER_GOAL} copos`} sub={cups > 0 ? 'Informado hoje' : 'Nenhum copo hoje'}>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Button label="−" accessibilityLabel="Tirar um copo" variant="secondary" disabled={cups === 0} onPress={() => changeCups(-1)} style={{ minWidth: 52, paddingHorizontal: 0 }} />
            <Button label="+ 1 copo" accessibilityLabel="Adicionar um copo de água" onPress={() => changeCups(1)} style={{ flex: 1 }} />
          </View>
        </Metric>

        <Metric icon="trending-up" label="Peso" value={weight ? String(weight.value).replace('.', ',') : '—'} unit={weight ? 'kg' : undefined} sub={informed(weight?.date)}>
          <Button label="Registrar" variant="secondary" onPress={() => router.push({ pathname: '/registro', params: { type: 'peso' } })} />
        </Metric>
      </View>

      {cupError ? (
        <AppText variant="body" color={colors.danger} style={{ fontWeight: '600' }}>
          {cupError}
        </AppText>
      ) : null}

      <WeekHistory />

      <Card style={{ backgroundColor: colors.amberTint, borderColor: colors.amberTint }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <IconBox name="sun" tone="amber" />
          <View style={{ flex: 1 }}>
            <AppText variant="label" color={colors.amberInk}>
              Dica de hoje
            </AppText>
            <AppText variant="body" color={colors.amberInk}>
              {dailyTip}
            </AppText>
          </View>
        </View>
      </Card>

      <AppText variant="caption" align="center">
        Valores informados por você. O app não mede nem faz diagnóstico.
      </AppText>
    </Screen>
  );
}
