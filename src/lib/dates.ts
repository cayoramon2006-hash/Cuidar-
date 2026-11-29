const WEEKDAYS = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
const MONTHS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

// Data local no formato AAAA-MM-DD (usada para saber se o remédio foi tomado hoje).
export function todayKey(date = new Date()): string {
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${m}-${d}`;
}

export function longDate(date = new Date()): string {
  const text = `${WEEKDAYS[date.getDay()]}, ${date.getDate()} de ${MONTHS[date.getMonth()]}`;
  return text.charAt(0).toUpperCase() + text.slice(1);
}

// Madrugada conta como "Boa noite": 5h–11h59 bom dia, 12h–17h59 boa tarde, 18h–4h59 boa noite.
export function greeting(date = new Date()): string {
  const h = date.getHours();
  if (h >= 5 && h < 12) return 'Bom dia';
  if (h >= 12 && h < 18) return 'Boa tarde';
  return 'Boa noite';
}

export function minutesOf(time: string): number {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
}

export function minutesNow(date = new Date()): number {
  return date.getHours() * 60 + date.getMinutes();
}

function fromKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function weekdayInitial(key: string): string {
  return ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'][fromKey(key).getDay()];
}

export function weekdayName(key: string): string {
  return WEEKDAYS[fromKey(key).getDay()];
}

// "hoje", "ontem" ou "12/11"
export function relativeDay(key: string): string {
  const today = todayKey();
  if (key === today) return 'hoje';
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  if (key === todayKey(yesterday)) return 'ontem';
  const [, m, d] = key.split('-');
  return `${d}/${m}`;
}

// Hora local (HH:MM) de um instante ISO
export function clockOf(iso: string): string {
  const date = new Date(iso);
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}
