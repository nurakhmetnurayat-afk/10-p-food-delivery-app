import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import type { Category, Dish } from '@/api/types';
import { api, errorText } from '@/api/client';
import Icon from '@/components/Icon';
import { Chip, EmptyState, ErrorState, FoodImage, IconButton, Loading, Screen } from '@/components/ui';
import { money, radius, type } from '@/constants/theme';
import { makeStyles, useTheme } from '@/constants/themecontext';
import { useApi } from '@/hooks/useApi';
import { confirm, notify } from '@/utils/dialog';

export default function ChefMenu() {
  const styles = useStyles();
  const { colors } = useTheme();
  const { data, loading, error, reload } = useApi<Dish[]>('/chef/dishes', { refetchOnFocus: true });
  const categories = useApi<Category[]>('/categories');
  const [tab, setTab] = useState('all');

  const present = (categories.data ?? []).filter((c) => data?.some((d) => d.category === c.id));
  const list = (data ?? []).filter((d) => tab === 'all' || d.category === tab);

  const remove = async (d: Dish) => {
    if (!(await confirm('Убрать из меню?', `«${d.name}» больше не будет видно клиентам.`, 'Убрать'))) return;
    try {
      await api.delete(`/chef/dishes/${d.id}`);
      reload(true);
    } catch (e) {
      notify('Ошибка', errorText(e));
    }
  };

  return (
    <Screen>
      <View style={styles.header}>
        <Text style={styles.title}>Меню</Text>
        <IconButton icon="plus" variant="primary" onPress={() => router.push('/chef/add-dish')} label="Добавить блюдо" />
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chips} contentContainerStyle={{ paddingHorizontal: 16 }}>
        {[{ id: 'all', name: 'Все' }, ...present].map((c) => (
          <Chip key={c.id} label={c.name} active={tab === c.id} onPress={() => setTab(c.id)} />
        ))}
      </ScrollView>

      {loading ? (
        <Loading />
      ) : error ? (
        <ErrorState message={error} onRetry={() => reload()} />
      ) : list.length === 0 ? (
        <EmptyState icon="book" title="Меню пустое" action="Добавить блюдо" onAction={() => router.push('/chef/add-dish')} />
      ) : (
        <ScrollView contentContainerStyle={styles.list}>
          <Text style={styles.total}>Позиций: {list.length}</Text>
          {list.map((d) => (
            <View key={d.id} style={styles.item}>
              <FoodImage uri={d.image} icon={d.category === 'drinks' ? 'drink' : 'dish'} style={styles.image} />
              <View style={{ flex: 1 }}>
                <Text style={styles.name} numberOfLines={2}>
                  {d.name}
                </Text>
                <Text style={styles.meta}>
                  {categories.data?.find((c) => c.id === d.category)?.name ?? d.category} · продано {d.sold ?? 0}
                  {d.custom ? ' · новое' : ''}
                </Text>
                <View style={styles.priceRow}>
                  <Text style={styles.price}>{money(d.price)}</Text>
                  <Icon name="star" size={13} color={colors.star} fill={colors.star} />
                  <Text style={styles.rating}>{d.rating.toFixed(1)}</Text>
                </View>
              </View>
              <IconButton icon="trash" variant="plain" size={38} onPress={() => remove(d)} label="Убрать из меню" />
            </View>
          ))}
        </ScrollView>
      )}
    </Screen>
  );
}

const useStyles = makeStyles((c) => ({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  title: {
    ...type.h1,
    color: c.text,
  },
  chips: {
    flexGrow: 0,
    marginTop: 12,
  },
  list: {
    paddingHorizontal: 16,
    paddingBottom: 30,
  },
  total: {
    marginTop: 14,
    marginBottom: 4,
    ...type.caption,
    color: c.textMuted,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: c.border,
  },
  image: {
    width: 72,
    height: 72,
    borderRadius: radius.md,
  },
  name: {
    ...type.bodyStrong,
    color: c.text,
  },
  meta: {
    marginTop: 2,
    ...type.caption,
    color: c.textMuted,
  },
  priceRow: {
    marginTop: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  price: {
    ...type.bodyStrong,
    color: c.text,
    marginRight: 8,
  },
  rating: {
    ...type.caption,
    color: c.text,
  },
}));
