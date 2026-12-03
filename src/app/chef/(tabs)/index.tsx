import { Pressable, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import type { ChefDashboard } from '@/api/types';
import Icon from '@/components/Icon';
import type { IconName } from '@/components/Icon';
import { ErrorState, FoodImage, Loading, Screen, SectionTitle } from '@/components/ui';
import { money, radius, type } from '@/constants/theme';
import { makeStyles, useTheme } from '@/constants/themecontext';
import { useApi } from '@/hooks/useApi';

const DAYS = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];

export default function ChefHome() {
  const styles = useStyles();
  const { colors } = useTheme();
  const { data, loading, error, reload } = useApi<ChefDashboard>('/chef/dashboard', { refetchOnFocus: true, pollMs: 8000 });

  if (loading) return <Loading />;
  if (error || !data) return <ErrorState message={error ?? 'Нет данных'} onRetry={() => reload()} />;

  const max = Math.max(1, ...data.days.map((d) => d.revenue));

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.top}>
          <FoodImage uri={data.restaurant.image} icon="store" style={styles.logo} />
          <View style={{ flex: 1 }}>
            <Text style={styles.kicker}>Кабинет ресторана</Text>
            <Text style={styles.name}>{data.restaurant.name}</Text>
          </View>
        </View>

        <View style={styles.stats}>
          <Stat icon="inbox" value={data.requests} label="Новые" onPress={() => router.navigate('/chef/orders')} />
          <Stat icon="chef" value={data.running} label="Готовятся" onPress={() => router.navigate('/chef/orders')} />
        </View>

        <View style={styles.card}>
          <View style={styles.cardHead}>
            <View>
              <Text style={styles.cardLabel}>Выручка за 7 дней</Text>
              <Text style={styles.revenue}>{money(data.revenueTotal)}</Text>
            </View>
            <View style={styles.balance}>
              <Text style={styles.balanceText}>Баланс {money(data.balance)}</Text>
            </View>
          </View>
          <View style={styles.chart}>
            {data.days.map((d) => (
              <View key={d.day} style={styles.barWrap}>
                <View style={styles.barTrack}>
                  <View style={[styles.bar, { height: `${Math.max(4, (d.revenue / max) * 100)}%` }, d.revenue === max && d.revenue > 0 && styles.barTop]} />
                </View>
                <Text style={styles.barLabel}>{DAYS[new Date(d.day).getDay()]}</Text>
              </View>
            ))}
          </View>
        </View>

        <Pressable style={[styles.card, styles.reviews]} onPress={() => router.push('/chef/reviews')}>
          <Icon name="star" size={26} color={colors.star} fill={colors.star} />
          <View style={{ flex: 1 }}>
            <Text style={styles.ratingValue}>{data.rating.toFixed(1)}</Text>
            <Text style={styles.cardLabel}>Отзывов из приложения: {data.reviewsCount}</Text>
          </View>
          <Icon name="chevron-right" size={20} color={colors.textFaint} />
        </Pressable>

        <SectionTitle title="Хиты недели" action="Меню" onAction={() => router.navigate('/chef/menu')} />
        {data.popular.length === 0 ? (
          <Text style={styles.empty}>Пока нет продаж — как только клиенты сделают заказ, здесь появятся хиты.</Text>
        ) : (
          data.popular.map((p, i) => (
            <View key={p.id} style={styles.popular}>
              <Text style={styles.rank}>{i + 1}</Text>
              <FoodImage uri={p.image} style={styles.popularImage} />
              <Text style={styles.popularName} numberOfLines={1}>
                {p.name}
              </Text>
              <Text style={styles.popularSold}>{p.sold} шт.</Text>
            </View>
          ))
        )}
      </ScrollView>
    </Screen>
  );
}

function Stat({ icon, value, label, onPress }: { icon: IconName; value: number; label: string; onPress: () => void }) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <Pressable style={styles.stat} onPress={onPress}>
      <View style={styles.statIcon}>
        <Icon name={icon} size={20} color={colors.primary} />
      </View>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </Pressable>
  );
}

const useStyles = makeStyles((c) => ({
  content: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 30,
  },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  logo: {
    width: 52,
    height: 52,
    borderRadius: radius.md,
  },
  kicker: {
    ...type.small,
    color: c.textMuted,
  },
  name: {
    ...type.h1,
    color: c.text,
  },
  stats: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 20,
  },
  stat: {
    flex: 1,
    backgroundColor: c.surfaceAlt,
    borderRadius: radius.lg,
    padding: 16,
  },
  statIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: c.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statValue: {
    marginTop: 12,
    fontSize: 32,
    fontWeight: '800',
    color: c.text,
  },
  statLabel: {
    ...type.caption,
    color: c.textMuted,
  },
  card: {
    marginTop: 12,
    backgroundColor: c.surfaceAlt,
    borderRadius: radius.lg,
    padding: 16,
  },
  cardHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  cardLabel: {
    ...type.caption,
    color: c.textMuted,
  },
  revenue: {
    ...type.h1,
    color: c.text,
    marginTop: 2,
  },
  balance: {
    backgroundColor: c.successSoft,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  balanceText: {
    color: c.success,
    fontSize: 12,
    fontWeight: '700',
  },
  chart: {
    flexDirection: 'row',
    height: 130,
    marginTop: 16,
    gap: 8,
  },
  barWrap: {
    flex: 1,
    alignItems: 'center',
  },
  barTrack: {
    flex: 1,
    width: '100%',
    justifyContent: 'flex-end',
  },
  bar: {
    width: '100%',
    borderRadius: 6,
    backgroundColor: c.primarySoft,
  },
  barTop: {
    backgroundColor: c.primary,
  },
  barLabel: {
    marginTop: 6,
    fontSize: 11,
    color: c.textMuted,
  },
  reviews: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  ratingValue: {
    ...type.h2,
    color: c.text,
  },
  empty: {
    color: c.textMuted,
    fontSize: 14,
    lineHeight: 20,
  },
  popular: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 8,
  },
  rank: {
    width: 20,
    ...type.bodyStrong,
    color: c.textMuted,
    textAlign: 'center',
  },
  popularImage: {
    width: 48,
    height: 48,
    borderRadius: radius.sm,
  },
  popularName: {
    flex: 1,
    ...type.body,
    color: c.text,
  },
  popularSold: {
    ...type.bodyStrong,
    color: c.text,
  },
}));
