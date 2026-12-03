import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Card, Order, Restaurant } from '@/api/types';
import { api, errorText } from '@/api/client';
import Button from '@/components/Button';
import Icon from '@/components/Icon';
import type { IconName } from '@/components/Icon';
import { Header, Screen } from '@/components/ui';
import { useCart } from '@/constants/cartcontext';
import { money, radius, type } from '@/constants/theme';
import { makeStyles, useTheme } from '@/constants/themecontext';
import { useApi } from '@/hooks/useApi';
import { notify } from '@/utils/dialog';

type Method = 'cash' | string;

export default function Payment() {
  const styles = useStyles();
  const { colors } = useTheme();
  const { comment } = useLocalSearchParams<{ comment?: string }>();
  const insets = useSafeAreaInsets();
  const { items, address, promo, totalPrice, discount, restaurantId, clearCart } = useCart();
  const cards = useApi<Card[]>('/cards', { refetchOnFocus: true });
  const restaurant = useApi<Restaurant>(restaurantId ? `/restaurants/${restaurantId}` : null);
  const [picked, setMethod] = useState<Method | null>(null);
  const [loading, setLoading] = useState(false);

  const newest = cards.data?.[cards.data.length - 1]?.id;
  const valid = picked === 'cash' || !!cards.data?.some((c) => c.id === picked);
  const method: Method = picked && valid ? picked : (newest ?? 'cash');

  const total = totalPrice + (restaurant.data?.deliveryFee ?? 0) - discount;

  const pay = async () => {
    setLoading(true);
    try {
      const order = await api.post<Order>('/orders', {
        items: items.map((i) => ({ dishId: i.dish.id, sizeId: i.size?.id, quantity: i.quantity })),
        address,
        comment,
        payment: method === 'cash' ? 'cash' : 'card',
        cardId: method === 'cash' ? undefined : method,
        promoCode: promo?.code,
      });
      clearCart();
      router.replace({ pathname: '/success', params: { id: order.id } });
    } catch (e) {
      notify('Не удалось оформить заказ', errorText(e));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen>
      <Header title="Способ оплаты" />
      <ScrollView contentContainerStyle={styles.content}>
        <Option active={method === 'cash'} onPress={() => setMethod('cash')} icon="cash" title="Наличными" subtitle="Курьеру при получении" />
        {cards.data?.map((c) => (
          <Option key={c.id} active={method === c.id} onPress={() => setMethod(c.id)} icon="card" title={`${c.brand} •• ${c.last4}`} subtitle={`${c.holder} · до ${c.exp}`} />
        ))}
        <Pressable style={styles.addCard} onPress={() => router.push('/add-card')}>
          <View style={styles.optionIcon}>
            <Icon name="plus" size={22} color={colors.primary} />
          </View>
          <Text style={styles.addCardText}>Добавить карту</Text>
        </Pressable>

        <View style={styles.note}>
          <Icon name="info" size={18} color={colors.textMuted} />
          <Text style={styles.noteText}>Учебный проект: оплата демонстрационная, деньги не списываются.</Text>
        </View>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}>
        <Button title={method === 'cash' ? 'Заказать' : 'Оплатить'} right={money(total)} loading={loading} disabled={!items.length} onPress={pay} />
      </View>
    </Screen>
  );
}

function Option({ active, onPress, icon, title, subtitle }: { active: boolean; onPress: () => void; icon: IconName; title: string; subtitle?: string }) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <Pressable style={[styles.option, active && styles.optionActive]} onPress={onPress}>
      <View style={styles.optionIcon}>
        <Icon name={icon} size={22} color={colors.text} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.optionTitle}>{title}</Text>
        {!!subtitle && <Text style={styles.optionSub}>{subtitle}</Text>}
      </View>
      <View style={[styles.radio, active && styles.radioActive]}>{active && <View style={styles.radioDot} />}</View>
    </Pressable>
  );
}

const useStyles = makeStyles((c) => ({
  content: {
    paddingHorizontal: 16,
    paddingBottom: 24,
    gap: 10,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: c.surfaceAlt,
    borderRadius: radius.lg,
    padding: 14,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  optionActive: {
    borderColor: c.primary,
    backgroundColor: c.surface,
  },
  optionIcon: {
    width: 42,
    height: 42,
    borderRadius: radius.sm,
    backgroundColor: c.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionTitle: {
    ...type.bodyStrong,
    color: c.text,
  },
  optionSub: {
    ...type.caption,
    color: c.textMuted,
    marginTop: 2,
  },
  radio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: c.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioActive: {
    borderColor: c.primary,
  },
  radioDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: c.primary,
  },
  addCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: radius.lg,
    padding: 14,
    borderWidth: 1.5,
    borderColor: c.border,
    borderStyle: 'dashed',
  },
  addCardText: {
    ...type.bodyStrong,
    color: c.primary,
  },
  note: {
    marginTop: 8,
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  noteText: {
    flex: 1,
    ...type.caption,
    color: c.textMuted,
  },
  footer: {
    paddingHorizontal: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: c.border,
  },
}));
