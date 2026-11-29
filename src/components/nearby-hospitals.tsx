import * as Location from 'expo-location';
import { useCallback, useState } from 'react';
import { Linking, View } from 'react-native';

import { AppText, Badge, Button, Card, IconBox } from '@/components/ui';
import { callNumber } from '@/lib/call';
import { notify } from '@/lib/confirm';
import { directionsUrl, findNearbyHealthPlaces, formatDistance, type NearbyPlace } from '@/services/hospitals';
import { useTheme } from '@/theme/theme-context';

type Status = 'idle' | 'locating' | 'searching' | 'done' | 'error';

const SEARCH_ALL_URL = 'https://www.google.com/maps/search/?api=1&query=hospital';

async function openUrl(url: string) {
  try {
    await Linking.openURL(url);
  } catch {
    notify('Não foi possível abrir', 'Tente novamente em instantes.');
  }
}

export function NearbyHospitals() {
  const { colors } = useTheme();
  const [status, setStatus] = useState<Status>('idle');
  const [places, setPlaces] = useState<NearbyPlace[]>([]);
  const [message, setMessage] = useState<string | null>(null);

  const search = useCallback(async () => {
    setMessage(null);
    setPlaces([]);

    try {
      setStatus('locating');
      const permission = await Location.requestForegroundPermissionsAsync();

      if (permission.status !== 'granted') {
        setStatus('error');
        setMessage('Sem permissão de localização. Ative a localização nas configurações do aparelho ou use o botão do mapa abaixo.');
        return;
      }

      const position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });

      setStatus('searching');
      const found = await findNearbyHealthPlaces(position.coords.latitude, position.coords.longitude);
      setPlaces(found);
      setStatus('done');

      if (found.length === 0) {
        setMessage('Não encontramos hospitais cadastrados perto de você. Use o botão do mapa abaixo ou ligue para o SAMU (192).');
      }
    } catch {
      setStatus('error');
      setMessage('Não foi possível buscar agora. Verifique a internet e a localização do aparelho e tente de novo.');
    }
  }, []);

  const busy = status === 'locating' || status === 'searching';

  return (
    <View style={{ gap: 14 }}>
      <Button
        label={
          busy
            ? status === 'locating'
              ? 'Obtendo sua localização...'
              : 'Procurando hospitais...'
            : status === 'done'
              ? 'Buscar de novo'
              : 'Buscar hospitais perto de mim'
        }
        icon={status === 'done' ? 'refresh-cw' : 'map-pin'}
        loading={busy}
        onPress={search}
      />

      {message ? (
        <Card style={{ backgroundColor: colors.amberTint, borderColor: colors.amberTint }}>
          <View accessibilityLiveRegion="polite">
            <AppText variant="body" color={colors.amberInk}>
              {message}
            </AppText>
          </View>
        </Card>
      ) : null}

      {places.map((place) => (
        <Card key={place.id}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <IconBox name="hospital" tone={place.kind === 'hospital' ? 'rose' : 'blue'} />
            <View style={{ flex: 1 }}>
              <AppText variant="label">{place.name}</AppText>
              <AppText variant="muted">{place.kind === 'hospital' ? 'Hospital' : 'Clínica / unidade de saúde'}</AppText>
            </View>
            <Badge label={formatDistance(place.distanceKm)} tone="blue" />
          </View>
          {place.address ? <AppText variant="muted">{place.address}</AppText> : null}
          <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
            {place.phone ? (
              <Button
                label="Ligar"
                icon="phone"
                onPress={() => callNumber(place.phone as string)}
                accessibilityLabel={`Ligar para ${place.name}`}
                style={{ flexGrow: 1 }}
              />
            ) : null}
            <Button
              label="Como chegar"
              icon="navigation"
              variant="secondary"
              onPress={() => openUrl(directionsUrl(place))}
              accessibilityLabel={`Como chegar em ${place.name}`}
              style={{ flexGrow: 1 }}
            />
          </View>
        </Card>
      ))}

      <Button label="Ver hospitais no mapa" icon="map" variant="secondary" onPress={() => openUrl(SEARCH_ALL_URL)} />
      <AppText variant="caption" align="center">
        Dados: © colaboradores do OpenStreetMap
      </AppText>
    </View>
  );
}
