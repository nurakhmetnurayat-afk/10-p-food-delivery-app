import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Dish, Size } from '@/api/types';
import { api, errorText } from '@/api/client';
import Button from '@/components/Button';
import Icon from '@/components/Icon';
import { ErrorState, FoodImage, IconButton, Loading, Meta, Stepper } from '@/components/ui';
import { useAuth } from '@/constants/authcontext';
import { money, radius, type } from '@/constants/theme';
import { makeStyles, useTheme } from '@/constants/themecontext';
import { useAddToCart } from '@/hooks/useAddToCart';
import { useApi } from '@/hooks/useApi';
import { notify } from '@/utils/dialog';

export default function DishScreen() {
  const styles = useStyles();
  const { colors } = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const add = useAddToCart();
  const { data: dish, loading, error, reload } = useApi<Dish>(`/dishes/${id}`);
  const favorites = useApi<Dish[]>(user ? '/favorites' : null);
  const [sizeId, setSizeId] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [favoriteOverride, setFavorite] = useState<boolean | null>(null);

  if (loading) return <Loading />;
  if (error || !dish) return <ErrorState message={error ?? 'Блюдо не найдено'} onRetry={() => reload()} />;

  const size: Size | null = dish.sizes.find((s) => s.id === sizeId) ?? dish.sizes[0] ?? null;
  const favorite = favoriteOverride ?? !!favorites.data?.some((d) => d.id === id);
  const unit = dish.price + (size?.extra ?? 0);

  const toggleFavorite = async () => {
    if (!user) return router.push('/login');
    const next = !favorite;
    setFavorite(next);
    try {
      if (next) await api.post(`/favorites/${dish.id}`);
      else await api.delete(`/favorites/${dish.id}`);
    } catch (e) {
      setFavorite(!next);
      notify('Ошибка', errorText(e));
    }
  };

  const submit = async () => {
    if (!(await add(dish, size, quantity))) return;
    if (router.canGoBack()) router.back();
    else router.replace({ pathname: '/restaurant/[id]', params: { id: dish.restaurantId } });
  };

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <ScrollView contentContainerStyle={{ paddingBottom: 24 }} showsVerticalScrollIndicator={false}>
        <View>
          <FoodImage uri={dish.image} icon={dish.category === 'drinks' ? 'drink' : 'dish'} iconSize={64} style={[styles.image, { height: 320 + insets.top }]} />
          <View style={[styles.imageButtons, { top: insets.top + 10 }]}>
            <IconButton icon="back" variant="overlay" label="Назад" onPress={() => (router.canGoBack() ? router.back() : router.replace('/home'))} />
            <Pressable onPress={toggleFavorite} hitSlop={6} style={styles.heart} accessibilityLabel={favorite ? 'Убрать из избранного' : 'В избранное'}>
              <Icon name="heart" size={22} color={favorite ? colors.error : colors.text} fill={favorite ? colors.error : undefined} />
            </Pressable>
          </View>
        </View>

        <View style={styles.body}>
          <Text style={styles.name}>{dish.name}</Text>
          <Text style={styles.description}>{dish.description}</Text>

          <Pressable style={styles.restaurant} onPress={() => router.push({ pathname: '/restaurant/[id]', params: { id: dish.restaurantId } })}>
            <Icon name="store" size={18} color={colors.textMuted} />
            <Text style={styles.restaurantName}>{dish.restaurant}</Text>
            <Meta rating={dish.rating} time={dish.deliveryTime} small />
            <Icon name="chevron-right" size={18} color={colors.textFaint} />
          </Pressable>

          {dish.sizes.length > 0 && (
            <>
              <Text style={styles.label}>Размер</Text>
              <View style={styles.segment}>
                {dish.sizes.map((s) => (
                  <Pressable key={s.id} onPress={() => setSizeId(s.id)} style={[styles.segmentItem, size?.id === s.id && styles.segmentActive]}>
                    <Text style={[styles.segmentText, size?.id === s.id && styles.segmentTextActive]}>{s.label}</Text>
                    {s.extra > 0 && <Text style={styles.segmentExtra}>+{money(s.extra)}</Text>}
                  </Pressable>
                ))}
              </View>
            </>
          )}

          {dish.ingredients.length > 0 && (
            <>
              <Text style={styles.label}>Состав</Text>
              <View style={styles.ingredients}>
                {dish.ingredients.map((i) => (
                  <View key={i.name} style={styles.ingredient}>
                    <Text style={styles.ingredientText}>{i.name}</Text>
                  </View>
                ))}
              </View>
            </>
          )}
        </View>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}>
        <Stepper large value={quantity} onMinus={() => setQuantity((q) => Math.max(1, q - 1))} onPlus={() => setQuantity((q) => q + 1)} />
        <Button title="Добавить" right={money(unit * quantity)} onPress={submit} style={{ flex: 1 }} />
      </View>
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  root: {
    flex: 1,
    backgroundColor: c.bg,
  },
  image: {
    width: '100%',
  },
  imageButtons: {
    position: 'absolute',
    left: 16,
    right: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  heart: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: c.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    marginTop: -24,
    backgroundColor: c.bg,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    paddingHorizontal: 16,
    paddingTop: 22,
  },
  name: {
    ...type.h1,
    color: c.text,
  },
  description: {
    marginTop: 8,
    ...type.body,
    lineHeight: 22,
    color: c.textMuted,
  },
  restaurant: {
    marginTop: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: c.surfaceAlt,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  restaurantName: {
    flex: 1,
    ...type.bodyStrong,
    color: c.text,
  },
  label: {
    marginTop: 24,
    marginBottom: 10,
    ...type.h3,
    color: c.text,
  },
  segment: {
    flexDirection: 'row',
    backgroundColor: c.surfaceAlt,
    borderRadius: radius.md,
    padding: 4,
    gap: 4,
  },
  segmentItem: {
    flex: 1,
    minHeight: 46,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
  },
  segmentActive: {
    backgroundColor: c.surface,
  },
  segmentText: {
    fontSize: 14,
    fontWeight: '700',
    color: c.textMuted,
  },
  segmentTextActive: {
    color: c.text,
  },
  segmentExtra: {
    fontSize: 11,
    color: c.textFaint,
    marginTop: 1,
  },
  ingredients: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  ingredient: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: c.border,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  ingredientText: {
    fontSize: 14,
    color: c.text,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingTop: 12,
    backgroundColor: c.bg,
    borderTopWidth: 1,
    borderTopColor: c.border,
  },
}));
