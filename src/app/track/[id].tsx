import { useEffect, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Order } from '@/api/types';
import Avatar from '@/components/Avatar';
import CityMap from '@/components/CityMap';
import Icon from '@/components/Icon';
import { ErrorState, FoodImage, IconButton, Loading } from '@/components/ui';
import { money, radius, type } from '@/constants/theme';
import { makeStyles, useTheme } from '@/constants/themecontext';
import { useApi } from '@/hooks/useApi';
import { dateText, timeText } from '@/utils/dialog';
import { STATUS_ICONS, statusColors } from '@/utils/status';

const RIDE_MS = 3 * 60000;

function progressOf(order: Order, now: number) {
  if (order.status === 'delivered') return 1;
  if (order.status === 'on_the_way') {
    const at = order.steps.find((s) => s.status === 'on_the_way')?.at;
    const passed = at ? (now - Date.parse(at)) / RIDE_MS : 0;
    return 0.08 + Math.min(passed, 1) * 0.88;
  }
  return 0;
}

export default function Track() {
  const styles = useStyles();
  const { colors } = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { data: order, loading, error, reload } = useApi<Order>(`/orders/${id}`, { pollMs: 5000, refetchOnFocus: true });
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  if (loading) return <Loading />;
  if (error || !order) return <ErrorState message={error ?? 'Заказ не найден'} onRetry={() => reload()} />;

  const sc = statusColors(colors, order.status);
  const courierLine =
    order.status === 'on_the_way' ? 'Едет к вам' : order.status === 'delivered' ? 'Заказ доставлен' : order.status === 'cancelled' ? 'Заказ отменён' : 'Заберёт заказ, когда он будет готов';

  return (
    <View style={styles.root}>
      <CityMap progress={progressOf(order, now)} height={360 + insets.top} />
      <View style={[styles.topBar, { top: insets.top + 10 }]}>
        <IconButton icon="back" variant="overlay" onPress={() => (router.canGoBack() ? router.back() : router.replace('/orders'))} label="Назад" />
      </View>

      <View style={styles.sheet}>
        <View style={styles.handle} />
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: insets.bottom + 20 }}>
          <View style={styles.statusRow}>
            <View style={[styles.statusIcon, { backgroundColor: sc.bg }]}>
              <Icon name={STATUS_ICONS[order.status]} size={24} color={sc.fg} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.status}>{order.statusTitle}</Text>
              <Text style={styles.small}>Заказ №{order.number}</Text>
            </View>
          </View>

          {order.status !== 'cancelled' && (
            <View style={styles.progress}>
              {order.steps.map((s) => (
                <View key={s.status} style={styles.progressItem}>
                  <View style={[styles.bar, s.done && styles.barDone]} />
                  <Text style={[styles.stepText, s.done && styles.stepTextDone]} numberOfLines={1}>
                    {s.title}
                  </Text>
                  <Text style={styles.stepTime}>{s.at ? timeText(s.at) : ' '}</Text>
                </View>
              ))}
            </View>
          )}

          <View style={styles.card}>
            <Avatar name={order.courier.name} size={48} />
            <View style={{ flex: 1 }}>
              <Text style={styles.cardTitle}>{order.courier.name}</Text>
              <Text style={styles.small}>{courierLine}</Text>
            </View>
            <IconButton icon="message" variant="overlay" onPress={() => router.push({ pathname: '/chat/[id]', params: { id: order.id } })} label="Чат" />
            <IconButton icon="phone" variant="primary" onPress={() => router.push({ pathname: '/call/[id]', params: { id: order.id } })} label="Позвонить" />
          </View>

          <View style={styles.card}>
            <FoodImage uri={order.restaurant.image} icon="store" style={styles.restaurantImage} />
            <View style={{ flex: 1 }}>
              <Text style={styles.cardTitle}>{order.restaurant.name}</Text>
              <Text style={styles.small}>{dateText(order.createdAt)}</Text>
            </View>
          </View>

          <View style={styles.details}>
            {order.items.map((i) => (
              <View key={i.dishId + i.size} style={styles.detailRow}>
                <Text style={styles.detailText}>
                  {i.quantity} × {i.name}
                  {i.size ? `, ${i.size}` : ''}
                </Text>
                <Text style={styles.detailValue}>{money(i.price * i.quantity)}</Text>
              </View>
            ))}
            <View style={styles.detailRow}>
              <Text style={styles.detailText}>Доставка</Text>
              <Text style={styles.detailValue}>{order.deliveryFee ? money(order.deliveryFee) : 'Бесплатно'}</Text>
            </View>
            {order.discount > 0 && (
              <View style={styles.detailRow}>
                <Text style={styles.detailText}>Скидка</Text>
                <Text style={[styles.detailValue, { color: colors.success }]}>−{money(order.discount)}</Text>
              </View>
            )}
            <View style={styles.divider} />
            <View style={styles.detailRow}>
              <Text style={styles.total}>Итого</Text>
              <Text style={styles.total}>{money(order.total)}</Text>
            </View>
            <View style={styles.addressRow}>
              <Icon name="pin" size={16} color={colors.textMuted} />
              <Text style={styles.small}>{order.address}</Text>
            </View>
          </View>
        </ScrollView>
      </View>
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  root: {
    flex: 1,
    backgroundColor: c.bg,
  },
  topBar: {
    position: 'absolute',
    left: 16,
  },
  sheet: {
    flex: 1,
    marginTop: -28,
    backgroundColor: c.bg,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    paddingHorizontal: 16,
    paddingTop: 10,
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 5,
    borderRadius: 3,
    backgroundColor: c.border,
    marginBottom: 14,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  statusIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  status: {
    ...type.h2,
    color: c.text,
  },
  small: {
    ...type.caption,
    color: c.textMuted,
    marginTop: 2,
  },
  progress: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 18,
  },
  progressItem: {
    flex: 1,
  },
  bar: {
    height: 5,
    borderRadius: 3,
    backgroundColor: c.surfaceAlt,
  },
  barDone: {
    backgroundColor: c.primary,
  },
  stepText: {
    marginTop: 6,
    fontSize: 11,
    color: c.textFaint,
  },
  stepTextDone: {
    color: c.text,
    fontWeight: '600',
  },
  stepTime: {
    fontSize: 11,
    color: c.textFaint,
  },
  card: {
    marginTop: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: c.surfaceAlt,
    borderRadius: radius.lg,
    padding: 12,
  },
  cardTitle: {
    ...type.bodyStrong,
    color: c.text,
  },
  restaurantImage: {
    width: 48,
    height: 48,
    borderRadius: radius.sm,
  },
  details: {
    marginTop: 16,
    gap: 8,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  detailText: {
    flex: 1,
    ...type.body,
    color: c.textMuted,
  },
  detailValue: {
    ...type.body,
    color: c.text,
  },
  divider: {
    height: 1,
    backgroundColor: c.border,
    marginVertical: 4,
  },
  total: {
    ...type.h3,
    color: c.text,
  },
  addressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
}));
