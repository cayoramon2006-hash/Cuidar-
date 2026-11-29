import { Linking } from 'react-native';

import { confirmAction, notify } from '@/lib/confirm';

export async function callNumber(phone: string) {
  try {
    await Linking.openURL(`tel:${phone.replace(/[^\d+]/g, '')}`);
  } catch {
    notify('Não foi possível ligar', 'Verifique se este aparelho pode fazer chamadas.');
  }
}

// Pede confirmação antes de ligar para a emergência, para evitar toques acidentais.
export async function callSamu() {
  const ok = await confirmAction('Ligar para o SAMU?', 'Vamos ligar para o 192 (ambulância).', 'Ligar agora');
  if (ok) await callNumber('192');
}
