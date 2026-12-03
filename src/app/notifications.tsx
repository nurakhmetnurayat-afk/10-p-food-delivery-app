import { Pressable, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import type { AppNotification } from '@/api/types';
import Icon from '@/components/Icon';
import { EmptyState, ErrorState, Header, Loading, Screen } from '@/components/ui';
import { type } from '@/constants/theme';
import { makeStyles, useTheme } from '@/constants/themecontext';
import { useApi } from '@/hooks/useApi';
import { dateText } from '@/utils/dialog';
import { STATUS_ICONS, statusColors } from '@/utils/status';

export default function Notifications() {
  const styles = useStyles();
  const { colors } = useTheme();
  const { data, loading, error, reload } = useApi<AppNotification[]>('/notifications', { refetchOnFocus: true, pollMs: 10000 });

  return (
    <Screen>
      <Header title="Уведомления" />
      {loading ? (
        <Loading />
      ) : error ? (
        <ErrorState message={error} onRetry={() => reload()} />
      ) : !data?.length ? (
        <EmptyState icon="bell" title="Уведомлений нет" text="Здесь появятся статусы ваших заказов" />
      ) : (
        <ScrollView contentContainerStyle={styles.list}>
          {data.map((n) => {
            const sc = statusColors(colors, n.status);
            return (
              <Pressable key={n.id} style={styles.row} onPress={() => router.push({ pathname: '/track/[id]', params: { id: n.orderId } })}>
                <View style={[styles.icon, { backgroundColor: sc.bg }]}>
                  <Icon name={STATUS_ICONS[n.status]} size={20} color={sc.fg} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.title}>{n.text}</Text>
                  <Text style={styles.text}>{n.title}</Text>
                </View>
                <Text style={styles.time}>{dateText(n.at)}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      )}
    </Screen>
  );
}

const useStyles = makeStyles((c) => ({
  list: {
    paddingHorizontal: 16,
    paddingBottom: 30,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: c.border,
  },
  icon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    ...type.bodyStrong,
    color: c.text,
  },
  text: {
    ...type.caption,
    color: c.textMuted,
    marginTop: 2,
  },
  time: {
    ...type.small,
    color: c.textFaint,
  },
}));
