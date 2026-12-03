import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import type { Category, Dish, Restaurant } from '@/api/types';
import { useCart } from '@/constants/cartcontext';
import { useAddToCart } from '@/hooks/useAddToCart';
import { money, radius, type } from '@/constants/theme';
import { makeStyles, useTheme } from '@/constants/themecontext';
import Icon from './Icon';
import { FoodImage } from './ui';

export function RestaurantCard({ restaurant }: { restaurant: Restaurant }) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <Pressable
      style={({ pressed }) => [styles.restaurant, pressed && { opacity: 0.9 }]}
      onPress={() => router.push({ pathname: '/restaurant/[id]', params: { id: restaurant.id } })}
    >
      <View>
        <FoodImage uri={restaurant.image} icon="store" style={styles.restaurantImage} />
        <View style={styles.timePill}>
          <Text style={styles.timeText}>{restaurant.deliveryTime}</Text>
        </View>
      </View>
      <View style={styles.restaurantRow}>
        <Text style={styles.restaurantName} numberOfLines={1}>
          {restaurant.name}
        </Text>
        <View style={styles.rating}>
          <Icon name="star" size={14} color={colors.star} fill={colors.star} />
          <Text style={styles.ratingText}>{restaurant.rating.toFixed(1)}</Text>
        </View>
      </View>
      <Text style={styles.restaurantSub} numberOfLines={1}>
        {restaurant.tags.join(' · ')} · {restaurant.deliveryFee === 0 ? 'доставка бесплатно' : `доставка ${money(restaurant.deliveryFee)}`}
      </Text>
    </Pressable>
  );
}

export function DishCard({ dish }: { dish: Dish }) {
  const styles = useStyles();
  const { colors } = useTheme();
  const { quantityOf } = useCart();
  const add = useAddToCart();
  const count = quantityOf(dish.id);

  return (
    <Pressable style={styles.dish} onPress={() => router.push({ pathname: '/dish/[id]', params: { id: dish.id } })}>
      <FoodImage uri={dish.image} icon={dish.category === 'drinks' ? 'drink' : 'dish'} style={styles.dishImage} />
      <Text style={styles.dishPrice}>{money(dish.price)}</Text>
      <Text style={styles.dishName} numberOfLines={2}>
        {dish.name}
      </Text>
      <Pressable
        onPress={() => add(dish)}
        hitSlop={4}
        style={({ pressed }) => [styles.addBtn, count > 0 && styles.addBtnActive, pressed && { opacity: 0.8 }]}
        accessibilityLabel="Добавить в корзину"
      >
        <Icon name="plus" size={16} color={count > 0 ? colors.onPrimary : colors.text} />
        <Text style={[styles.addText, count > 0 && { color: colors.onPrimary }]}>{count > 0 ? `В корзине ${count}` : 'Добавить'}</Text>
      </Pressable>
    </Pressable>
  );
}

export function CategoryTile({ category, active, onPress }: { category: Pick<Category, 'name' | 'image' | 'id'>; active?: boolean; onPress: () => void }) {
  const styles = useStyles();
  return (
    <Pressable style={styles.category} onPress={onPress}>
      <View style={[styles.categoryCircle, active && styles.categoryActive]}>
        <FoodImage uri={category.image} icon={category.id === 'drinks' ? 'drink' : 'dish'} style={styles.categoryImage} />
      </View>
      <Text style={[styles.categoryName, active && styles.categoryNameActive]} numberOfLines={1}>
        {category.name}
      </Text>
    </Pressable>
  );
}

const useStyles = makeStyles((c) => ({
  restaurant: {
    marginBottom: 22,
  },
  restaurantImage: {
    width: '100%',
    aspectRatio: 16 / 9,
    borderRadius: radius.lg,
  },
  timePill: {
    position: 'absolute',
    left: 10,
    bottom: 10,
    backgroundColor: c.surface,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  timeText: {
    fontSize: 13,
    fontWeight: '700',
    color: c.text,
  },
  restaurantRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
    gap: 8,
  },
  restaurantName: {
    flex: 1,
    ...type.h3,
    color: c.text,
  },
  rating: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  ratingText: {
    fontSize: 14,
    fontWeight: '700',
    color: c.text,
  },
  restaurantSub: {
    marginTop: 3,
    ...type.caption,
    color: c.textMuted,
  },
  dish: {
    width: '48%',
    marginBottom: 20,
  },
  dishImage: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: radius.lg,
  },
  dishPrice: {
    marginTop: 8,
    fontSize: 17,
    fontWeight: '800',
    color: c.text,
  },
  dishName: {
    marginTop: 2,
    fontSize: 14,
    lineHeight: 19,
    color: c.text,
    minHeight: 38,
  },
  addBtn: {
    marginTop: 8,
    height: 38,
    borderRadius: radius.sm,
    backgroundColor: c.surfaceAlt,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  addBtnActive: {
    backgroundColor: c.primary,
  },
  addText: {
    fontSize: 14,
    fontWeight: '700',
    color: c.text,
  },
  category: {
    width: 76,
    alignItems: 'center',
    marginRight: 6,
  },
  categoryCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    padding: 2,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  categoryActive: {
    borderColor: c.primary,
  },
  categoryImage: {
    width: '100%',
    height: '100%',
    borderRadius: 999,
  },
  categoryName: {
    marginTop: 6,
    fontSize: 12,
    fontWeight: '600',
    color: c.text,
    textAlign: 'center',
  },
  categoryNameActive: {
    color: c.primary,
  },
}));
