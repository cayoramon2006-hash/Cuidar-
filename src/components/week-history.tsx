import { View } from 'react-native';

import { AppText, Card } from '@/components/ui';
import { useHealth } from '@/features/health/health-context';
import { dayTone, LABELS, type DayTone } from '@/features/health/types';
import { todayKey, weekdayInitial, weekdayName } from '@/lib/dates';
import { useTheme } from '@/theme/theme-context';

const TONE_COLOR: Record<Exclude<DayTone, 'none'>, string> = {
  good: '#7FB5A6',
  mid: '#E3B466',
  alert: '#D98AA5',
};
const TONE_TEXT: Record<DayTone, string> = {
  good: 'bem',
  mid: 'mais ou menos',
  alert: 'dia ruim ou com alerta',
  none: 'sem check-up',
};

// Últimos 7 dias: uma bolinha por dia, colorida pelo humor do check-up.
export function WeekHistory() {
  const { colors } = useTheme();
  const { recent } = useHealth();
  const today = todayKey();

  return (
    <Card>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <AppText variant="label" style={{ flex: 1 }}>
          Últimos 7 dias
        </AppText>
        <AppText variant="caption">humor do dia</AppText>
      </View>

      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        {recent(7).map(({ date, day }) => {
          const tone = dayTone(day);
          const feeling = day?.feeling ? ` (${LABELS.feeling[day.feeling]})` : '';
          return (
            <View
              key={date}
              accessible
              accessibilityLabel={`${weekdayName(date)}: ${TONE_TEXT[tone]}${tone !== 'none' ? feeling : ''}`}
              style={{ alignItems: 'center', gap: 6 }}
            >
              <View
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 16,
                  backgroundColor: tone === 'none' ? colors.line : TONE_COLOR[tone],
                  borderWidth: date === today ? 2 : 0,
                  borderColor: colors.ink,
                }}
              />
              <AppText variant="caption" style={{ fontWeight: date === today ? '800' : '600' }}>
                {weekdayInitial(date)}
              </AppText>
            </View>
          );
        })}
      </View>

      <AppText variant="caption">Verde: bem · Amarelo: mais ou menos · Rosa: dia ruim ou com alerta · Cinza: sem check-up</AppText>
    </Card>
  );
}
