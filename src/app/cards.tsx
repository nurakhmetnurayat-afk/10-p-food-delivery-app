import { ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Card } from '@/api/types';
import { api, errorText } from '@/api/client';
import Button from '@/components/Button';
import Icon from '@/components/Icon';
import { EmptyState, ErrorState, Header, IconButton, Loading, Screen } from '@/components/ui';
import { radius, type } from '@/constants/theme';
import { makeStyles, useTheme } from '@/constants/themecontext';
import { useApi } from '@/hooks/useApi';
import { confirm, notify } from '@/utils/dialog';

export default function Cards() {
  const styles = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { data, loading, error, reload } = useApi<Card[]>('/cards', { refetchOnFocus: true });

  const remove = async (c: Card) => {
    if (!(await confirm('Удалить карту?', `${c.brand} •• ${c.last4}`, 'Удалить'))) return;
    try {
      await api.delete(`/cards/${c.id}`);
      reload(true);
    } catch (e) {
      notify('Ошибка', errorText(e));
    }
  };

  return (
    <Screen>
      <Header title="Способы оплаты" />
      {loading ? (
        <Loading />
      ) : error ? (
        <ErrorState message={error} onRetry={() => reload()} />
      ) : !data?.length ? (
        <EmptyState icon="card" title="Карт пока нет" text="Можно платить наличными курьеру или добавить карту" />
      ) : (
        <ScrollView contentContainerStyle={styles.list}>
          {data.map((c) => (
            <View key={c.id} style={styles.row}>
              <View style={styles.icon}>
                <Icon name="card" size={22} color={colors.text} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.title}>
                  {c.brand} •• {c.last4}
                </Text>
                <Text style={styles.meta}>
                  {c.holder} · до {c.exp}
                </Text>
              </View>
              <IconButton icon="trash" variant="plain" size={38} onPress={() => remove(c)} label="Удалить карту" />
            </View>
          ))}
        </ScrollView>
      )}
      <View style={{ paddingHorizontal: 16, paddingBottom: insets.bottom + 12 }}>
        <Button title="Добавить карту" icon="plus" onPress={() => router.push('/add-card')} />
      </View>
    </Screen>
  );
}

const useStyles = makeStyles((c) => ({
  list: {
    paddingHorizontal: 16,
    paddingBottom: 20,
    gap: 10,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: c.surfaceAlt,
    borderRadius: radius.lg,
    paddingVertical: 12,
    paddingLeft: 12,
    paddingRight: 4,
  },
  icon: {
    width: 44,
    height: 44,
    borderRadius: radius.sm,
    backgroundColor: c.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    ...type.bodyStrong,
    color: c.text,
  },
  meta: {
    marginTop: 2,
    ...type.caption,
    color: c.textMuted,
  },
}));
