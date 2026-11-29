import { useRouter } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import { Animated, KeyboardAvoidingView, Platform, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText, Button, Card, Field, Icon, IconBox, OptionButton, Screen } from '@/components/ui';
import { useHealth } from '@/features/health/health-context';
import {
  hasAlert,
  LABELS,
  parseNumber,
  SYMPTOMS,
  symptomsText,
  validateMeasures,
  type Appetite,
  type Energy,
  type Feeling,
  type Pain,
  type Sleep,
  type Symptom,
} from '@/features/health/types';
import { useSpeechToText } from '@/features/health/use-speech-to-text';
import { callSamu } from '@/lib/call';
import { useTheme } from '@/theme/theme-context';

const TOTAL = 8; // 7 perguntas + passo 8 (texto/voz). Depois vem o resumo.

type Draft = {
  feeling: Feeling | null;
  sleep: Sleep | null;
  pain: Pain | null;
  painWhere: string;
  appetite: Appetite | null;
  energy: Energy | null;
  symptoms: Symptom[];
  symptomsAnswered: boolean; // "Nenhum" também é uma resposta
  systolic: string;
  diastolic: string;
  pulse: string;
  weightKg: string;
  notes: string;
};

const asText = (n: number | null) => (n == null ? '' : String(n).replace('.', ','));

function options<T extends string>(map: Record<T, string>): { value: T; label: string }[] {
  return (Object.keys(map) as T[]).map((value) => ({ value, label: map[value] }));
}

// ── mic animado enquanto ouve ────────────────────────────────────────────
function ListeningMic() {
  const { colors } = useTheme();
  const [pulse] = useState(() => new Animated.Value(0));

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 700, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0, duration: 700, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  return (
    <View style={{ alignItems: 'center', paddingVertical: 20 }} accessibilityLiveRegion="polite" accessible accessibilityLabel="Ouvindo. Fale com calma.">
      <Animated.View
        style={{
          position: 'absolute',
          top: 20,
          width: 88,
          height: 88,
          borderRadius: 44,
          backgroundColor: colors.sos,
          opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.12, 0.28] }),
          transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.45] }) }],
        }}
      />
      <View style={{ width: 88, height: 88, borderRadius: 44, backgroundColor: colors.sos, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name="mic" size={36} color={colors.onSos} />
      </View>
    </View>
  );
}

