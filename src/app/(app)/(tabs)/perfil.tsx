import { useState } from 'react';
import { View } from 'react-native';

import { AppText, Badge, Button, Card, Field, Screen, ScreenHeader, Segmented, Toggle } from '@/components/ui';
import { useAuth } from '@/features/auth/auth-context';
import { confirmAction } from '@/lib/confirm';
import type { ThemeMode } from '@/theme/palette';
import { useTheme } from '@/theme/theme-context';

const SOON = [
  { title: 'Contraste alto', text: 'Melhora a distinção visual dos elementos.' },
  { title: 'Linguagem simples', text: 'Simplifica instruções e avisos.' },
  { title: 'Áudio de apoio', text: 'Lê lembretes e dicas em voz alta.' },
];

export default function ProfileScreen() {
  const { colors, mode, setMode, largeText, setLargeText } = useTheme();
  const { user, updateName, logout, deleteServerAccount } = useAuth();
  const [name, setName] = useState(user?.name ?? '');
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const isServer = user?.source === 'server';

  const changed = name.trim() !== (user?.name ?? '');
  const initial = (user?.name ?? '?').trim().charAt(0).toUpperCase();

  async function saveName() {
    setBusy(true);
    const result = await updateName(name);
    setBusy(false);
    setFeedback(result.ok ? { ok: true, text: 'Nome atualizado.' } : { ok: false, text: result.error });
  }

  async function signOut() {
    const ok = await confirmAction(
      'Sair da conta?',
      isServer ? 'Seus remédios continuam salvos no servidor.' : 'Seus remédios continuam salvos neste aparelho.',
      'Sair',
    );
    if (ok) await logout();
  }

  async function deleteAccount() {
    setDeleteError(null);
    const ok = await confirmAction(
      'Apagar a conta?',
      'Sua conta, seus remédios e o histórico de doses serão apagados do servidor. Não dá para desfazer.',
      'Apagar tudo',
    );
    if (!ok) return;

    setBusy(true);
    const result = await deleteServerAccount(deletePassword);
    setBusy(false);
    if (!result.ok) setDeleteError(result.error);
  }

  return (
    <Screen keyboard>
      <ScreenHeader title="Perfil" />

      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: colors.blueTint, alignItems: 'center', justifyContent: 'center' }}>
            <AppText variant="heading" color={colors.blue}>
              {initial}
            </AppText>
          </View>
          <View style={{ flex: 1 }}>
            <AppText variant="label">{user?.name}</AppText>
            <AppText variant="muted">{user?.email}</AppText>
          </View>
        </View>
        <View style={{ flexDirection: 'row' }}>
          <Badge label={isServer ? 'Conta no servidor' : 'Conta neste aparelho'} tone={isServer ? 'blue' : 'teal'} icon={isServer ? 'cloud' : 'smartphone'} />
        </View>

        <Field label="Seu nome" icon="user" value={name} onChangeText={(t) => { setName(t); setFeedback(null); }} autoCapitalize="words" returnKeyType="done" onSubmitEditing={() => changed && saveName()} />
        <Button label="Salvar nome" onPress={saveName} loading={busy} disabled={!changed} />
        {feedback ? (
          <AppText variant="muted" color={feedback.ok ? colors.teal : colors.danger} style={{ fontWeight: '600' }}>
            {feedback.text}
          </AppText>
        ) : null}
      </Card>

      <AppText variant="section" style={{ marginTop: 6 }}>
        Aparência
      </AppText>
      <Card>
        <Segmented<ThemeMode>
          value={mode}
          onChange={setMode}
          options={[
            { value: 'auto', label: 'Automático' },
            { value: 'light', label: 'Claro' },
            { value: 'dark', label: 'Escuro' },
          ]}
        />
        <AppText variant="caption">Automático segue o tema do aparelho.</AppText>
      </Card>

      <AppText variant="section" style={{ marginTop: 6 }}>
        Acessibilidade
      </AppText>
      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ flex: 1 }}>
            <AppText variant="label">Texto maior</AppText>
            <AppText variant="muted">Aumenta a legibilidade dos textos.</AppText>
          </View>
          <Toggle label="Texto maior" value={largeText} onValueChange={setLargeText} />
        </View>
        {SOON.map((item) => (
          <View key={item.title} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, opacity: 0.85 }}>
            <View style={{ flex: 1 }}>
              <AppText variant="label">{item.title}</AppText>
              <AppText variant="muted">{item.text}</AppText>
            </View>
            <Badge label="Em breve" tone="blue" />
          </View>
        ))}
      </Card>

      {isServer ? (
        <>
          <AppText variant="section" style={{ marginTop: 6 }}>
            Privacidade
          </AppText>
          <Card>
            <AppText variant="muted">
              Seus dados ficam no servidor. Você pode apagar a conta e tudo o que está ligado a ela.
            </AppText>
            <Field
              label="Senha para confirmar"
              icon="lock"
              value={deletePassword}
              onChangeText={(t) => {
                setDeletePassword(t);
                setDeleteError(null);
              }}
              secure
              error={deleteError}
            />
            <Button label="Apagar minha conta" icon="trash-2" variant="danger" onPress={deleteAccount} loading={busy} />
          </Card>
        </>
      ) : null}

      <Button label="Sair da conta" icon="log-out" variant="danger" onPress={signOut} style={{ marginTop: 6 }} />
      <AppText variant="caption" align="center">
        Cuidar+ · versão 1.0.0 · {isServer ? 'Dados salvos no servidor.' : 'Dados salvos apenas neste aparelho.'}
      </AppText>
    </Screen>
  );
}
