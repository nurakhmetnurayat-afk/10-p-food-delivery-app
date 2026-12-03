import { useState } from 'react';
import { Platform, Text, View } from 'react-native';
import { router } from 'expo-router';
import * as Location from 'expo-location';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { api } from '@/api/client';
import Button from '@/components/Button';
import CityMap from '@/components/CityMap';
import { Screen } from '@/components/ui';
import { useAuth } from '@/constants/authcontext';
import { useCart } from '@/constants/cartcontext';
import { radius, type } from '@/constants/theme';
import { makeStyles } from '@/constants/themecontext';
import { notify } from '@/utils/dialog';

async function detectAddress(): Promise<string | null> {
  const { status } = await Location.requestForegroundPermissionsAsync();
  if (status !== 'granted') return null;
  const { coords } = await Location.getCurrentPositionAsync({});
  if (Platform.OS === 'web') return null;
  const [place] = await Location.reverseGeocodeAsync(coords);
  if (!place) return null;
  const street = [place.street, place.streetNumber].filter(Boolean).join(', ');
  return [street || place.name, place.city].filter(Boolean).join(', ') || null;
}

export default function LocationAccess() {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const { user, updateProfile } = useAuth();
  const { setAddress } = useCart();
  const [loading, setLoading] = useState(false);

  const manual = () => router.replace({ pathname: '/address-form', params: { first: '1' } });

  const request = async () => {
    setLoading(true);
    try {
      const found = await detectAddress();
      if (!found) {
        notify('Адрес не определён', 'Укажите адрес доставки вручную');
        manual();
        return;
      }
      setAddress(found);
      if (user) {
        await api.post('/addresses', { label: 'home', street: found });
        if (!user.address) await updateProfile({ address: found });
      }
      router.replace('/home');
    } catch {
      manual();
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen style={{ paddingBottom: insets.bottom + 20 }}>
      <View style={styles.center}>
        <View style={styles.mapWrap}>
          <CityMap progress={0} height={260} pinOnly />
        </View>
        <Text style={styles.title}>Куда доставить?</Text>
        <Text style={styles.text}>Разрешите доступ к геопозиции, и мы покажем рестораны рядом. FoodGo использует её только во время работы приложения.</Text>
      </View>
      <View style={styles.actions}>
        <Button title="Определить автоматически" icon="navigation" onPress={request} loading={loading} />
        <Button title="Указать адрес вручную" variant="secondary" onPress={manual} />
      </View>
    </Screen>
  );
}

const useStyles = makeStyles((c) => ({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  mapWrap: {
    width: 260,
    height: 260,
    borderRadius: 130,
    overflow: 'hidden',
    borderWidth: 6,
    borderColor: c.surfaceAlt,
  },
  title: {
    marginTop: 32,
    ...type.h1,
    color: c.text,
    textAlign: 'center',
  },
  text: {
    marginTop: 10,
    ...type.body,
    lineHeight: 22,
    color: c.textMuted,
    textAlign: 'center',
  },
  actions: {
    paddingHorizontal: 20,
    gap: 10,
    borderRadius: radius.md,
  },
}));