export default function CheckupScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { today, save } = useHealth();

  const [step, setStep] = useState(0); // 0..7 = perguntas, 8 = resumo
  const [done, setDone] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [measureErrors, setMeasureErrors] = useState<ReturnType<typeof validateMeasures>>({});
  const [draft, setDraft] = useState<Draft>(() => ({
    feeling: today.feeling,
    sleep: today.sleep,
    pain: today.pain,
    painWhere: today.painWhere ?? '',
    appetite: today.appetite,
    energy: today.energy,
    symptoms: today.symptoms,
    symptomsAnswered: today.checkupAt != null,
    systolic: asText(today.systolic),
    diastolic: asText(today.diastolic),
    pulse: asText(today.pulse),
    weightKg: asText(today.weightKg),
    notes: today.notes,
  }));
  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((d) => ({ ...d, [key]: value }));

  const speech = useSpeechToText((text) => set('notes', text.slice(0, 1000)));

  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const alert = hasAlert({ symptoms: draft.symptoms, pain: draft.pain });

  const canNext = [
    draft.feeling != null,
    draft.sleep != null,
    draft.pain != null,
    draft.appetite != null,
    draft.energy != null,
    draft.symptomsAnswered,
    true,
    true,
  ][step];

  function toggleSymptom(symptom: Symptom) {
    setDraft((d) => {
      const has = d.symptoms.includes(symptom);
      const symptoms = has ? d.symptoms.filter((s) => s !== symptom) : [...d.symptoms, symptom];
      return { ...d, symptoms, symptomsAnswered: symptoms.length > 0 ? true : false };
    });
  }

  function next() {
    if (step === 6) {
      const values = {
        systolic: parseNumber(draft.systolic),
        diastolic: parseNumber(draft.diastolic),
        pulse: parseNumber(draft.pulse),
        weightKg: parseNumber(draft.weightKg),
      };
      const invalid = (Object.keys(values) as (keyof typeof values)[]).filter((k) => Number.isNaN(values[k]));
      const errors = validateMeasures(
        Object.fromEntries(Object.entries(values).map(([k, v]) => [k, Number.isNaN(v) ? null : v])),
      );
      for (const key of invalid) errors[key] = 'Digite apenas números.';
      setMeasureErrors(errors);
      if (Object.keys(errors).length > 0) return;
    }
    if (speech.listening) speech.stop();
    setStep((s) => Math.min(8, s + 1));
  }

  async function finish() {
    setSaving(true);
    setSaveError(null);
    const result = await save({
      feeling: draft.feeling,
      sleep: draft.sleep,
      pain: draft.pain,
      painWhere: draft.pain && draft.pain !== 'nenhuma' && draft.painWhere.trim() ? draft.painWhere.trim() : null,
      appetite: draft.appetite,
      energy: draft.energy,
      symptoms: draft.symptoms,
      notes: draft.notes.trim(),
      systolic: parseNumber(draft.systolic),
      diastolic: parseNumber(draft.diastolic),
      pulse: parseNumber(draft.pulse),
      weightKg: parseNumber(draft.weightKg),
      completeCheckup: true,
    });
    setSaving(false);
    if (result.ok) setDone(true);
    else setSaveError(result.error);
  }

  // ── conteúdo de cada passo ─────────────────────────────────────────────
  function renderQuestion() {
    switch (step) {
      case 0:
        return { title: 'Como você está se sentindo hoje?', body: options(LABELS.feeling).map((o) => <OptionButton key={o.value} label={o.label} selected={draft.feeling === o.value} onPress={() => set('feeling', o.value)} />) };
      case 1:
        return { title: 'Dormiu bem esta noite?', body: options(LABELS.sleep).map((o) => <OptionButton key={o.value} label={o.label} selected={draft.sleep === o.value} onPress={() => set('sleep', o.value)} />) };
      case 2:
        return {
          title: 'Sentiu dor hoje?',
          body: [
            ...options(LABELS.pain).map((o) => <OptionButton key={o.value} label={o.label} selected={draft.pain === o.value} onPress={() => set('pain', o.value)} />),
            draft.pain && draft.pain !== 'nenhuma' ? (
              <Field key="where" label="Onde? (opcional)" value={draft.painWhere} onChangeText={(t) => set('painWhere', t)} placeholder="Ex.: costas, joelho, cabeça" autoCapitalize="sentences" maxLength={100} />
            ) : null,
          ],
        };
      case 3:
        return { title: 'Como está o apetite?', body: options(LABELS.appetite).map((o) => <OptionButton key={o.value} label={o.label} selected={draft.appetite === o.value} onPress={() => set('appetite', o.value)} />) };
      case 4:
        return { title: 'Como está a disposição?', body: options(LABELS.energy).map((o) => <OptionButton key={o.value} label={o.label} selected={draft.energy === o.value} onPress={() => set('energy', o.value)} />) };
      case 5:
        return {
          title: 'Está com algum sintoma?',
          subtitle: 'Pode marcar mais de um.',
          body: [
            ...SYMPTOMS.map((s) => <OptionButton key={s} multi label={LABELS.symptom[s]} selected={draft.symptoms.includes(s)} onPress={() => toggleSymptom(s)} />),
            <OptionButton key="nenhum" multi label="Nenhum" selected={draft.symptomsAnswered && draft.symptoms.length === 0} onPress={() => setDraft((d) => ({ ...d, symptoms: [], symptomsAnswered: true }))} />,
          ],
        };
      case 6:
        return {
          title: 'Quer anotar alguma medida de hoje?',
          subtitle: 'Opcional. Digite o que o seu aparelho mostrou. O app não faz a medição.',
          body: [
            <View key="p" style={{ flexDirection: 'row', gap: 12 }}>
              <View style={{ flex: 1 }}>
                <Field label="Pressão máxima" value={draft.systolic} onChangeText={(t) => set('systolic', t)} placeholder="12 → 120" keyboardType="number-pad" maxLength={3} error={measureErrors.systolic} />
              </View>
              <View style={{ flex: 1 }}>
                <Field label="Pressão mínima" value={draft.diastolic} onChangeText={(t) => set('diastolic', t)} placeholder="80" keyboardType="number-pad" maxLength={3} error={measureErrors.diastolic} />
              </View>
            </View>,
            <Field key="pu" label="Pulso (batimentos por minuto)" value={draft.pulse} onChangeText={(t) => set('pulse', t)} placeholder="72" keyboardType="number-pad" maxLength={3} error={measureErrors.pulse} />,
            <Field key="w" label="Peso (kg)" value={draft.weightKg} onChangeText={(t) => set('weightKg', t)} placeholder="68,4" keyboardType="decimal-pad" maxLength={6} error={measureErrors.weightKg} />,
          ],
        };
      default:
        return {
          title: 'Quer contar mais alguma coisa?',
          subtitle: 'Fale ou escreva o que está sentindo. Se preferir, pule.',
          body: [
            <Field key="notes" label="O que você está sentindo?" value={draft.notes} onChangeText={(t) => set('notes', t)} placeholder="Ex.: acordei com dor nas costas e um pouco tonto…" autoCapitalize="sentences" multiline maxLength={1000} />,
            speech.listening ? (
              <View key="listening" style={{ gap: 6 }}>
                <ListeningMic />
                <AppText variant="label" color={colors.sos} align="center">
                  Ouvindo… fale com calma
                </AppText>
                <Button label="Parar" icon="square" variant="secondary" onPress={speech.stop} />
              </View>
            ) : speech.supported ? (
              <Button key="mic" label={draft.notes.trim() ? 'Falar de novo' : 'Tocar para falar'} icon="mic" onPress={() => speech.start(draft.notes)} style={{ minHeight: 64 }} />
            ) : null,
            speech.error ? (
              <AppText key="err" variant="body" color={colors.danger} style={{ fontWeight: '600' }}>
                {speech.error}
              </AppText>
            ) : null,
            <AppText key="hint" variant="caption" align="center">
              {speech.supported
                ? 'O app não guarda o áudio, só o texto. Em alguns aparelhos a voz é reconhecida pelo serviço do Google ou da Apple, pela internet. Você também pode tocar no campo e usar o microfone do teclado.'
                : 'Para ditar, toque no campo e use o microfone do teclado do celular.'}
            </AppText>,
          ],
        };
    }
  }

  // ── conclusão ──────────────────────────────────────────────────────────
  if (done) {
    return (
      <Footer>
        <Screen bottomInset>
          <View style={{ alignItems: 'center', gap: 12, paddingTop: 24 }}>
            <IconBox name="check-circle" />
            <AppText variant="title" align="center">
              Check-up concluído
            </AppText>
            <AppText variant="body" align="center">
              Obrigado por contar como você está hoje.
            </AppText>
          </View>
          {alert ? <AlertCard /> : null}
          <Button label="Voltar" onPress={close} />
        </Screen>
      </Footer>
    );
  }

  // ── resumo ─────────────────────────────────────────────────────────────
  if (step === TOTAL) {
    const rows: [string, string][] = [
      ['Sentimento', draft.feeling ? LABELS.feeling[draft.feeling] : '—'],
      ['Sono', draft.sleep ? LABELS.sleep[draft.sleep] : '—'],
      ['Dor', draft.pain ? `${LABELS.pain[draft.pain]}${draft.pain !== 'nenhuma' && draft.painWhere.trim() ? ` (${draft.painWhere.trim()})` : ''}` : '—'],
      ['Apetite', draft.appetite ? LABELS.appetite[draft.appetite] : '—'],
      ['Disposição', draft.energy ? LABELS.energy[draft.energy] : '—'],
      ['Sintomas', symptomsText(draft.symptoms)],
    ];
    if (draft.systolic && draft.diastolic) rows.push(['Pressão', `${draft.systolic} por ${draft.diastolic}`]);
    if (draft.pulse) rows.push(['Pulso', `${draft.pulse} bpm`]);
    if (draft.weightKg) rows.push(['Peso', `${draft.weightKg} kg`]);

    return (
      <Footer>
        <Screen keyboard bottomInset>
          <TopBar label="Voltar" onPress={() => setStep(7)} right="Quase pronto" />
          <AppText variant="title">Resumo do dia</AppText>

          {alert ? <AlertCard /> : null}

          <Card style={{ paddingVertical: 6, gap: 0 }}>
            {rows.map(([label, value], index) => (
              <View key={label} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingVertical: 10, borderTopWidth: index === 0 ? 0 : 1, borderTopColor: colors.line }}>
                <AppText variant="muted">{label}</AppText>
                <AppText variant="label" style={{ flexShrink: 1, textAlign: 'right' }}>
                  {value}
                </AppText>
              </View>
            ))}
          </Card>

          {draft.notes.trim() ? (
            <Card>
              <AppText variant="section">Você contou</AppText>
              <View style={{ backgroundColor: colors.tealTint, borderRadius: 16, padding: 14 }}>
                <AppText variant="body">“{draft.notes.trim()}”</AppText>
              </View>
              <AppText variant="caption">Escrito por você · pode editar voltando um passo</AppText>
            </Card>
          ) : null}

          {saveError ? (
            <AppText variant="body" color={colors.danger} style={{ fontWeight: '600' }}>
              {saveError}
            </AppText>
          ) : null}
          <Button label="Salvar check-up" icon="check" onPress={finish} loading={saving} />
        </Screen>
      </Footer>
    );
  }

  const question = renderQuestion();

  return (
    <Footer>
      <Screen keyboard bottomInset>
        <TopBar label="Sair" onPress={close} right={`Passo ${step + 1} de ${TOTAL}${step === 6 || step === 7 ? ' · opcional' : ''}`} />
        <View style={{ height: 8, borderRadius: 6, backgroundColor: colors.line, overflow: 'hidden' }}>
          <View style={{ width: `${((step + 1) / TOTAL) * 100}%`, height: 8, borderRadius: 6, backgroundColor: colors.teal }} />
        </View>

        <View style={{ marginTop: 8 }}>
          <AppText variant="muted">Check-up de bem-estar</AppText>
          <AppText variant="title">{question.title}</AppText>
          {question.subtitle ? <AppText variant="muted">{question.subtitle}</AppText> : null}
        </View>

        <View style={{ gap: 12 }}>{question.body}</View>

        <View style={{ flexDirection: 'row', gap: 12, marginTop: 8 }}>
          {step > 0 && step < 7 ? <Button label="Voltar" variant="secondary" onPress={() => setStep((s) => s - 1)} style={{ flex: 1 }} /> : null}
          {step === 7 ? <Button label="Pular" variant="secondary" onPress={() => { if (speech.listening) speech.stop(); setStep(8); }} style={{ flex: 1 }} /> : null}
          <Button label={step === 7 ? 'Ver resumo' : 'Próxima'} onPress={next} disabled={!canNext} style={{ flex: 1.4 }} />
        </View>
      </Screen>
    </Footer>
  );
}

