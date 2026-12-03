import { useEffect, useState } from 'react';
import { Animated, Platform, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Button from '@/components/Button';
import Icon from '@/components/Icon';
import { Screen } from '@/components/ui';
import { type } from '@/constants/theme';
import { makeStyles, useTheme } from '@/constants/themecontext';

export default function Success() {
  const styles = useStyles();
  const { colors } = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const [scale] = useState(() => new Animated.Value(0.6));

  useEffect(() => {
    Animated.spring(scale, { toValue: 1, friction: 5, useNativeDriver: Platform.OS !== 'web' }).start();
  }, [scale]);

  return (
    <Screen style={{ paddingBottom: insets.bottom + 12 }}>
      <View style={styles.center}>
        <Animated.View style={[styles.circleOuter, { transform: [{ scale }] }]}>
          <View style={styles.circle}>
            <Icon name="check" size={52} color={colors.onPrimary} strokeWidth={3} />
          </View>
        </Animated.View>
        <Text style={styles.title}>Заказ оформлен</Text>
        <Text style={styles.text}>Ресторан уже получил заказ и скоро начнёт готовить. Следите за статусом в реальном времени.</Text>
      </View>
      <View style={styles.actions}>
        <Button title="Отследить заказ" icon="navigation" onPress={() => router.replace({ pathname: '/track/[id]', params: { id } })} />
        <Button title="На главную" variant="secondary" onPress={() => router.replace('/home')} />
      </View>
    </Screen>
  );
}

const useStyles = makeStyles((c) => ({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
  },
  circleOuter: {
    width: 136,
    height: 136,
    borderRadius: 68,
    backgroundColor: c.successSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  circle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: c.success,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    marginTop: 28,
    ...type.h1,
    color: c.text,
  },
  text: {
    marginTop: 10,
    ...type.body,
    lineHeight: 22,
    color: c.textMuted,
    textAlign: 'center',
  },
  actions: {
    paddingHorizontal: 16,
    gap: 10,
  },
}));
