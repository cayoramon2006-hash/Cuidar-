import { useState } from 'react';
import { View } from 'react-native';

import { ConnectionPicker } from '@/components/connection-picker';
import { AppText, Button, Field, Screen, ScreenHeader } from '@/components/ui';
import { EMAIL_PATTERN, useAuth } from '@/features/auth/auth-context';
import { useConnection } from '@/features/server/connection-context';
import { useTheme } from '@/theme/theme-context';

type Errors = { name?: string; email?: string; password?: string; confirm?: string; form?: string };

export default function SignUpScreen() {
  const { register } = useAuth();
  const { mode, url } = useConnection();
  const { colors } = useTheme();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);

  async function submit() {
    const next: Errors = {};
    if (name.trim().length < 2) next.name = 'Digite seu nome.';
    if (!EMAIL_PATTERN.test(email.trim())) next.email = 'Digite um e-mail válido.';
    if (password.length < 6) next.password = 'A senha precisa ter pelo menos 6 caracteres.';
    if (confirm !== password) next.confirm = 'As senhas não são iguais.';
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setBusy(true);
    const result = await register({ name, email, password }, mode === 'server' ? { source: 'server', url } : { source: 'local' });
    setBusy(false);
    if (!result.ok) setErrors({ form: result.error });
  }

  return (
    <Screen keyboard bottomInset>
      <ScreenHeader back title="Criar conta" subtitle="Seu nome aparece na tela inicial e pode ser trocado depois." />

      <View style={{ gap: 16 }}>
        <Field label="Seu nome" icon="user" value={name} onChangeText={setName} placeholder="Como quer ser chamado" autoCapitalize="words" autoComplete="name" error={errors.name} returnKeyType="next" />
        <Field label="E-mail" icon="mail" value={email} onChangeText={setEmail} placeholder="nome@email.com" keyboardType="email-address" autoComplete="email" error={errors.email} returnKeyType="next" />
        <Field label="Senha" icon="lock" value={password} onChangeText={setPassword} placeholder="Mínimo de 6 caracteres" secure error={errors.password} returnKeyType="next" />
        <Field label="Repita a senha" icon="lock" value={confirm} onChangeText={setConfirm} placeholder="Digite a senha de novo" secure error={errors.confirm} returnKeyType="go" onSubmitEditing={submit} />

        {errors.form ? (
          <AppText variant="body" color={colors.danger} style={{ fontWeight: '600' }}>
            {errors.form}
          </AppText>
        ) : null}

        <ConnectionPicker />

        <Button label="Criar conta" onPress={submit} loading={busy} />
        <AppText variant="caption" align="center">
          {mode === 'server'
            ? 'A conta será criada no servidor informado.'
            : 'A conta fica salva apenas neste aparelho.'}
        </AppText>
      </View>
    </Screen>
  );
}
