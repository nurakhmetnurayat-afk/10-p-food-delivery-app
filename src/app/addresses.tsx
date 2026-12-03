import { Pressable, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Address } from '@/api/types';
import { api, errorText } from '@/api/client';
import Button from '@/components/Button';
import Icon from '@/components/Icon';
import { EmptyState, ErrorState, Header, IconButton, Loading, Screen } from '@/components/ui';
import { useCart } from '@/constants/cartcontext';
import { radius, type } from '@/constants/theme';
import { makeStyles, useTheme } from '@/constants/themecontext';
import { useApi } from '@/hooks/useApi';
import { fullAddress, LABELS } from '@/utils/address';
import { confirm, notify } from '@/utils/dialog';

export default function Addresses() {
  const styles = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { address: current, setAddress } = useCart();
  const { data, loading, error, reload } = useApi<Address[]>('/addresses', { refetchOnFocus: true });

  const choose = (a: Address) => {
    setAddress(fullAddress(a));
    if (router.canGoBack()) router.back();
    else router.replace('/home');
  };

  const remove = async (a: Address) => {
    if (!(await confirm('Удалить адрес?', fullAddress(a), 'Удалить'))) return;
    try {
      await api.delete(`/addresses/${a.id}`);
      reload(true);
    } catch (e) {
      notify('Ошибка', errorText(e));
    }
  };

  return (
    <Screen>
      <Header title="Адреса доставки" />
      {loading ? (
        <Loading />
      ) : error ? (
        <ErrorState message={error} onRetry={() => reload()} />
      ) : !data?.length ? (
        <EmptyState icon="pin" title="Адресов пока нет" text="Добавьте адрес, чтобы курьер знал, куда ехать" />
      ) : (
        <ScrollView contentContainerStyle={styles.list}>
          {data.map((a) => {
            const label = LABELS[a.label];
            const selected = current === fullAddress(a);
            return (
              <Pressable key={a.id} style={[styles.card, selected && styles.cardSelected]} onPress={() => choose(a)}>
                <View style={[styles.icon, selected && { backgroundColor: colors.primarySoft }]}>
                  <Icon name={label.icon} size={20} color={selected ? colors.primary : colors.text} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.street}>{fullAddress(a)}</Text>
                  <Text style={styles.meta}>
                    {label.title}
                    {a.comment ? ` · ${a.comment}` : ''}
                  </Text>
                </View>
                <IconButton icon="edit" variant="plain" size={36} onPress={() => router.push({ pathname: '/address-form', params: { id: a.id } })} label="Изменить" />
                <IconButton icon="trash" variant="plain" size={36} onPress={() => remove(a)} label="Удалить" />
              </Pressable>
            );
          })}
        </ScrollView>
      )}
      <View style={{ paddingHorizontal: 16, paddingBottom: insets.bottom + 12 }}>
        <Button title="Добавить адрес" icon="plus" onPress={() => router.push('/address-form')} />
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
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: c.surfaceAlt,
    borderRadius: radius.lg,
    paddingVertical: 12,
    paddingLeft: 12,
    paddingRight: 4,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  cardSelected: {
    borderColor: c.primary,
    backgroundColor: c.surface,
  },
  icon: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: c.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  street: {
    ...type.bodyStrong,
    color: c.text,
  },
  meta: {
    marginTop: 2,
    ...type.caption,
    color: c.textMuted,
  },
}));
