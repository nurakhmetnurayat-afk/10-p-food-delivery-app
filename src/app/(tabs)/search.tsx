import { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import type { Category, Dish, Restaurant } from '@/api/types';
import { CategoryTile, DishCard } from '@/components/cards';
import Icon from '@/components/Icon';
import { useTabScreenPadding } from '@/components/TabBar';
import { EmptyState, FoodImage, Loading, Screen, SectionTitle } from '@/components/ui';
import { radius, type } from '@/constants/theme';
import { makeStyles, useTheme } from '@/constants/themecontext';
import { useApi } from '@/hooks/useApi';

const DEFAULT_RECENT = ['Бургер', 'Пицца', 'Плов', 'Суши'];

export default function Search() {
  const styles = useStyles();
  const { colors } = useTheme();
  const bottom = useTabScreenPadding();
  const [query, setQuery] = useState('');
  const [recent, setRecent] = useState(DEFAULT_RECENT);
  const [debounced, setDebounced] = useState('');
  const restaurants = useApi<Restaurant[]>('/restaurants');
  const categories = useApi<Category[]>('/categories');
  const popular = useApi<Dish[]>('/dishes?popular=1');
  const results = useApi<Dish[]>(debounced ? `/dishes?q=${encodeURIComponent(debounced)}` : null);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(query.trim()), 300);
    return () => clearTimeout(timer);
  }, [query]);

  const remember = (word: string) => setRecent((list) => [word, ...list.filter((w) => w !== word)].slice(0, 6));

  const q = debounced.toLowerCase();
  const foundRestaurants = q
    ? (restaurants.data ?? []).filter((r) => r.name.toLowerCase().includes(q) || r.tags.some((t) => t.toLowerCase().includes(q)))
    : [];

  const openRestaurant = (r: Restaurant) => {
    if (debounced) remember(debounced);
    router.push({ pathname: '/restaurant/[id]', params: { id: r.id } });
  };

  return (
    <Screen>
      <Text style={styles.title}>Поиск</Text>
      <View style={styles.inputWrap}>
        <Icon name="search" size={20} color={colors.textMuted} />
        <TextInput
          style={styles.input}
          value={query}
          onChangeText={setQuery}
          placeholder="Блюдо, ресторан или категория"
          placeholderTextColor={colors.textFaint}
          returnKeyType="search"
          onSubmitEditing={() => debounced && remember(debounced)}
        />
        {!!query && (
          <Pressable onPress={() => setQuery('')} hitSlop={8} accessibilityLabel="Очистить">
            <Icon name="x-circle" size={20} color={colors.textFaint} />
          </Pressable>
        )}
      </View>

      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: bottom }]} keyboardShouldPersistTaps="handled">
        {!debounced ? (
          <>
            <SectionTitle title="Вы искали" />
            <View style={styles.keywords}>
              {recent.map((w) => (
                <Pressable key={w} style={styles.keyword} onPress={() => setQuery(w)}>
                  <Icon name="history" size={15} color={colors.textMuted} />
                  <Text style={styles.keywordText}>{w}</Text>
                </Pressable>
              ))}
            </View>

            <SectionTitle title="Категории" />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={{ paddingHorizontal: 12 }}>
              {categories.data?.map((c) => (
                <CategoryTile key={c.id} category={c} onPress={() => router.push({ pathname: '/category/[id]', params: { id: c.id } })} />
              ))}
            </ScrollView>

            <SectionTitle title="Рестораны" />
            {restaurants.data?.map((r) => <RestaurantRow key={r.id} r={r} onPress={() => openRestaurant(r)} />)}

            <SectionTitle title="Популярное" />
            <View style={styles.grid}>
              {popular.data?.map((d) => (
                <DishCard key={d.id} dish={d} />
              ))}
            </View>
          </>
        ) : results.loading ? (
          <Loading />
        ) : (
          <>
            {foundRestaurants.length > 0 && <SectionTitle title="Рестораны" />}
            {foundRestaurants.map((r) => (
              <RestaurantRow key={r.id} r={r} onPress={() => openRestaurant(r)} />
            ))}
            {(results.data?.length ?? 0) > 0 && <SectionTitle title={`Блюда · ${results.data?.length}`} />}
            <View style={styles.grid}>
              {results.data?.map((d) => (
                <DishCard key={d.id} dish={d} />
              ))}
            </View>
            {!results.data?.length && !foundRestaurants.length && (
              <EmptyState icon="search-x" title="Ничего не нашли" text={`По запросу «${debounced}» нет блюд и ресторанов`} />
            )}
          </>
        )}
      </ScrollView>
    </Screen>
  );
}

function RestaurantRow({ r, onPress }: { r: Restaurant; onPress: () => void }) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <Pressable style={styles.row} onPress={onPress}>
      <FoodImage uri={r.image} icon="store" style={styles.rowImage} />
      <View style={{ flex: 1 }}>
        <Text style={styles.rowTitle}>{r.name}</Text>
        <Text style={styles.rowMeta}>
          {r.rating.toFixed(1)} · {r.deliveryTime} · {r.tags.join(', ')}
        </Text>
      </View>
      <Icon name="chevron-right" size={18} color={colors.textFaint} />
    </Pressable>
  );
}

const useStyles = makeStyles((c) => ({
  title: {
    ...type.h1,
    color: c.text,
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  inputWrap: {
    marginHorizontal: 16,
    marginTop: 12,
    height: 50,
    borderRadius: radius.md,
    backgroundColor: c.surfaceAlt,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    gap: 10,
  },
  input: {
    flex: 1,
    fontSize: 16,
    color: c.text,
    height: '100%',
  },
  content: {
    paddingHorizontal: 16,
  },
  bleed: {
    marginHorizontal: -16,
  },
  keywords: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  keyword: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: c.surfaceAlt,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  keywordText: {
    fontSize: 14,
    color: c.text,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
  },
  rowImage: {
    width: 56,
    height: 56,
    borderRadius: radius.md,
  },
  rowTitle: {
    ...type.bodyStrong,
    color: c.text,
  },
  rowMeta: {
    ...type.caption,
    color: c.textMuted,
    marginTop: 2,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
}));
