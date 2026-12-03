import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { RestaurantDetail } from '@/api/types';
import Avatar from '@/components/Avatar';
import CartBar from '@/components/CartBar';
import { DishCard } from '@/components/cards';
import Icon from '@/components/Icon';
import type { IconName } from '@/components/Icon';
import { Chip, ErrorState, FoodImage, IconButton, Loading, SectionTitle, Stars } from '@/components/ui';
import { useCart } from '@/constants/cartcontext';
import { money, radius, type } from '@/constants/theme';
import { makeStyles, useTheme } from '@/constants/themecontext';
import { useApi } from '@/hooks/useApi';

export default function RestaurantScreen() {
  const styles = useStyles();
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { totalCount } = useCart();
  const { data, loading, error, reload } = useApi<RestaurantDetail>(`/restaurants/${id}`);
  const [category, setCategory] = useState<string | null>(null);

  if (loading) return <Loading />;
  if (error || !data) return <ErrorState message={error ?? 'Ресторан не найден'} onRetry={() => reload()} />;

  const selected = category ?? data.categories[0]?.id;
  const current = data.categories.find((c) => c.id === selected);
  const menu = data.menu.filter((d) => d.category === selected);

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + (totalCount ? 96 : 24) }} showsVerticalScrollIndicator={false}>
        <View>
          <FoodImage uri={data.image} icon="store" style={[styles.cover, { height: 230 + insets.top }]} />
          <View style={[styles.coverButtons, { top: insets.top + 10 }]}>
            <IconButton icon="back" variant="overlay" onPress={() => (router.canGoBack() ? router.back() : router.replace('/home'))} label="Назад" />
            <IconButton icon="search" variant="overlay" onPress={() => router.navigate('/search')} label="Поиск" />
          </View>
        </View>

        <View style={styles.body}>
          <Text style={styles.name}>{data.name}</Text>
          <Text style={styles.description}>{data.description}</Text>

          <View style={styles.infoRow}>
            <InfoTile icon="star" star value={data.rating.toFixed(1)} label={`${data.reviewsCount} оценок`} />
            <InfoTile icon="clock" value={data.deliveryTime} label="доставка" />
            <InfoTile icon="bike" value={data.deliveryFee === 0 ? '0 ₸' : money(data.deliveryFee)} label="стоимость" />
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chips} contentContainerStyle={{ paddingHorizontal: 16 }}>
            {data.categories.map((c) => (
              <Chip key={c.id} label={c.name} active={c.id === selected} onPress={() => setCategory(c.id)} />
            ))}
          </ScrollView>

          <SectionTitle title={current?.name ?? 'Меню'} />
          <View style={styles.grid}>
            {menu.map((d) => (
              <DishCard key={d.id} dish={d} />
            ))}
          </View>

          <SectionTitle title="Отзывы" />
          {data.reviews.length === 0 ? (
            <Text style={styles.noReviews}>Пока нет отзывов из приложения. Оцените заказ первым!</Text>
          ) : (
            data.reviews.map((r) => (
              <View key={r.id} style={styles.review}>
                <View style={styles.reviewTop}>
                  <Avatar name={r.userName} size={32} />
                  <Text style={styles.reviewName}>{r.userName}</Text>
                  <Stars value={r.rating} size={13} />
                </View>
                <Text style={styles.reviewTitle}>{r.title}</Text>
                {!!r.text && <Text style={styles.reviewText}>{r.text}</Text>}
              </View>
            ))
          )}
        </View>
      </ScrollView>
      <CartBar bottom={insets.bottom + 12} />
    </View>
  );
}

function InfoTile({ icon, value, label, star }: { icon: IconName; value: string; label: string; star?: boolean }) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <View style={styles.info}>
      <View style={styles.infoTop}>
        <Icon name={icon} size={16} color={star ? colors.star : colors.text} fill={star ? colors.star : undefined} />
        <Text style={styles.infoValue}>{value}</Text>
      </View>
      <Text style={styles.infoLabel}>{label}</Text>
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  root: {
    flex: 1,
    backgroundColor: c.bg,
  },
  cover: {
    width: '100%',
  },
  coverButtons: {
    position: 'absolute',
    left: 16,
    right: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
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
    ...type.title,
    color: c.text,
  },
  description: {
    marginTop: 6,
    ...type.body,
    lineHeight: 21,
    color: c.textMuted,
  },
  infoRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 16,
  },
  info: {
    flex: 1,
    backgroundColor: c.surfaceAlt,
    borderRadius: radius.md,
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  infoTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  infoValue: {
    fontSize: 15,
    fontWeight: '700',
    color: c.text,
  },
  infoLabel: {
    marginTop: 2,
    fontSize: 12,
    color: c.textMuted,
  },
  chips: {
    marginTop: 20,
    marginHorizontal: -16,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  noReviews: {
    color: c.textMuted,
    fontSize: 14,
  },
  review: {
    backgroundColor: c.surfaceAlt,
    borderRadius: radius.lg,
    padding: 14,
    marginBottom: 10,
  },
  reviewTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  reviewName: {
    flex: 1,
    fontWeight: '700',
    color: c.text,
  },
  reviewTitle: {
    marginTop: 10,
    ...type.bodyStrong,
    color: c.text,
  },
  reviewText: {
    marginTop: 4,
    ...type.caption,
    lineHeight: 19,
    color: c.textMuted,
  },
}));
