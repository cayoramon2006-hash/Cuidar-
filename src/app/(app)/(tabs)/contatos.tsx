import { useRouter } from 'expo-router';
import { Pressable, View } from 'react-native';

import { OfflineNotice } from '@/components/offline-notice';
import { AppText, Button, Card, EmptyState, Icon, IconBox, Screen, ScreenHeader } from '@/components/ui';
import { SAMU } from '@/data/static-data';
import { useContacts } from '@/features/contacts/contacts-context';
import { formatPhone, KIND_ICON, KIND_LABEL } from '@/features/contacts/types';
import { callNumber, callSamu } from '@/lib/call';
import { useTheme } from '@/theme/theme-context';

export default function ContactsScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { contacts, loading } = useContacts();

  return (
    <Screen>
      <ScreenHeader
        title="Contatos"
        subtitle="Acesso rápido aos números importantes."
        right={
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Adicionar contato"
            onPress={() => router.push('/contato')}
            style={({ pressed }) => ({
              width: 52,
              height: 52,
              borderRadius: 16,
              backgroundColor: colors.btn,
              alignItems: 'center',
              justifyContent: 'center',
              opacity: pressed ? 0.8 : 1,
            })}
          >
            <Icon name="plus" size={26} color={colors.onBtn} />
          </Pressable>
        }
      />
      <OfflineNotice />

      <Card style={{ borderColor: colors.sos, borderWidth: 1.5 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <IconBox name="alert-circle" tone="rose" />
          <View style={{ flex: 1 }}>
            <AppText variant="label">{SAMU.name}</AppText>
            <AppText variant="muted">Ligue {SAMU.phone} em caso de emergência</AppText>
          </View>
        </View>
        <Button label="Ligar 192" icon="phone" variant="sos" onPress={callSamu} />
      </Card>

      <AppText variant="section" style={{ marginTop: 6 }}>
        Meus contatos
      </AppText>

      {contacts.length === 0 && !loading ? (
        <EmptyState
          icon="users"
          title="Nenhum contato cadastrado"
          text="Cadastre familiares, médico e vizinhos para ligar com um toque."
          actionLabel="Adicionar contato"
          onAction={() => router.push('/contato')}
        />
      ) : null}

      {contacts.map((contact) => (
        <Card key={contact.id}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <IconBox name={KIND_ICON[contact.kind]} tone="blue" />
            <View style={{ flex: 1 }}>
              <AppText variant="label">{contact.name}</AppText>
              <AppText variant="muted">
                {KIND_LABEL[contact.kind]} · {formatPhone(contact.phone)}
              </AppText>
            </View>
          </View>
          {contact.notes ? <AppText variant="muted">{contact.notes}</AppText> : null}
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Button
              label="Ligar"
              icon="phone"
              onPress={() => callNumber(contact.phone)}
              accessibilityLabel={`Ligar para ${contact.name}, ${formatPhone(contact.phone)}`}
              style={{ flex: 1 }}
            />
            <Button
              label="Editar"
              icon="edit-2"
              variant="secondary"
              onPress={() => router.push({ pathname: '/contato', params: { id: contact.id } })}
              accessibilityLabel={`Editar o contato ${contact.name}`}
            />
          </View>
        </Card>
      ))}

      <Pressable accessibilityRole="button" accessibilityLabel="Hospitais perto de você" onPress={() => router.push('/hospitais')}>
        <Card>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <IconBox name="hospital" tone="rose" />
            <View style={{ flex: 1 }}>
              <AppText variant="label">Hospitais perto de você</AppText>
              <AppText variant="muted">Busca pela sua localização</AppText>
            </View>
            <Icon name="chevron-right" color={colors.mute} />
          </View>
        </Card>
      </Pressable>
    </Screen>
  );
}
