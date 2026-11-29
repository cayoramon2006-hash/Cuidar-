export type Medicine = {
  id: string;
  name: string;
  dose: string;
  time: string; // "HH:MM"
  notes: string;
  lastTakenOn: string | null; // AAAA-MM-DD do último dia em que foi tomado
};

export type MedicineInput = Pick<Medicine, 'name' | 'dose' | 'time' | 'notes'>;

export const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

export function validateMedicine(input: MedicineInput): Partial<Record<keyof MedicineInput, string>> {
  const errors: Partial<Record<keyof MedicineInput, string>> = {};
  if (input.name.trim().length < 2) errors.name = 'Digite o nome do remédio.';
  if (input.dose.trim().length < 1) errors.dose = 'Digite a dose (ex.: 50 mg ou 1 comprimido).';
  if (!TIME_PATTERN.test(input.time)) errors.time = 'Use o formato HH:MM, por exemplo 08:30.';
  return errors;
}
