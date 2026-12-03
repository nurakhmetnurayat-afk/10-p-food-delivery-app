import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import type { Order, OrderStatus } from '@/api/types';
import { api, errorText } from '@/api/client';
import Button from '@/components/Button';
import Icon from '@/components/Icon';
import { EmptyState, ErrorState, Loading, Screen } from '@/components/ui';
import { money, radius, type } from '@/constants/theme';
import { makeStyles, useTheme } from '@/constants/themecontext';
import { useApi } from '@/hooks/useApi';
import { confirm, notify, timeText } from '@/utils/dialog';
import { statusColors } from '@/utils/status';

const TABS: { id: OrderStatus | 'all'; label: string }[] = [
  { id: 'accepted', label: 'Новые' },
  { id: 'cooking', label: 'Готовятся' },
  { id: 'all', label: 'Все' },
];

export default function ChefOrders() {
  const styles = useStyles();
  const { colors } = useTheme();
  const { data, loading, error, reload } = useApi<Order[]>('/chef/orders', { refetchOnFocus: true, pollMs: 4000 });
  const [tab, setTab] = useState<OrderStatus | 'all'>('accepted');

  const list = (data ?? []).filter((o) => tab === 'all' || o.status === tab);
  const count = (s: OrderStatus) => (data ?? []).filter((o) => o.status === s).length;

  const move = async (order: Order, status: OrderStatus) => {
    if (status === 'cancelled' && !(await confirm('Отменить заказ?', `Заказ №${order.number} для ${order.customerName}`, 'Отменить'))) return;
    try {
      await api.post(`/chef/orders/${order.id}/status`, { status });
      reload(true);
    } catch (e) {
      notify('Не получилось', errorText(e));
    }
  };

  return (
    <Screen>
      <Text style={styles.title}>Заказы</Text>
      <View style={styles.segment}>
        {TABS.map((t) => (
          <Pressable key={t.id} style={[styles.segmentItem, tab === t.id && styles.segmentActive]} onPress={() => setTab(t.id)}>
            <Text style={[styles.segmentText, tab === t.id && styles.segmentTextActive]}>
              {t.label}
              {t.id !== 'all' ? ` · ${count(t.id)}` : ''}
            </Text>
          </Pressable>
        ))}
      </View>

      {loading ? (
        <Loading />
      ) : error ? (
        <ErrorState message={error} onRetry={() => reload()} />
      ) : list.length === 0 ? (
        <EmptyState icon="inbox" title="Заказов нет" text="Новые заказы появятся здесь автоматически" />
      ) : (
        <ScrollView contentContainerStyle={styles.list}>
          {list.map((o) => {
            const sc = statusColors(colors, o.status);
            return (
              <View key={o.id} style={styles.card}>
                <View style={styles.cardTop}>
                  <Text style={styles.number}>№{o.number}</Text>
                  <Text style={styles.meta}>
                    {timeText(o.createdAt)} · {o.customerName}
                  </Text>
                  <View style={[styles.status, { backgroundColor: sc.bg }]}>
                    <Text style={[styles.statusText, { color: sc.fg }]}>{o.statusTitle}</Text>
                  </View>
                </View>
                {o.items.map((i) => (
                  <Text key={i.dishId + i.size} style={styles.item}>
                    {i.quantity} × {i.name}
                    {i.size ? ` (${i.size})` : ''}
                  </Text>
                ))}
                {!!o.comment && (
                  <View style={styles.comment}>
                    <Icon name="message" size={15} color={colors.textMuted} />
                    <Text style={styles.commentText}>{o.comment}</Text>
                  </View>
                )}
                <View style={styles.footer}>
                  <Text style={styles.sum}>{money(o.subtotal)}</Text>
                  {o.status === 'accepted' && (
                    <View style={styles.actions}>
                      <Button title="Отказать" variant="secondary" style={styles.action} onPress={() => move(o, 'cancelled')} />
                      <Button title="Принять" style={styles.action} onPress={() => move(o, 'cooking')} />
                    </View>
                  )}
                  {o.status === 'cooking' && (
                    <View style={styles.actions}>
                      <Button title="Отменить" variant="secondary" style={styles.action} onPress={() => move(o, 'cancelled')} />
                      <Button title="Готово" icon="check" style={styles.action} onPress={() => move(o, 'on_the_way')} />
                    </View>
                  )}
                </View>
              </View>
            );
          })}
        </ScrollView>
      )}
    </Screen>
  );
}

const useStyles = makeStyles((c) => ({
  title: {
    ...type.h1,
    color: c.text,
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  segment: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginTop: 14,
    backgroundColor: c.surfaceAlt,
    borderRadius: radius.md,
    padding: 4,
  },
  segmentItem: {
    flex: 1,
    height: 38,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentActive: {
    backgroundColor: c.surface,
  },
  segmentText: {
    fontSize: 14,
    fontWeight: '600',
    color: c.textMuted,
  },
  segmentTextActive: {
    color: c.text,
  },
  list: {
    padding: 16,
    gap: 12,
  },
  card: {
    backgroundColor: c.surfaceAlt,
    borderRadius: radius.lg,
    padding: 14,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  number: {
    ...type.h3,
    color: c.text,
  },
  meta: {
    flex: 1,
    ...type.caption,
    color: c.textMuted,
  },
  status: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '700',
  },
  item: {
    ...type.body,
    color: c.text,
    marginTop: 2,
  },
  comment: {
    marginTop: 8,
    flexDirection: 'row',
    gap: 6,
    alignItems: 'center',
  },
  commentText: {
    ...type.caption,
    color: c.textMuted,
  },
  footer: {
    marginTop: 12,
    gap: 10,
  },
  sum: {
    ...type.h3,
    color: c.text,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
  },
  action: {
    flex: 1,
    height: 44,
  },
}));
