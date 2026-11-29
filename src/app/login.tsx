import { useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { ConnectionPicker } from '@/components/connection-picker';
import { AppText, Button, Field, Screen } from '@/components/ui';
import { EMAIL_PATTERN, useAuth } from '@/features/auth/auth-context';
import { useConnection } from '@/features/server/connection-context';
import { useTheme } from '@/theme/theme-context';

export function Wordmark() {
  const { colors } = useTheme();
  return (
    <AppText variant="title" color={colors.blue} style={{ fontSize: 34, lineHeight: 40 }}>
      cuidar<AppText variant="title" color={colors.amberInk} style={{ fontSize: 34, lineHeight: 40 }}>+</AppText>
    </AppText>
  );
}

export default function LoginScreen() {
  const router = useRouter();
  const { login } = useAuth();
  const { mode, url } = useConnection();
  const { colors } = useTheme();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ email?: string; password?: string; form?: string }>({});
  const [busy, setBusy] = useState(false);

  async function submit() {
    const next: typeof errors = {};
    if (!EMAIL_PATTERN.test(email.trim())) next.email = 'Digite um e-mail válido.';
    if (password.length === 0) next.password = 'Digite sua senha.';
    setErrors(next);
    if (next.email || next.password) return;

    setBusy(true);
    const result = await login(email, password, mode === 'server' ? { source: 'server', url } : { source: 'local' });
    setBusy(false);
    if (!result.ok) setErrors({ form: result.error });
  }

  return (
    <Screen keyboard bottomInset>
      <View style={{ gap: 18, paddingTop: 24 }}>
        <Wordmark />
        <View style={{ gap: 6 }}>
          <AppText variant="title">Entrar</AppText>
          <AppText variant="muted">Acompanhe remédios, saúde e contatos num só lugar.</AppText>
        </View>

        <Field
          label="E-mail"
          icon="mail"
          value={email}
          onChangeText={setEmail}
          placeholder="nome@email.com"
          keyboardType="email-address"
          autoComplete="email"
          error={errors.email}
          returnKeyType="next"
        />
        <Field
          label="Senha"
          icon="lock"
          value={password}
          onChangeText={setPassword}
          placeholder="Sua senha"
          secure
          autoComplete="password"
          error={errors.password}
          returnKeyType="go"
          onSubmitEditing={submit}
        />

        {errors.form ? (
          <AppText variant="body" color={colors.danger} style={{ fontWeight: '600' }}>
            {errors.form}
          </AppText>
        ) : null}

        <ConnectionPicker />

        <Button label="Entrar" onPress={submit} loading={busy} />
        <Button label="Criar conta" variant="secondary" onPress={() => router.push('/cadastro')} />

        <AppText variant="caption" align="center">
          {mode === 'server'
            ? 'Sua conta e seus dados ficam no servidor informado.'
            : 'Sua conta e seus dados ficam apenas neste aparelho.'}
        </AppText>
      </View>
    </Screen>
  );
}
