import { useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Category, Dish, Restaurant } from '@/api/types';
import Button from '@/components/Button';
import CartBar from '@/components/CartBar';
import { CategoryTile, DishCard, RestaurantCard } from '@/components/cards';
import { EmptyState, ErrorState, Header, IconButton, Loading, Screen, SectionTitle } from '@/components/ui';
import { useCart } from '@/constants/cartcontext';
import { radius, type } from '@/constants/theme';
import { makeStyles } from '@/constants/themecontext';
import { useApi } from '@/hooks/useApi';

type Filters = {
  freeDelivery: boolean;
  maxTime: 0 | 30 | 40;
  price: 0 | 1 | 2 | 3;
  rating: number;
};

const EMPTY: Filters = { freeDelivery: false, maxTime: 0, price: 0, rating: 0 };
const PRICE = [
  { id: 1, label: 'до 1 500 ₸', test: (p: number) => p < 1500 },
  { id: 2, label: '1 500–3 000 ₸', test: (p: number) => p >= 1500 && p < 3000 },
  { id: 3, label: 'от 3 000 ₸', test: (p: number) => p >= 3000 },
] as const;

const minutes = (time: string) => Number(time.match(/\d+/g)?.pop() ?? 99);

export default function CategoryScreen() {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const { totalCount } = useCart();
  const { id } = useLocalSearchParams<{ id: string }>();
  const categories = useApi<Category[]>('/categories');
  const dishes = useApi<Dish[]>(`/dishes?category=${id}`);
  const restaurants = useApi<Restaurant[]>(`/restaurants?category=${id}`);
  const [filterOpen, setFilterOpen] = useState(false);
  const [filters, setFilters] = useState<Filters>(EMPTY);
  const [draft, setDraft] = useState<Filters>(EMPTY);

  const category = categories.data?.find((c) => c.id === id);
  const active = JSON.stringify(filters) !== JSON.stringify(EMPTY);

  const filteredRestaurants = useMemo(
    () =>
      (restaurants.data ?? []).filter(
        (r) =>
          (!filters.freeDelivery || r.deliveryFee === 0) &&
          (!filters.maxTime || minutes(r.deliveryTime) <= filters.maxTime) &&
          r.rating >= filters.rating,
      ),
    [restaurants.data, filters],
  );

  const filteredDishes = useMemo(() => {
    const ids = new Set(filteredRestaurants.map((r) => r.id));
    const priceRule = PRICE.find((p) => p.id === filters.price);
    return (dishes.data ?? []).filter((d) => ids.has(d.restaurantId) && (!priceRule || priceRule.test(d.price)));
  }, [dishes.data, filteredRestaurants, filters.price]);

  const openFilter = () => {
    setDraft(filters);
    setFilterOpen(true);
  };

  const toggle = <K extends keyof Filters>(key: K, value: Filters[K]) =>
    setDraft((d) => ({ ...d, [key]: d[key] === value ? EMPTY[key] : value }));

  return (
    <Screen>
      <Header
        title={category?.name ?? 'Категория'}
        right={<IconButton icon="filter" onPress={openFilter} badge={active ? 1 : undefined} label="Фильтры" />}
      />
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + (totalCount ? 96 : 24) }]}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={{ paddingHorizontal: 12 }}>
          {categories.data?.map((c) => (
            <CategoryTile key={c.id} category={c} active={c.id === id} onPress={() => router.setParams({ id: c.id })} />
          ))}
        </ScrollView>

        {dishes.loading || restaurants.loading ? (
          <Loading />
        ) : dishes.error ? (
          <ErrorState message={dishes.error} onRetry={() => dishes.reload()} />
        ) : (
          <>
            <SectionTitle title="Блюда" />
            <View style={styles.grid}>
              {filteredDishes.map((d) => (
                <DishCard key={d.id} dish={d} />
              ))}
            </View>
            {filteredDishes.length === 0 && (
              <EmptyState icon="filter" title="Ничего не подходит" text="Попробуйте смягчить фильтры" action="Сбросить фильтры" onAction={() => setFilters(EMPTY)} />
            )}
            {filteredRestaurants.length > 0 && <SectionTitle title="Рестораны" />}
            {filteredRestaurants.map((r) => (
              <RestaurantCard key={r.id} restaurant={r} />
            ))}
          </>
        )}
      </ScrollView>
      <CartBar bottom={insets.bottom + 12} />

      <Modal visible={filterOpen} transparent animationType="slide" onRequestClose={() => setFilterOpen(false)}>
        <Pressable style={styles.overlay} onPress={() => setFilterOpen(false)}>
          <Pressable style={[styles.sheet, { paddingBottom: insets.bottom + 16 }]} onPress={() => {}}>
            <View style={styles.handle} />
            <Text style={styles.sheetTitle}>Фильтры</Text>

            <Text style={styles.label}>Доставка</Text>
            <View style={styles.options}>
              <Option label="Бесплатная" active={draft.freeDelivery} onPress={() => toggle('freeDelivery', true)} />
              <Option label="до 30 мин" active={draft.maxTime === 30} onPress={() => toggle('maxTime', 30)} />
              <Option label="до 40 мин" active={draft.maxTime === 40} onPress={() => toggle('maxTime', 40)} />
            </View>

            <Text style={styles.label}>Цена блюда</Text>
            <View style={styles.options}>
              {PRICE.map((p) => (
                <Option key={p.id} label={p.label} active={draft.price === p.id} onPress={() => toggle('price', p.id)} />
              ))}
            </View>

            <Text style={styles.label}>Рейтинг ресторана</Text>
            <View style={styles.options}>
              {[4.5, 4.7, 4.8].map((r) => (
                <Option key={r} label={`от ${r}`} active={draft.rating === r} onPress={() => toggle('rating', r)} />
              ))}
            </View>

            <View style={styles.sheetActions}>
              <Button title="Сбросить" variant="secondary" style={{ flex: 1 }} onPress={() => setDraft(EMPTY)} />
              <Button
                title="Показать"
                style={{ flex: 2 }}
                onPress={() => {
                  setFilters(draft);
                  setFilterOpen(false);
                }}
              />
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </Screen>
  );
}

function Option({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  const styles = useStyles();
  return (
    <Pressable onPress={onPress} style={[styles.option, active && styles.optionActive]}>
      <Text style={[styles.optionText, active && styles.optionTextActive]}>{label}</Text>
    </Pressable>
  );
}

const useStyles = makeStyles((c) => ({
  content: {
    paddingHorizontal: 16,
  },
  bleed: {
    marginHorizontal: -16,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  overlay: {
    flex: 1,
    backgroundColor: c.overlay,
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: c.surface,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    paddingHorizontal: 20,
    paddingTop: 10,
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 5,
    borderRadius: 3,
    backgroundColor: c.border,
    marginBottom: 14,
  },
  sheetTitle: {
    ...type.h2,
    color: c.text,
  },
  label: {
    marginTop: 20,
    marginBottom: 10,
    ...type.bodyStrong,
    color: c.text,
  },
  options: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  option: {
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 9,
    backgroundColor: c.surfaceAlt,
  },
  optionActive: {
    backgroundColor: c.text,
  },
  optionText: {
    fontSize: 14,
    fontWeight: '600',
    color: c.text,
  },
  optionTextActive: {
    color: c.bg,
  },
  sheetActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 26,
  },
}));
