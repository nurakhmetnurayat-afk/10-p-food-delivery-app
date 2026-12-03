import { useEffect, useState } from 'react';
import { Linking, Pressable, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Order } from '@/api/types';
import Avatar from '@/components/Avatar';
import Icon from '@/components/Icon';
import type { IconName } from '@/components/Icon';
import { type } from '@/constants/theme';
import { makeStyles } from '@/constants/themecontext';
import { useApi } from '@/hooks/useApi';

export default function Call() {
  const styles = useStyles();
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { data: order } = useApi<Order>(`/orders/${id}`);
  const [muted, setMuted] = useState(false);
  const [speaker, setSpeaker] = useState(false);
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, []);

  const courier = order?.courier;
  const status = seconds < 4 ? 'Соединение…' : `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;

  return (
    <View style={[styles.root, { paddingTop: insets.top + 60, paddingBottom: insets.bottom + 40 }]}>
      <StatusBar style="light" />
      <View style={styles.center}>
        <Avatar name={courier?.name ?? 'Курьер'} size={120} />
        <Text style={styles.name}>{courier?.name ?? 'Курьер'}</Text>
        <Text style={styles.status}>{status}</Text>
        <Text style={styles.note}>Демо-звонок внутри приложения</Text>
      </View>

      <View style={styles.buttons}>
        <Round icon={muted ? 'mic-off' : 'mic'} label={muted ? 'Включить' : 'Микрофон'} on={muted} onPress={() => setMuted((v) => !v)} />
        <Round icon="speaker" label="Динамик" on={speaker} onPress={() => setSpeaker((v) => !v)} />
        <Round icon="phone" label="С телефона" onPress={() => courier && Linking.openURL(`tel:${courier.phone.replace(/\s/g, '')}`)} />
      </View>
      <Pressable style={styles.end} onPress={() => router.back()} accessibilityLabel="Завершить звонок">
        <Icon name="phone-off" size={30} color="#FFFFFF" />
      </Pressable>
    </View>
  );
}

function Round({ icon, label, on, onPress }: { icon: IconName; label: string; on?: boolean; onPress: () => void }) {
  const styles = useStyles();
  return (
    <View style={styles.roundWrap}>
      <Pressable style={[styles.round, on && styles.roundOn]} onPress={onPress} accessibilityLabel={label}>
        <Icon name={icon} size={26} color={on ? '#121223' : '#FFFFFF'} />
      </Pressable>
      <Text style={styles.roundLabel}>{label}</Text>
    </View>
  );
}

const useStyles = makeStyles(() => ({
  root: {
    flex: 1,
    backgroundColor: '#121223',
    alignItems: 'center',
  },
  center: {
    flex: 1,
    alignItems: 'center',
  },
  name: {
    marginTop: 20,
    ...type.h1,
    color: '#FFFFFF',
  },
  status: {
    marginTop: 6,
    fontSize: 17,
    color: 'rgba(255,255,255,0.75)',
  },
  note: {
    marginTop: 4,
    fontSize: 12,
    color: 'rgba(255,255,255,0.45)',
  },
  buttons: {
    flexDirection: 'row',
    gap: 28,
    marginBottom: 36,
  },
  roundWrap: {
    alignItems: 'center',
    gap: 8,
  },
  round: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  roundOn: {
    backgroundColor: '#FFFFFF',
  },
  roundLabel: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.75)',
  },
  end: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: '#F23D3D',
    alignItems: 'center',
    justifyContent: 'center',
  },
}));
