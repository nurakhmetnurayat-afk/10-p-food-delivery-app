import { ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import type { Review } from '@/api/types';
import Avatar from '@/components/Avatar';
import { EmptyState, ErrorState, Header, Loading, Screen, Stars } from '@/components/ui';
import { CHEF_HOME } from '@/constants/routes';
import { radius, type } from '@/constants/theme';
import { makeStyles } from '@/constants/themecontext';
import { useApi } from '@/hooks/useApi';
import { dateText } from '@/utils/dialog';

export default function ChefReviews() {
  const styles = useStyles();
  const { data, loading, error, reload } = useApi<Review[]>('/chef/reviews', { refetchOnFocus: true });

  return (
    <Screen>
      <Header title="Отзывы" onBack={() => (router.canGoBack() ? router.back() : router.replace(CHEF_HOME))} />
      {loading ? (
        <Loading />
      ) : error ? (
        <ErrorState message={error} onRetry={() => reload()} />
      ) : !data?.length ? (
        <EmptyState icon="star" title="Отзывов пока нет" text="Клиенты могут оценить доставленный заказ в разделе «Заказы»" />
      ) : (
        <ScrollView contentContainerStyle={styles.list}>
          {data.map((r) => (
            <View key={r.id} style={styles.card}>
              <View style={styles.top}>
                <Avatar name={r.userName} size={36} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.name}>{r.userName}</Text>
                  <Text style={styles.date}>{dateText(r.createdAt)}</Text>
                </View>
                <Stars value={r.rating} size={14} />
              </View>
              <Text style={styles.title}>{r.title}</Text>
              {!!r.text && <Text style={styles.text}>{r.text}</Text>}
            </View>
          ))}
        </ScrollView>
      )}
    </Screen>
  );
}

const useStyles = makeStyles((c) => ({
  list: {
    paddingHorizontal: 16,
    paddingBottom: 30,
    gap: 10,
  },
  card: {
    backgroundColor: c.surfaceAlt,
    borderRadius: radius.lg,
    padding: 14,
  },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  name: {
    ...type.bodyStrong,
    color: c.text,
  },
  date: {
    ...type.small,
    color: c.textMuted,
  },
  title: {
    marginTop: 10,
    ...type.bodyStrong,
    color: c.text,
  },
  text: {
    marginTop: 4,
    ...type.caption,
    lineHeight: 19,
    color: c.textMuted,
  },
}));
