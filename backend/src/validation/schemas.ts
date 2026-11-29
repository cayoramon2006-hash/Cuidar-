import { z } from 'zod';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

const required = (label: string) => ({ error: `Informe ${label}.` });

export const emailField = z.string(required('o e-mail')).trim().toLowerCase().regex(EMAIL, 'E-mail inválido.');
export const nameField = z.string(required('o nome')).trim().min(2, 'O nome precisa ter pelo menos 2 letras.').max(80, 'Nome muito longo.');
const passwordField = z
  .string(required('a senha'))
  .min(6, 'A senha precisa ter pelo menos 6 caracteres.')
  .max(128, 'Senha muito longa.');

export const dateField = z
  .string(required('a data'))
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use a data no formato AAAA-MM-DD.')
  .refine((value) => !Number.isNaN(Date.parse(`${value}T00:00:00Z`)), 'Data inválida.');

export const registerSchema = z.object({ name: nameField, email: emailField, password: passwordField });
export const loginSchema = z.object({ email: emailField, password: z.string(required('a senha')).min(1, 'Informe a senha.') });
export const refreshSchema = z.object({ refreshToken: z.string(required('o refreshToken')).min(10, 'refreshToken inválido.') });
export const updateMeSchema = z.object({ name: nameField });
export const deleteMeSchema = z.object({ password: z.string(required('a senha')).min(1, 'Informe a senha.') });

const medicineFields = {
  name: z.string(required('o nome do remédio')).trim().min(2, 'O nome do remédio precisa ter pelo menos 2 letras.').max(100),
  dose: z.string(required('a dose')).trim().min(1, 'Informe a dose.').max(100),
  time: z.string(required('o horário')).regex(TIME, 'Use o horário no formato HH:MM (ex.: 08:30).'),
  notes: z.string().trim().max(500, 'Observações muito longas (máximo de 500 caracteres).'),
};

export const createMedicineSchema = z.object({ ...medicineFields, notes: medicineFields.notes.optional() });
export const updateMedicineSchema = z
  .object(medicineFields)
  .partial()
  .refine((value) => Object.keys(value).length > 0, 'Envie ao menos um campo para alterar.');

export const markDoseSchema = z.object({ date: dateField.optional() });
export const doseRangeSchema = z.object({ from: dateField.optional(), to: dateField.optional() });

// ── Saúde: check-up diário e medidas manuais ────────────────────────────────
const choice = <T extends [string, ...string[]]>(values: T, label: string) =>
  z.enum(values, { error: `Valor inválido para ${label}.` }).nullable().optional();
const intIn = (min: number, max: number, label: string) =>
  z
    .number({ error: `${label} deve ser um número.` })
    .int(`${label} deve ser um número inteiro.`)
    .min(min, `${label} fora do intervalo esperado (${min} a ${max}).`)
    .max(max, `${label} fora do intervalo esperado (${min} a ${max}).`)
    .nullable()
    .optional();

export const SYMPTOMS = ['tontura', 'falta_de_ar', 'dor_no_peito', 'febre', 'tosse'] as const;

export const healthDaySchema = z.object({
  feeling: choice(['muito_bem', 'bem', 'mais_ou_menos', 'mal', 'muito_mal'], 'sentimento'),
  sleep: choice(['bem', 'mais_ou_menos', 'mal'], 'sono'),
  pain: choice(['nenhuma', 'leve', 'moderada', 'forte'], 'dor'),
  painWhere: z.string().trim().max(100, 'Local da dor muito longo.').nullable().optional(),
  appetite: choice(['normal', 'pouco', 'quase_nada'], 'apetite'),
  energy: choice(['animado', 'normal', 'desanimado'], 'disposição'),
  symptoms: z
    .array(z.enum(SYMPTOMS, { error: 'Sintoma inválido.' }))
    .max(SYMPTOMS.length)
    .transform((list) => [...new Set(list)])
    .optional(),
  notes: z.string().trim().max(1000, 'O texto pode ter no máximo 1000 caracteres.').optional(),
  systolic: intIn(50, 260, 'A pressão máxima'),
  diastolic: intIn(30, 160, 'A pressão mínima'),
  pulse: intIn(30, 220, 'O pulso'),
  waterCups: intIn(0, 30, 'Os copos de água'),
  weightKg: z
    .number({ error: 'O peso deve ser um número.' })
    .min(20, 'Peso fora do intervalo esperado (20 a 300 kg).')
    .max(300, 'Peso fora do intervalo esperado (20 a 300 kg).')
    .nullable()
    .optional(),
  completeCheckup: z.boolean().optional(),
});

// ── Contatos ────────────────────────────────────────────────────────────────
export const MAX_CONTACTS = 20;

const contactFields = {
  name: z.string(required('o nome')).trim().min(2, 'O nome precisa ter pelo menos 2 letras.').max(80, 'Nome muito longo.'),
  // aceita "(11) 99999-1234" e guarda só os dígitos
  phone: z
    .string(required('o telefone'))
    .transform((value) => value.replace(/\D/g, ''))
    .pipe(z.string().regex(/^\d{10,11}$/, 'Digite o telefone com DDD, por exemplo (11) 99999-9999.')),
  kind: z.enum(['familia', 'medico', 'vizinho', 'outro'], { error: 'Tipo de contato inválido.' }),
  notes: z.string().trim().max(200, 'Observação muito longa (máximo de 200 caracteres).'),
};

export const createContactSchema = z.object({ ...contactFields, notes: contactFields.notes.optional() });
export const updateContactSchema = z
  .object(contactFields)
  .partial()
  .refine((value) => Object.keys(value).length > 0, 'Envie ao menos um campo para alterar.');
