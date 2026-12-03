import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Promo, Restaurant } from '@/api/types';
import { api, errorText } from '@/api/client';
import Button from '@/components/Button';
import Icon from '@/components/Icon';
import { EmptyState, FoodImage, Header, IconButton, Screen, Stepper } from '@/components/ui';
import { useAuth } from '@/constants/authcontext';
import { useCart } from '@/constants/cartcontext';
import { money, radius, type } from '@/constants/theme';
import { makeStyles, useTheme } from '@/constants/themecontext';
import { useApi } from '@/hooks/useApi';
import { confirm } from '@/utils/dialog';

export default function CartScreen() {
  const styles = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { items, address, updateQuantity, clearCart, totalPrice, discount, promo, setPromo, restaurantId } = useCart();
  const restaurant = useApi<Restaurant>(restaurantId ? `/restaurants/${restaurantId}` : null);
  const [comment, setComment] = useState('');
  const [code, setCode] = useState('');
  const [promoError, setPromoError] = useState('');

  const deliveryFee = restaurant.data?.deliveryFee ?? 0;
  const total = totalPrice + deliveryFee - discount;

  const applyPromo = async () => {
    setPromoError('');
    try {
      setPromo(await api.get<Promo>(`/promos/${encodeURIComponent(code.trim())}`));
      setCode('');
    } catch (e) {
      setPromoError(errorText(e));
    }
  };

  const clear = async () => {
    if (await confirm('Очистить корзину?', 'Все блюда будут удалены из корзины.', 'Очистить')) clearCart();
  };

  const checkout = () => {
    if (!user) return router.push('/login');
    if (!address.trim()) return router.push('/addresses');
    router.push({ pathname: '/payment', params: { comment } });
  };

  if (items.length === 0) {
    return (
      <Screen>
        <Header title="Корзина" />
        <EmptyState icon="bag" title="В корзине пусто" text="Добавьте блюда из любимого ресторана" action="Выбрать ресторан" onAction={() => router.navigate('/home')} />
      </Screen>
    );
  }

  return (
    <Screen>
      <Header title="Корзина" right={<IconButton icon="trash" variant="plain" onPress={clear} label="Очистить корзину" />} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          {!!restaurant.data && (
            <Pressable style={styles.restaurant} onPress={() => router.push({ pathname: '/restaurant/[id]', params: { id: restaurant.data!.id } })}>
              <FoodImage uri={restaurant.data.image} icon="store" style={styles.restaurantImage} />
              <View style={{ flex: 1 }}>
                <Text style={styles.restaurantName}>{restaurant.data.name}</Text>
                <Text style={styles.restaurantSub}>{restaurant.data.deliveryTime}</Text>
              </View>
              <Icon name="chevron-right" size={18} color={colors.textFaint} />
            </Pressable>
          )}

          {items.map((item) => (
            <View key={item.key} style={styles.item}>
              <FoodImage uri={item.dish.image} icon={item.dish.category === 'drinks' ? 'drink' : 'dish'} style={styles.itemImage} />
              <View style={styles.itemInfo}>
                <Text style={styles.itemName} numberOfLines={2}>
                  {item.dish.name}
                </Text>
                {!!item.size && <Text style={styles.itemSize}>{item.size.label}</Text>}
                <Text style={styles.itemPrice}>{money(item.price * item.quantity)}</Text>
              </View>
              <Stepper value={item.quantity} onMinus={() => updateQuantity(item.key, -1)} onPlus={() => updateQuantity(item.key, 1)} />
            </View>
          ))}

          <Text style={styles.sectionLabel}>Доставка</Text>
          <Pressable style={styles.field} onPress={() => router.push('/addresses')}>
            <Icon name="pin" size={20} color={colors.textMuted} />
            <Text style={[styles.fieldText, !address && { color: colors.textFaint }]} numberOfLines={1}>
              {address || 'Выберите адрес доставки'}
            </Text>
            <Icon name="chevron-right" size={18} color={colors.textFaint} />
          </Pressable>
          <View style={[styles.field, { marginTop: 8 }]}>
            <Icon name="message" size={20} color={colors.textMuted} />
            <TextInput
              style={styles.fieldInput}
              value={comment}
              onChangeText={setComment}
              placeholder="Комментарий курьеру"
              placeholderTextColor={colors.textFaint}
            />
          </View>

          <Text style={styles.sectionLabel}>Промокод</Text>
          {promo ? (
            <View style={[styles.field, { backgroundColor: colors.successSoft }]}>
              <Icon name="promo" size={20} color={colors.success} />
              <Text style={[styles.fieldText, { color: colors.success, fontWeight: '700' }]}>
                {promo.code} · −{promo.percent}%
              </Text>
              <Pressable onPress={() => setPromo(null)} hitSlop={8} accessibilityLabel="Убрать промокод">
                <Icon name="close" size={18} color={colors.success} />
              </Pressable>
            </View>
          ) : (
            <View style={styles.field}>
              <Icon name="promo" size={20} color={colors.textMuted} />
              <TextInput
                style={styles.fieldInput}
                value={code}
                onChangeText={(v) => {
                  setCode(v);
                  setPromoError('');
                }}
                placeholder="Введите промокод"
                placeholderTextColor={colors.textFaint}
                autoCapitalize="characters"
                onSubmitEditing={applyPromo}
              />
              {!!code.trim() && (
                <Pressable onPress={applyPromo} hitSlop={8}>
                  <Text style={styles.apply}>Применить</Text>
                </Pressable>
              )}
            </View>
          )}
          {!!promoError && <Text style={styles.promoError}>{promoError}</Text>}

          <View style={styles.summary}>
            <Line label="Блюда" value={money(totalPrice)} />
            <Line label="Доставка" value={deliveryFee ? money(deliveryFee) : 'Бесплатно'} />
            {discount > 0 && <Line label="Скидка по промокоду" value={`−${money(discount)}`} accent />}
            <View style={styles.divider} />
            <Line label="Итого" value={money(total)} strong />
          </View>
        </ScrollView>

        <View style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}>
          <Button title="Оформить заказ" right={money(total)} onPress={checkout} />
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}

