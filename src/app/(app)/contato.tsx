import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { AppText, Button, EmptyState, Field, Screen, ScreenHeader, Segmented } from '@/components/ui';
import { useContacts } from '@/features/contacts/contacts-context';
import {
  formatPhone,
  KIND_LABEL,
  KINDS,
  validateContact,
  type ContactInput,
  type ContactKind,
} from '@/features/contacts/types';
import { confirmAction } from '@/lib/confirm';
import { useTheme } from '@/theme/theme-context';

export default function ContactFormScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { contacts, add, edit, remove } = useContacts();

  const existing = id ? contacts.find((c) => c.id === id) : undefined;
  const [name, setName] = useState(existing?.name ?? '');
  const [phone, setPhone] = useState(existing ? formatPhone(existing.phone) : '');
  const [kind, setKind] = useState<ContactKind>(existing?.kind ?? 'familia');
  const [notes, setNotes] = useState(existing?.notes ?? '');
  const [errors, setErrors] = useState<Partial<Record<'name' | 'phone', string>>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

  if (id && !existing) {
    return (
      <Screen bottomInset>
        <ScreenHeader back title="Contato" />
        <EmptyState icon="alert-circle" title="Contato não encontrado" text="Ele pode ter sido excluído." />
        <Button label="Voltar" variant="secondary" onPress={close} />
      </Screen>
    );
  }

  async function save() {
    const input: ContactInput = { name, phone, kind, notes };
    const found = validateContact(input);
    setErrors(found);
    setFormError(null);
    if (Object.keys(found).length > 0) return;

    setBusy(true);
    const result = existing ? await edit(existing.id, input) : await add(input);
    setBusy(false);

    if (result.ok) close();
    else setFormError(result.error);
  }

  async function destroy() {
    if (!existing) return;
    const ok = await confirmAction('Excluir contato?', `"${existing.name}" será removido da sua lista.`, 'Excluir');
    if (!ok) return;

    setBusy(true);
    const result = await remove(existing.id);
    setBusy(false);

    if (result.ok) close();
    else setFormError(result.error);
  }

  return (
    <Screen keyboard bottomInset>
      <ScreenHeader back title={existing ? 'Editar contato' : 'Novo contato'} subtitle="Preencha o nome e o telefone com DDD." />

      <View style={{ gap: 16 }}>
        <Field label="Nome" icon="user" value={name} onChangeText={(text) => { setName(text); setErrors((e) => ({ ...e, name: undefined })); }} placeholder="Ex.: Ana (filha)" autoCapitalize="words" maxLength={80} error={errors.name} returnKeyType="next" />
        <Field
          label="Telefone"
          icon="phone"
          value={phone}
          onChangeText={(text) => {
            setPhone(formatPhone(text));
            setErrors((e) => ({ ...e, phone: undefined }));
          }}
          placeholder="(11) 99999-9999"
          keyboardType="phone-pad"
          maxLength={15}
          error={errors.phone}
          hint="Digite só os números, com DDD."
        />

        <View style={{ gap: 6 }}>
          <AppText variant="label">Quem é?</AppText>
          <Segmented<ContactKind> wrap value={kind} onChange={setKind} options={KINDS.map((value) => ({ value, label: KIND_LABEL[value] }))} />
        </View>

        <Field label="Observação (opcional)" icon="file-text" value={notes} onChangeText={setNotes} placeholder="Ex.: cardiologista, liga depois das 8h" autoCapitalize="sentences" maxLength={200} multiline />

        {formError ? (
          <AppText variant="body" color={colors.danger} style={{ fontWeight: '600' }}>
            {formError}
          </AppText>
        ) : null}

        <Button label={existing ? 'Salvar alterações' : 'Salvar contato'} icon="check" onPress={save} loading={busy} />
        <Button label="Cancelar" variant="secondary" onPress={close} disabled={busy} />
        {existing ? <Button label="Excluir contato" icon="trash-2" variant="danger" onPress={destroy} disabled={busy} /> : null}

        <AppText variant="caption" align="center">
          Você está guardando o telefone de outra pessoa. Use apenas para ligar quando precisar.
        </AppText>
      </View>
    </Screen>
  );
}
