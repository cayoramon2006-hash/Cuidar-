// Contato cadastrado pelo próprio usuário. O telefone é guardado só com os dígitos (DDD + número).
export type ContactKind = 'familia' | 'medico' | 'vizinho' | 'outro';

export type Contact = {
  id: string;
  name: string;
  phone: string; // só dígitos, ex.: 11999991234
  kind: ContactKind;
  notes: string;
};

export type ContactInput = Pick<Contact, 'name' | 'phone' | 'kind' | 'notes'>;

export const MAX_CONTACTS = 20;

export const KIND_LABEL: Record<ContactKind, string> = {
  familia: 'Família',
  medico: 'Médico',
  vizinho: 'Vizinho',
  outro: 'Outro',
};

export const KIND_ICON = { familia: 'users', medico: 'user-plus', vizinho: 'home', outro: 'user' } as const;

export const KINDS = Object.keys(KIND_LABEL) as ContactKind[];

export const onlyDigits = (text: string) => text.replace(/\D/g, '');

// "11999991234" -> "(11) 99999-1234" (aceita digitar aos poucos)
export function formatPhone(text: string): string {
  const d = onlyDigits(text).slice(0, 11);
  if (d.length === 0) return '';
  if (d.length <= 2) return `(${d}`;
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

export function validateContact(input: ContactInput): Partial<Record<'name' | 'phone', string>> {
  const errors: Partial<Record<'name' | 'phone', string>> = {};
  if (input.name.trim().length < 2) errors.name = 'Digite o nome do contato.';
  if (!/^\d{10,11}$/.test(onlyDigits(input.phone))) errors.phone = 'Digite o telefone com DDD, por exemplo (11) 99999-9999.';
  return errors;
}
