import { NearbyHospitals } from '@/components/nearby-hospitals';
import { Screen, ScreenHeader } from '@/components/ui';

export default function HospitalsScreen() {
  return (
    <Screen bottomInset>
      <ScreenHeader back title="Hospitais próximos" subtitle="Em emergência, ligue primeiro para o SAMU (192)." />
      <NearbyHospitals />
    </Screen>
  );
}
