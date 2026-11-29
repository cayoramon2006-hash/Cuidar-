import { useState } from 'react';

import { AppText, Button, Card, Field, Segmented } from '@/components/ui';
import { useConnection, type Source } from '@/features/server/connection-context';
import { useTheme } from '@/theme/theme-context';

// Escolha de onde a conta fica: neste aparelho (offline) ou num servidor Cuidar+.
export function ConnectionPicker() {
  const { colors } = useTheme();
  const { mode, setMode, url, setUrl, test } = useConnection();
  const [testing, setTesting] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);

  async function runTest() {
    setTesting(true);
    setResult(null);
    setResult(await test());
    setTesting(false);
  }

  return (
    <Card>
      <AppText variant="label">Onde guardar sua conta</AppText>
      <Segmented<Source>
        value={mode}
        onChange={(value) => {
          setMode(value);
          setResult(null);
        }}
        options={[
          { value: 'local', label: 'Neste aparelho' },
          { value: 'server', label: 'Servidor' },
        ]}
      />

      {mode === 'local' ? (
        <AppText variant="caption">Funciona sem internet. Os dados ficam apenas neste aparelho.</AppText>
      ) : (
        <>
          <Field
            label="Endereço do servidor"
            icon="server"
            value={url}
            onChangeText={(text) => {
              setUrl(text);
              setResult(null);
            }}
            placeholder="http://192.168.0.10:3333"
            keyboardType="url"
            hint="No celular use o IP do computador na mesma rede Wi-Fi. No navegador, http://localhost:3333."
          />
          <Button label="Testar conexão" icon="wifi" variant="secondary" loading={testing} onPress={runTest} />
          {result ? (
            <AppText
              variant="muted"
              color={result.ok ? colors.teal : colors.danger}
              style={{ fontWeight: '600' }}
            >
              {result.message}
            </AppText>
          ) : null}
        </>
      )}
    </Card>
  );
}