function Line({ label, value, accent, strong }: { label: string; value: string; accent?: boolean; strong?: boolean }) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <View style={styles.line}>
      <Text style={[styles.lineLabel, strong && styles.lineStrong]}>{label}</Text>
      <Text style={[styles.lineValue, strong && styles.lineStrong, accent && { color: colors.success }]}>{value}</Text>
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  content: {
    paddingHorizontal: 16,
    paddingBottom: 24,
  },
  restaurant: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: c.border,
    marginBottom: 4,
  },
  restaurantImage: {
    width: 44,
    height: 44,
    borderRadius: radius.sm,
  },
  restaurantName: {
    ...type.h3,
    color: c.text,
  },
  restaurantSub: {
    ...type.caption,
    color: c.textMuted,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
  },
  itemImage: {
    width: 72,
    height: 72,
    borderRadius: radius.md,
  },
  itemInfo: {
    flex: 1,
  },
  itemName: {
    ...type.body,
    color: c.text,
  },
  itemSize: {
    ...type.caption,
    color: c.textMuted,
    marginTop: 2,
  },
  itemPrice: {
    marginTop: 4,
    ...type.bodyStrong,
    color: c.text,
  },
  sectionLabel: {
    marginTop: 22,
    marginBottom: 10,
    ...type.h3,
    color: c.text,
  },
  field: {
    minHeight: 52,
    borderRadius: radius.md,
    backgroundColor: c.surfaceAlt,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    gap: 10,
  },
  fieldText: {
    flex: 1,
    ...type.body,
    color: c.text,
  },
  fieldInput: {
    flex: 1,
    height: 52,
    fontSize: 15,
    color: c.text,
  },
  apply: {
    color: c.primary,
    fontWeight: '700',
    fontSize: 14,
  },
  promoError: {
    color: c.error,
    fontSize: 13,
    marginTop: 6,
  },
  summary: {
    marginTop: 22,
    backgroundColor: c.surfaceAlt,
    borderRadius: radius.lg,
    padding: 16,
    gap: 10,
  },
  divider: {
    height: 1,
    backgroundColor: c.border,
  },
  line: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  lineLabel: {
    ...type.body,
    color: c.textMuted,
  },
  lineValue: {
    ...type.body,
    color: c.text,
  },
  lineStrong: {
    ...type.h3,
    color: c.text,
  },
  footer: {
    paddingHorizontal: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: c.border,
    backgroundColor: c.bg,
  },
}));