// Rodapé fixo com o botão de emergência (como nas abas do app).
function Footer({ children }: { children: ReactNode }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={{ flex: 1 }}>{children}</View>
      <View style={{ backgroundColor: colors.card, borderTopWidth: 1, borderTopColor: colors.line, paddingTop: 10, paddingBottom: Math.max(insets.bottom, 10), paddingHorizontal: 20 }}>
        <View style={{ width: '100%', maxWidth: 640, alignSelf: 'center' }}>
          <Button label="Emergência — ligar 192" icon="phone" variant="sos" onPress={callSamu} />
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

function TopBar({ label, onPress, right }: { label: string; onPress: () => void; right: string }) {
  const { colors } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
      <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} hitSlop={8} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 44 }}>
        <Icon name="chevron-left" size={24} color={colors.blue} />
        <AppText variant="label" color={colors.blue}>
          {label}
        </AppText>
      </Pressable>
      <AppText variant="muted">{right}</AppText>
    </View>
  );
}

function AlertCard() {
  const { colors } = useTheme();
  return (
    <Card style={{ borderColor: colors.sos, borderWidth: 1.5 }}>
      <View accessibilityLiveRegion="polite" style={{ gap: 10 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Icon name="alert-triangle" color={colors.rose} />
          <AppText variant="label">Atenção aos seus sinais</AppText>
        </View>
        <AppText variant="body">
          Se a dor ou a falta de ar forem fortes ou piorarem, procure atendimento agora. Este app registra seu bem-estar e não faz diagnóstico.
        </AppText>
        <Button label="Ligar 192" icon="phone" variant="sos" onPress={callSamu} />
      </View>
    </Card>
  );
}
