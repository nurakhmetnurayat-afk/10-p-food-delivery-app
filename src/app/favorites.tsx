import { ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import type { Dish } from '@/api/types';
import { DishCard } from '@/components/cards';
import { EmptyState, ErrorState, Header, Loading, Screen } from '@/components/ui';
import { makeStyles } from '@/constants/themecontext';
import { useApi } from '@/hooks/useApi';

export default function Favorites() {
  const styles = useStyles();
  const { data, loading, error, reload } = useApi<Dish[]>('/favorites', { refetchOnFocus: true });

  return (
    <Screen>
      <Header title="Избранное" />
      {loading ? (
        <Loading />
      ) : error ? (
        <ErrorState message={error} onRetry={() => reload()} />
      ) : !data?.length ? (
        <EmptyState icon="heart" title="Здесь пока пусто" text="Нажмите на сердечко на странице блюда" action="К ресторанам" onAction={() => router.navigate('/home')} />
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.grid}>
            {data.map((d) => (
              <DishCard key={d.id} dish={d} />
            ))}
          </View>
        </ScrollView>
      )}
    </Screen>
  );
}

const useStyles = makeStyles(() => ({
  content: {
    paddingHorizontal: 16,
    paddingBottom: 30,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
}));
