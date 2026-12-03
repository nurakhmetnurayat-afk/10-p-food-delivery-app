import { useEffect } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import type { Category, Promo, Restaurant } from '@/api/types';
import { api, errorText } from '@/api/client';
import Avatar from '@/components/Avatar';
import { CategoryTile, RestaurantCard } from '@/components/cards';
import Icon from '@/components/Icon';
import { useTabScreenPadding } from '@/components/TabBar';
import { ErrorState, Loading, Screen, SectionTitle } from '@/components/ui';
import { useAuth } from '@/constants/authcontext';
import { useCart } from '@/constants/cartcontext';
import { radius, type } from '@/constants/theme';
import { makeStyles, useTheme } from '@/constants/themecontext';
import { useApi } from '@/hooks/useApi';
import { notify } from '@/utils/dialog';

const greeting = () => {
  const h = new Date().getHours();
  if (h < 5) return 'Доброй ночи';
  if (h < 12) return 'Доброе утро';
  if (h < 18) return 'Добрый день';
  return 'Добрый вечер';
};

export default function HomeScreen() {
  const styles = useStyles();
  const { colors } = useTheme();
  const bottom = useTabScreenPadding();
  const { user } = useAuth();
  const { address, setAddress, promo, setPromo } = useCart();
  const categories = useApi<Category[]>('/categories');
  const restaurants = useApi<Restaurant[]>('/restaurants', { refetchOnFocus: true });

  useEffect(() => {
    if (!address && user?.address) setAddress(user.address);
  }, [address, user, setAddress]);

  const applyPromo = async () => {
    try {
      setPromo(await api.get<Promo>('/promos/FOODGO25'));
    } catch (e) {
      notify('Промокод', errorText(e));
    }
  };

  const freeDelivery = restaurants.data?.filter((r) => r.deliveryFee === 0) ?? [];

  return (
    <Screen>
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: bottom }]} showsVerticalScrollIndicator={false}>
        <View style={styles.top}>
          <Pressable style={styles.address} onPress={() => router.push('/addresses')}>
            <Text style={styles.addressLabel}>Доставка</Text>
            <View style={styles.addressRow}>
              <Text style={styles.addressValue} numberOfLines={1}>
                {address || 'Укажите адрес'}
              </Text>
              <Icon name="chevron-down" size={18} color={colors.text} />
            </View>
          </Pressable>
          <Pressable onPress={() => router.push('/profile')} accessibilityLabel="Профиль">
            <Avatar name={user?.name ?? '?'} uri={user?.avatar} size={42} />
          </Pressable>
        </View>

        <Text style={styles.hello}>
          {greeting()}
          {user ? `, ${user.name.split(' ')[0]}` : ''}
        </Text>

        <Pressable style={styles.search} onPress={() => router.push('/search')}>
          <Icon name="search" size={20} color={colors.textMuted} />
          <Text style={styles.searchText}>Блюда и рестораны</Text>
        </Pressable>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.banners}>
          <Pressable style={[styles.banner, { backgroundColor: colors.primary }]} onPress={applyPromo}>
            <Text style={styles.bannerKicker}>ПРОМОКОД FOODGO25</Text>
            <Text style={styles.bannerTitle}>−25% на первый заказ</Text>
            <View style={styles.bannerBtn}>
              <Text style={styles.bannerBtnText}>{promo?.code === 'FOODGO25' ? 'Скидка применена' : 'Применить'}</Text>
            </View>
          </Pressable>
          <Pressable
            style={[styles.banner, { backgroundColor: colors.brandDark }]}
            onPress={() => freeDelivery[0] && router.push({ pathname: '/restaurant/[id]', params: { id: freeDelivery[0].id } })}
          >
            <Text style={styles.bannerKicker}>ДОСТАВКА 0 ₸</Text>
            <Text style={styles.bannerTitle}>
              {freeDelivery.length ? `${freeDelivery.map((r) => r.name).join(' и ')} привезут бесплатно` : 'Бесплатная доставка'}
            </Text>
            <View style={styles.bannerBtn}>
              <Text style={styles.bannerBtnText}>Смотреть</Text>
            </View>
          </Pressable>
        </ScrollView>

        <SectionTitle title="Категории" action="Все" onAction={() => router.push('/categories')} />
        {!categories.loading && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.categories}>
            {categories.data?.map((c) => (
              <CategoryTile key={c.id} category={c} onPress={() => router.push({ pathname: '/category/[id]', params: { id: c.id } })} />
            ))}
          </ScrollView>
        )}

        <SectionTitle title="Рестораны" />
        {restaurants.loading ? (
          <Loading />
        ) : restaurants.error ? (
          <ErrorState message={restaurants.error} onRetry={() => restaurants.reload()} />
        ) : (
          restaurants.data?.map((r) => <RestaurantCard key={r.id} restaurant={r} />)
        )}
      </ScrollView>
    </Screen>
  );
}

const useStyles = makeStyles((c) => ({
  content: {
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  address: {
    flex: 1,
  },
  addressLabel: {
    ...type.small,
    color: c.textMuted,
  },
  addressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  addressValue: {
    ...type.h3,
    color: c.text,
    flexShrink: 1,
  },
  hello: {
    ...type.h1,
    color: c.text,
    marginTop: 18,
  },
  search: {
    marginTop: 14,
    height: 50,
    borderRadius: radius.md,
    backgroundColor: c.surfaceAlt,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    gap: 10,
  },
  searchText: {
    ...type.body,
    color: c.textMuted,
  },
  bleed: {
    marginHorizontal: -16,
  },
  banners: {
    paddingHorizontal: 16,
    paddingTop: 18,
    gap: 12,
  },
  banner: {
    width: 280,
    height: 140,
    borderRadius: radius.lg,
    padding: 16,
    justifyContent: 'space-between',
  },
  bannerKicker: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  bannerTitle: {
    color: '#FFFFFF',
    fontSize: 19,
    fontWeight: '800',
    lineHeight: 23,
  },
  bannerBtn: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255,255,255,0.22)',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  bannerBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  categories: {
    paddingHorizontal: 12,
  },
}));
