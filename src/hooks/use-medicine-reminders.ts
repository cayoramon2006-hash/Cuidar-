import { useCallback, useEffect, useMemo, useState } from 'react';

import {
  areRemindersScheduled,
  cancelMedicineReminders,
  ensureReminderPermission,
  remindersSupported,
  reminderUnavailableReason,
  scheduleMedicineReminders,
  sendTestReminder,
  type ReminderMedicine,
} from '@/services/reminders';

type Feedback = { kind: 'info' | 'error'; text: string } | null;

export function useMedicineReminders(medicines: ReminderMedicine[]) {
  const [enabled, setEnabled] = useState(false);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<Feedback>(null);

  // Só muda quando id, nome, dose ou horário mudam (marcar "tomado" não reagenda).
  const signature = useMemo(
    () => medicines.map((m) => `${m.id}|${m.name}|${m.dose}|${m.time}`).join(';'),
    [medicines],
  );

  // Ao abrir o app, descobre se já há lembretes agendados no aparelho.
  useEffect(() => {
    let active = true;

    areRemindersScheduled()
      .then((scheduled) => {
        if (active) setEnabled(scheduled);
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, []);

  // Se a lista de remédios mudar com os lembretes ligados, reagenda.
  useEffect(() => {
    if (!enabled) return;
    scheduleMedicineReminders(medicines).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature, enabled]);

  const enable = useCallback(async () => {
    setBusy(true);
    setFeedback(null);

    try {
      const granted = await ensureReminderPermission();

      if (!granted) {
        setFeedback({
          kind: 'error',
          text: 'Sem permissão para notificações. Ative as notificações do Cuidar+ nas configurações do aparelho e tente de novo.',
        });
        return;
      }

      const count = await scheduleMedicineReminders(medicines);
      setEnabled(true);
      setFeedback({
        kind: 'info',
        text:
          count === 1
            ? 'Pronto! 1 lembrete será enviado todos os dias.'
            : `Pronto! ${count} lembretes serão enviados todos os dias.`,
      });
    } catch {
      setFeedback({
        kind: 'error',
        text: 'Não foi possível ativar os lembretes agora. Tente novamente.',
      });
    } finally {
      setBusy(false);
    }
  }, [medicines]);

  const disable = useCallback(async () => {
    setBusy(true);
    setFeedback(null);

    try {
      await cancelMedicineReminders();
      setEnabled(false);
      setFeedback({ kind: 'info', text: 'Lembretes desativados.' });
    } catch {
      setFeedback({ kind: 'error', text: 'Não foi possível desativar agora. Tente novamente.' });
    } finally {
      setBusy(false);
    }
  }, []);

  const sendTest = useCallback(async () => {
    setBusy(true);
    setFeedback(null);

    try {
      const granted = await ensureReminderPermission();

      if (!granted) {
        setFeedback({
          kind: 'error',
          text: 'Sem permissão para notificações. Ative nas configurações do aparelho.',
        });
        return;
      }

      await sendTestReminder();
      setFeedback({ kind: 'info', text: 'Aviso de teste enviado. Ele chega em alguns segundos.' });
    } catch {
      setFeedback({ kind: 'error', text: 'Não foi possível enviar o teste agora.' });
    } finally {
      setBusy(false);
    }
  }, []);

  return { supported: remindersSupported, unavailableReason: reminderUnavailableReason, enabled, busy, feedback, enable, disable, sendTest };
}
