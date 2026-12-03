import { ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import type { Category } from '@/api/types';
import { CategoryTile } from '@/components/cards';
import { ErrorState, Header, Loading, Screen } from '@/components/ui';
import { makeStyles } from '@/constants/themecontext';
import { useApi } from '@/hooks/useApi';

export default function Categories() {
  const styles = useStyles();
  const { data, loading, error, reload } = useApi<Category[]>('/categories');

  return (
    <Screen>
      <Header title="Категории" />
      {loading ? (
        <Loading />
      ) : error ? (
        <ErrorState message={error} onRetry={() => reload()} />
      ) : (
        <ScrollView contentContainerStyle={styles.grid}>
          {data?.map((c) => (
            <View key={c.id} style={styles.cell}>
              <CategoryTile category={c} onPress={() => router.push({ pathname: '/category/[id]', params: { id: c.id } })} />
            </View>
          ))}
        </ScrollView>
      )}
    </Screen>
  );
}

const useStyles = makeStyles(() => ({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 12,
    paddingBottom: 30,
    rowGap: 18,
  },
  cell: {
    width: '33.33%',
    alignItems: 'center',
  },
}));
