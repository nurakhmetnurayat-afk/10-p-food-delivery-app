import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useCart } from '@/constants/cartcontext';

export const TAB_BAR_HEIGHT = 60;
export const CART_BAR_HEIGHT = 56;

export function useTabBarHeight() {
  const insets = useSafeAreaInsets();
  return TAB_BAR_HEIGHT + Math.max(insets.bottom, 8);
}

export function useTabScreenPadding() {
  const bar = useTabBarHeight();
  const { totalCount } = useCart();
  return bar + (totalCount > 0 ? CART_BAR_HEIGHT + 16 : 0) + 16;
}
