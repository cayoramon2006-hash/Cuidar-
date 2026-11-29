import { useRouter } from 'expo-router';
import { Pressable, View } from 'react-native';

import { OfflineNotice } from '@/components/offline-notice';
import { AppText, Badge, Button, Card, EmptyState, Icon, IconBox, Screen } from '@/components/ui';
import { CheckupCard } from '@/components/checkup-card';
import { useHealth } from '@/features/health/health-context';
import { WATER_GOAL } from '@/features/health/types';
import { useAuth } from '@/features/auth/auth-context';
import { useMedicines } from '@/features/medicines/medicines-context';
import { useClock } from '@/hooks/use-clock';
import { greeting, longDate, minutesNow, minutesOf } from '@/lib/dates';
import { useTheme } from '@/theme/theme-context';

function relativeLabel(time: string, now: Date): { text: string; late: boolean } {
  const diff = minutesOf(time) - minutesNow(now);
  if (diff < 0) return { text: 'Atrasado', late: true };
  if (diff < 60) return { text: diff <= 1 ? 'agora' : `em ${diff} min`, late: false };
  return { text: `às ${time}`, late: false };
}

export default function HomeScreen() {
  const router = useRouter();
  const now = useClock();
  const { colors } = useTheme();
  const { user } = useAuth();
  const { medicines, isTakenToday, nextPending, toggleTaken } = useMedicines();

  const firstName = (user?.name ?? '').trim().split(/\s+/)[0];
  const total = medicines.length;
  const done = medicines.filter(isTakenToday).length;
  const next = nextPending();
  const rel = next ? relativeLabel(next.time, now) : null;
  const { today, latest } = useHealth();
  const pressure = latest('systolic');
  const quick = [
    { id: 'pressao', label: 'Pressão', icon: 'activity' as const, text: pressure?.day.diastolic != null ? `${pressure.value}/${pressure.day.diastolic}` : 'Sem registro', color: colors.rose },
    { id: 'hidratacao', label: 'Hidratação', icon: 'droplet' as const, text: `${today.waterCups ?? 0} de ${WATER_GOAL} copos`, color: colors.blue },
  ];

  return (
    <Screen>
      <View>
        <AppText variant="muted">{longDate(now)}</AppText>
        <AppText variant="title">
          {greeting(now)}, {firstName}
        </AppText>
      </View>

      <OfflineNotice />

      <CheckupCard />

      {total === 0 ? (
        <EmptyState
          icon="plus-circle"
          title="Nenhum remédio cadastrado"
          text="Cadastre seus remédios e horários para acompanhar o dia e receber lembretes."
          actionLabel="Adicionar remédio"
          onAction={() => router.push('/medicamento')}
        />
      ) : next && rel ? (
        <Card>
          <AppText variant="section">Próximo remédio</AppText>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <IconBox name="pill" />
            <View style={{ flex: 1 }}>
              <AppText variant="label">{next.name}</AppText>
              <AppText variant="muted">
                {next.dose} · {next.time}
              </AppText>
            </View>
            <Badge label={rel.text} tone={rel.late ? 'amber' : 'teal'} />
          </View>
          <Button label="Marcar como tomado" icon="check" onPress={() => toggleTaken(next.id)} accessibilityLabel={`Marcar ${next.name} como tomado`} />
        </Card>
      ) : (
        <Card>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <IconBox name="check-circle" />
            <View style={{ flex: 1 }}>
              <AppText variant="label">Tudo certo por hoje</AppText>
              <AppText variant="muted">Você tomou todos os remédios de hoje.</AppText>
            </View>
          </View>
        </Card>
      )}

      {total > 0 ? (
        <Card>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <AppText variant="label" style={{ flex: 1 }}>
              Hoje
            </AppText>
            <AppText variant="muted">
              {done} de {total} {total === 1 ? 'dose' : 'doses'}
            </AppText>
          </View>
          <View
            accessible
            accessibilityRole="progressbar"
            accessibilityValue={{ min: 0, max: total, now: done }}
            style={{ height: 10, borderRadius: 6, backgroundColor: colors.line, overflow: 'hidden' }}
          >
            <View style={{ width: `${(done / total) * 100}%`, height: 10, borderRadius: 6, backgroundColor: colors.teal }} />
          </View>
        </Card>
      ) : null}

      <View style={{ flexDirection: 'row', gap: 14 }}>
        {quick.map((metric) => (
          <Pressable
            key={metric.id}
            accessibilityRole="button"
            accessibilityLabel={`${metric.label}: ${metric.text}. Abrir saúde`}
            onPress={() => router.navigate('/saude')}
            style={{ flex: 1 }}
          >
            <Card style={{ flex: 1 }}>
              <Icon name={metric.icon} color={metric.color} />
              <AppText variant="muted">{metric.label}</AppText>
              <AppText variant="label">{metric.text}</AppText>
            </Card>
          </Pressable>
        ))}
      </View>

      <Pressable accessibilityRole="button" accessibilityLabel="Hospitais perto de você" onPress={() => router.push('/hospitais')}>
        <Card>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <IconBox name="hospital" tone="rose" />
            <View style={{ flex: 1 }}>
              <AppText variant="label">Hospitais perto de você</AppText>
              <AppText variant="muted">Veja distância, ligue e trace a rota</AppText>
            </View>
            <Icon name="chevron-right" color={colors.mute} />
          </View>
        </Card>
      </Pressable>
    </Screen>
  );
}
