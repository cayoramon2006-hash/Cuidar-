// Check-up diário de bem-estar + medidas informadas manualmente.
// Um registro por dia. O app NÃO mede nada: guarda o que a pessoa informa.
export type Feeling = 'muito_bem' | 'bem' | 'mais_ou_menos' | 'mal' | 'muito_mal';
export type Sleep = 'bem' | 'mais_ou_menos' | 'mal';
export type Pain = 'nenhuma' | 'leve' | 'moderada' | 'forte';
export type Appetite = 'normal' | 'pouco' | 'quase_nada';
export type Energy = 'animado' | 'normal' | 'desanimado';
export type Symptom = 'tontura' | 'falta_de_ar' | 'dor_no_peito' | 'febre' | 'tosse';

export type HealthDay = {
  date: string; // AAAA-MM-DD
  feeling: Feeling | null;
  sleep: Sleep | null;
  pain: Pain | null;
  painWhere: string | null;
  appetite: Appetite | null;
  energy: Energy | null;
  symptoms: Symptom[];
  notes: string; // texto livre (digitado ou ditado)
  systolic: number | null;
  diastolic: number | null;
  pulse: number | null;
  waterCups: number | null;
  weightKg: number | null;
  checkupAt: string | null; // quando o check-up foi concluído
};

// O que o app envia ao salvar: só os campos que mudaram.
export type HealthPatch = Partial<Omit<HealthDay, 'date' | 'checkupAt'>> & { completeCheckup?: boolean };

export const emptyDay = (date: string): HealthDay => ({
  date,
  feeling: null,
  sleep: null,
  pain: null,
  painWhere: null,
  appetite: null,
  energy: null,
  symptoms: [],
  notes: '',
  systolic: null,
  diastolic: null,
  pulse: null,
  waterCups: null,
  weightKg: null,
  checkupAt: null,
});

export const WATER_GOAL = 8;

export const LABELS = {
  feeling: { muito_bem: 'Muito bem', bem: 'Bem', mais_ou_menos: 'Mais ou menos', mal: 'Mal', muito_mal: 'Muito mal' },
  sleep: { bem: 'Bem', mais_ou_menos: 'Mais ou menos', mal: 'Mal' },
  pain: { nenhuma: 'Nenhuma', leve: 'Leve', moderada: 'Moderada', forte: 'Forte' },
  appetite: { normal: 'Normal', pouco: 'Comeu pouco', quase_nada: 'Quase não comeu' },
  energy: { animado: 'Animado', normal: 'Normal', desanimado: 'Desanimado' },
  symptom: {
    tontura: 'Tontura',
    falta_de_ar: 'Falta de ar',
    dor_no_peito: 'Dor no peito',
    febre: 'Febre',
    tosse: 'Tosse',
  },
} as const;

export const SYMPTOMS: Symptom[] = ['tontura', 'falta_de_ar', 'dor_no_peito', 'febre', 'tosse'];

// Sinais que merecem o aviso "procure atendimento / ligue 192".
// É só uma precaução: o app não faz diagnóstico.
export function hasAlert(day: Pick<HealthDay, 'symptoms' | 'pain'>): boolean {
  return day.symptoms.includes('falta_de_ar') || day.symptoms.includes('dor_no_peito') || day.pain === 'forte';
}

export type DayTone = 'good' | 'mid' | 'alert' | 'none';

export function dayTone(day: HealthDay | undefined): DayTone {
  if (!day || !day.checkupAt) return 'none';
  if (hasAlert(day) || day.feeling === 'mal' || day.feeling === 'muito_mal') return 'alert';
  if (day.feeling === 'mais_ou_menos') return 'mid';
  return 'good';
}

export function symptomsText(symptoms: Symptom[]): string {
  return symptoms.length === 0 ? 'Nenhum' : symptoms.map((s) => LABELS.symptom[s]).join(', ');
}

// Faixas aceitas nas medidas manuais (as mesmas do servidor).
export function validateMeasures(input: { systolic?: number | null; diastolic?: number | null; pulse?: number | null; weightKg?: number | null }) {
  const errors: Partial<Record<'systolic' | 'diastolic' | 'pulse' | 'weightKg', string>> = {};
  const { systolic, diastolic, pulse, weightKg } = input;
  if (systolic != null && (systolic < 50 || systolic > 260)) errors.systolic = 'Valor entre 50 e 260.';
  if (diastolic != null && (diastolic < 30 || diastolic > 160)) errors.diastolic = 'Valor entre 30 e 160.';
  if ((systolic == null) !== (diastolic == null)) errors.diastolic = 'Informe os dois valores da pressão.';
  else if (systolic != null && diastolic != null && !errors.systolic && !errors.diastolic && systolic <= diastolic) {
    errors.systolic = 'A máxima precisa ser maior que a mínima.';
  }
  if (pulse != null && (pulse < 30 || pulse > 220)) errors.pulse = 'Valor entre 30 e 220.';
  if (weightKg != null && (weightKg < 20 || weightKg > 300)) errors.weightKg = 'Valor entre 20 e 300 kg.';
  return errors;
}

// "12", "12,5" ou "12.5" -> número; vazio -> null; inválido -> NaN
export function parseNumber(text: string): number | null {
  const clean = text.trim().replace(',', '.');
  if (clean === '') return null;
  return /^\d+(\.\d+)?$/.test(clean) ? Number(clean) : Number.NaN;
}
