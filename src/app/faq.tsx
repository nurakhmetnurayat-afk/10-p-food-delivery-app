import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import type { FaqItem } from '@/api/types';
import Icon from '@/components/Icon';
import { ErrorState, Header, Loading, Screen } from '@/components/ui';
import { radius, type } from '@/constants/theme';
import { makeStyles, useTheme } from '@/constants/themecontext';
import { useApi } from '@/hooks/useApi';

export default function Faq() {
  const styles = useStyles();
  const { colors } = useTheme();
  const { data, loading, error, reload } = useApi<FaqItem[]>('/faq');
  const [open, setOpen] = useState<number | null>(0);

  return (
    <Screen>
      <Header title="Вопросы и ответы" />
      {loading ? (
        <Loading />
      ) : error ? (
        <ErrorState message={error} onRetry={() => reload()} />
      ) : (
        <ScrollView contentContainerStyle={styles.list}>
          {data?.map((item, i) => (
            <Pressable key={item.q} style={styles.item} onPress={() => setOpen(open === i ? null : i)}>
              <View style={styles.row}>
                <Text style={styles.q}>{item.q}</Text>
                <Icon name={open === i ? 'minus' : 'plus'} size={20} color={colors.textMuted} />
              </View>
              {open === i && <Text style={styles.a}>{item.a}</Text>}
            </Pressable>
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
  item: {
    backgroundColor: c.surfaceAlt,
    borderRadius: radius.lg,
    padding: 16,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  q: {
    flex: 1,
    ...type.bodyStrong,
    color: c.text,
  },
  a: {
    marginTop: 10,
    ...type.body,
    lineHeight: 21,
    color: c.textMuted,
  },
}));
