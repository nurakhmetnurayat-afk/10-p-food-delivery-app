import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import Icon from './Icon';
import { CART_BAR_HEIGHT, useTabBarHeight } from './TabBar';
import { useCart } from '@/constants/cartcontext';
import { money, radius } from '@/constants/theme';
import { makeStyles, useTheme } from '@/constants/themecontext';

export default function CartBar({ bottom }: { bottom?: number }) {
  const styles = useStyles();
  const { colors } = useTheme();
  const tabBar = useTabBarHeight();
  const { totalCount, totalPrice, discount } = useCart();
  if (totalCount === 0) return null;

  return (
    <View pointerEvents="box-none" style={[styles.wrap, { bottom: bottom ?? tabBar + 8 }]}>
      <Pressable style={({ pressed }) => [styles.bar, pressed && { backgroundColor: colors.primaryPressed }]} onPress={() => router.push('/cart')}>
        <View style={styles.count}>
          <Text style={styles.countText}>{totalCount}</Text>
        </View>
        <Icon name="bag" size={20} color={colors.onPrimary} />
        <Text style={styles.title}>Корзина</Text>
        <Text style={styles.price}>{money(totalPrice - discount)}</Text>
      </Pressable>
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  wrap: {
    position: 'absolute',
    left: 16,
    right: 16,
  },
  bar: {
    height: CART_BAR_HEIGHT,
    borderRadius: radius.lg,
    backgroundColor: c.primary,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    gap: 10,
    shadowColor: c.primary,
    shadowOpacity: 0.35,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
  count: {
    minWidth: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: 'rgba(255,255,255,0.25)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  countText: {
    color: c.onPrimary,
    fontWeight: '800',
    fontSize: 13,
  },
  title: {
    flex: 1,
    color: c.onPrimary,
    fontSize: 16,
    fontWeight: '700',
  },
  price: {
    color: c.onPrimary,
    fontSize: 16,
    fontWeight: '800',
  },
}));
