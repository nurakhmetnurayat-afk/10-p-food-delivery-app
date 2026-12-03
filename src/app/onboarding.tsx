import { useRef, useState } from 'react';
import { FlatList, NativeScrollEvent, NativeSyntheticEvent, Text, useWindowDimensions, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Button from '@/components/Button';
import Dots from '@/components/Dots';
import SlideArt from '@/components/SlideArt';
import { Screen } from '@/components/ui';
import { slides } from '@/constants/onboarding';
import type { Slide } from '@/constants/onboarding';
import { type } from '@/constants/theme';
import { makeStyles } from '@/constants/themecontext';

export default function Onboarding() {
  const styles = useStyles();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const list = useRef<FlatList<Slide>>(null);
  const [index, setIndex] = useState(0);
  const last = index === slides.length - 1;

  const goTo = (i: number) => {
    list.current?.scrollToIndex({ index: i, animated: true });
    setIndex(i);
  };

  const onScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    setIndex(Math.round(e.nativeEvent.contentOffset.x / width));
  };

  const finish = () => router.replace('/login');

  return (
    <Screen style={{ paddingBottom: insets.bottom + 12 }}>
      <View style={styles.skipRow}>
        {!last && <Button title="Пропустить" variant="ghost" onPress={finish} style={styles.skip} />}
      </View>
      <FlatList
        ref={list}
        data={slides}
        keyExtractor={(s) => s.key}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={onScrollEnd}
        getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
        renderItem={({ item }) => (
          <View style={[styles.slide, { width }]}>
            <SlideArt hero={item.hero} side={item.side} badge={item.badge} />
            <Text style={styles.title}>{item.title}</Text>
            <Text style={styles.text}>{item.text}</Text>
          </View>
        )}
      />
      <Dots count={slides.length} active={index} onSelect={goTo} />
      <View style={styles.actions}>
        <Button title={last ? 'Начать' : 'Далее'} onPress={() => (last ? finish() : goTo(index + 1))} />
      </View>
    </Screen>
  );
}

const useStyles = makeStyles((c) => ({
  skipRow: {
    height: 52,
    alignItems: 'flex-end',
    paddingHorizontal: 8,
  },
  skip: {
    paddingHorizontal: 12,
  },
  slide: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
  },
  title: {
    marginTop: 36,
    ...type.h1,
    color: c.text,
    textAlign: 'center',
  },
  text: {
    marginTop: 12,
    ...type.body,
    lineHeight: 22,
    color: c.textMuted,
    textAlign: 'center',
  },
  actions: {
    paddingHorizontal: 20,
    marginTop: 28,
  },
}));
