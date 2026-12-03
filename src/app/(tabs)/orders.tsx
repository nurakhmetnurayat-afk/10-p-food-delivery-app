import { useState } from 'react';
import { Modal, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import type { Dish, Order, OrderStatus } from '@/api/types';
import { api, errorText } from '@/api/client';
import Button from '@/components/Button';
import { useTabScreenPadding } from '@/components/TabBar';
import { EmptyState, ErrorState, FoodImage, Loading, Screen, Stars } from '@/components/ui';
import { useAuth } from '@/constants/authcontext';
import { useCart } from '@/constants/cartcontext';
import { money, radius, type } from '@/constants/theme';
import { makeStyles, useTheme } from '@/constants/themecontext';
import { useApi } from '@/hooks/useApi';
import { confirm, dateText, notify } from '@/utils/dialog';
import { statusColors } from '@/utils/status';

const ACTIVE: OrderStatus[] = ['accepted', 'cooking', 'on_the_way'];

export default function Orders() {
  const styles = useStyles();
  const { colors } = useTheme();
  const bottom = useTabScreenPadding();
  const { user } = useAuth();
  const { data, loading, error, reload } = useApi<Order[]>(user ? '/orders' : null, { refetchOnFocus: true, pollMs: 5000 });
  const { replaceCart, addToCart } = useCart();
  const [tab, setTab] = useState<'active' | 'history'>('active');
  const [rateFor, setRateFor] = useState<Order | null>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');

  const list = (data ?? []).filter((o) => (tab === 'active' ? ACTIVE.includes(o.status) : !ACTIVE.includes(o.status)));

  const cancel = async (order: Order) => {
    if (!(await confirm('Отменить заказ?', `Заказ №${order.number} из «${order.restaurant.name}» будет отменён.`, 'Отменить'))) return;
    try {
      await api.post(`/orders/${order.id}/cancel`);
      reload(true);
    } catch (e) {
      notify('Не получилось', errorText(e));
    }
  };

  const repeat = async (order: Order) => {
    try {
      const dishes = await Promise.all(order.items.map((i) => api.get<Dish>(`/dishes/${i.dishId}`)));
      order.items.forEach((item, idx) => {
        const dish = dishes[idx];
        const size = dish.sizes.find((s) => s.label === item.size) ?? null;
        if (idx === 0) replaceCart(dish, size, item.quantity);
        else addToCart(dish, size, item.quantity);
      });
      router.push('/cart');
    } catch (e) {
      notify('Не удалось повторить', errorText(e));
    }
  };

  const sendReview = async () => {
    if (!rateFor) return;
    try {
      await api.post(`/orders/${rateFor.id}/review`, { rating, text: comment });
      setRateFor(null);
      setComment('');
      reload(true);
      notify('Спасибо!', 'Ваш отзыв опубликован на странице ресторана');
    } catch (e) {
      notify('Ошибка', errorText(e));
    }
  };

  return (
    <Screen>
      <Text style={styles.title}>Заказы</Text>
      {!user ? (
        <EmptyState icon="receipt" title="Войдите в аккаунт" text="Здесь будут ваши заказы" action="Войти" onAction={() => router.push('/login')} />
      ) : (
        <>
          <View style={styles.segment}>
            {(['active', 'history'] as const).map((t) => (
              <Pressable key={t} style={[styles.segmentItem, tab === t && styles.segmentActive]} onPress={() => setTab(t)}>
                <Text style={[styles.segmentText, tab === t && styles.segmentTextActive]}>{t === 'active' ? 'Текущие' : 'История'}</Text>
              </Pressable>
            ))}
          </View>

          {loading ? (
            <Loading />
          ) : error ? (
            <ErrorState message={error} onRetry={() => reload()} />
          ) : list.length === 0 ? (
            <EmptyState
              icon={tab === 'active' ? 'bike' : 'receipt'}
              title={tab === 'active' ? 'Нет активных заказов' : 'История пуста'}
              text="Закажите что-нибудь вкусное"
              action="Выбрать ресторан"
              onAction={() => router.navigate('/home')}
            />
          ) : (
            <ScrollView contentContainerStyle={[styles.list, { paddingBottom: bottom }]}>
              {list.map((o) => {
                const sc = statusColors(colors, o.status);
                return (
                  <Pressable key={o.id} style={styles.card} onPress={() => router.push({ pathname: '/track/[id]', params: { id: o.id } })}>
                    <View style={styles.cardTop}>
                      <FoodImage uri={o.restaurant.image} icon="store" style={styles.image} />
                      <View style={{ flex: 1 }}>
                        <Text style={styles.name}>{o.restaurant.name}</Text>
                        <Text style={styles.meta}>
                          №{o.number} · {dateText(o.createdAt)}
                        </Text>
                      </View>
                      <View style={[styles.status, { backgroundColor: sc.bg }]}>
                        <Text style={[styles.statusText, { color: sc.fg }]}>{o.statusTitle}</Text>
                      </View>
                    </View>
                    <Text style={styles.items} numberOfLines={2}>
                      {o.items.map((i) => `${i.quantity} × ${i.name}`).join(', ')}
                    </Text>
                    <View style={styles.cardBottom}>
                      <Text style={styles.sum}>{money(o.total)}</Text>
                      {o.review && <Stars value={o.review.rating} size={14} />}
                    </View>
                    <View style={styles.actions}>
                      {tab === 'active' ? (
                        <>
                          <Button title="Отследить" icon="navigation" style={styles.action} onPress={() => router.push({ pathname: '/track/[id]', params: { id: o.id } })} />
                          {o.canCancel && <Button title="Отменить" variant="secondary" style={styles.action} onPress={() => cancel(o)} />}
                        </>
                      ) : (
                        <>
                          {o.status === 'delivered' && !o.review && (
                            <Button
                              title="Оценить"
                              icon="star"
                              variant="secondary"
                              style={styles.action}
                              onPress={() => {
                                setRating(5);
                                setRateFor(o);
                              }}
                            />
                          )}
                          <Button title="Повторить" style={styles.action} onPress={() => repeat(o)} />
                        </>
                      )}
                    </View>
                  </Pressable>
                );
              })}
            </ScrollView>
          )}
        </>
      )}

      <Modal visible={!!rateFor} transparent animationType="fade" onRequestClose={() => setRateFor(null)}>
        <View style={styles.overlay}>
          <View style={styles.modal}>
            <Text style={styles.modalTitle}>Как вам заказ?</Text>
            <Text style={styles.modalText}>{rateFor?.restaurant.name}</Text>
            <View style={{ alignItems: 'center', marginVertical: 18 }}>
              <Stars value={rating} onChange={setRating} size={36} />
            </View>
            <TextInput
              style={styles.modalInput}
              value={comment}
              onChangeText={setComment}
              placeholder="Пара слов о еде и доставке"
              placeholderTextColor={colors.textFaint}
              multiline
            />
            <Button title="Отправить отзыв" onPress={sendReview} style={{ marginTop: 16 }} />
            <Button title="Отмена" variant="ghost" onPress={() => setRateFor(null)} />
          </View>
        </View>
      </Modal>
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
    paddingHorizontal: 16,
    paddingTop: 16,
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
    gap: 12,
  },
  image: {
    width: 48,
    height: 48,
    borderRadius: radius.sm,
  },
  name: {
    ...type.bodyStrong,
    color: c.text,
  },
  meta: {
    ...type.caption,
    color: c.textMuted,
    marginTop: 2,
  },
  status: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '700',
  },
  items: {
    marginTop: 12,
    ...type.caption,
    color: c.textMuted,
    lineHeight: 18,
  },
  cardBottom: {
    marginTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sum: {
    ...type.h3,
    color: c.text,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 12,
  },
  action: {
    flex: 1,
    height: 44,
  },
  overlay: {
    flex: 1,
    backgroundColor: c.overlay,
    justifyContent: 'center',
    padding: 20,
  },
  modal: {
    backgroundColor: c.surface,
    borderRadius: radius.xl,
    padding: 22,
  },
  modalTitle: {
    ...type.h2,
    color: c.text,
    textAlign: 'center',
  },
  modalText: {
    marginTop: 4,
    color: c.textMuted,
    textAlign: 'center',
  },
  modalInput: {
    minHeight: 90,
    borderRadius: radius.md,
    backgroundColor: c.surfaceAlt,
    padding: 14,
    fontSize: 15,
    color: c.text,
    textAlignVertical: 'top',
  },
}));
