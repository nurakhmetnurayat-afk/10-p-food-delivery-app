import { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, ScrollViewInstance, Text, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Message, Order } from '@/api/types';
import { api, errorText } from '@/api/client';
import Avatar from '@/components/Avatar';
import Icon from '@/components/Icon';
import { IconButton, Screen } from '@/components/ui';
import { radius, type } from '@/constants/theme';
import { makeStyles, useTheme } from '@/constants/themecontext';
import { useApi } from '@/hooks/useApi';
import { notify, timeText } from '@/utils/dialog';

export default function Chat() {
  const styles = useStyles();
  const { colors } = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const order = useApi<Order>(`/orders/${id}`);
  const messages = useApi<Message[]>(`/orders/${id}/messages`, { pollMs: 2000 });
  const [text, setText] = useState('');
  const scroll = useRef<ScrollViewInstance>(null);

  const count = messages.data?.length ?? 0;
  useEffect(() => {
    setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 50);
  }, [count]);

  const send = async () => {
    const value = text.trim();
    if (!value) return;
    setText('');
    try {
      const saved = await api.post<Message>(`/orders/${id}/messages`, { text: value });
      messages.setData((list) => [...(list ?? []), saved]);
    } catch (e) {
      setText(value);
      notify('Не отправлено', errorText(e));
    }
  };

  const courier = order.data?.courier;

  return (
    <Screen>
      <View style={styles.header}>
        <IconButton icon="back" onPress={() => router.back()} label="Назад" />
        <Avatar name={courier?.name ?? 'Курьер'} size={40} />
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>{courier?.name ?? 'Курьер'}</Text>
          <Text style={styles.subtitle}>Курьер · заказ №{order.data?.number ?? ''}</Text>
        </View>
        <IconButton icon="phone" variant="plain" onPress={() => router.push({ pathname: '/call/[id]', params: { id } })} label="Позвонить" />
      </View>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView ref={scroll} contentContainerStyle={styles.list}>
          {count === 0 && <Text style={styles.empty}>Напишите курьеру — он ответит прямо здесь</Text>}
          {messages.data?.map((m) => {
            const mine = m.from === 'me';
            return (
              <View key={m.id} style={[styles.bubble, mine ? styles.bubbleMine : styles.bubbleTheirs]}>
                <Text style={[styles.bubbleText, mine && { color: colors.onPrimary }]}>{m.text}</Text>
                <Text style={[styles.time, mine && { color: 'rgba(255,255,255,0.75)' }]}>{timeText(m.createdAt)}</Text>
              </View>
            );
          })}
        </ScrollView>
        <View style={[styles.inputBar, { paddingBottom: insets.bottom + 10 }]}>
          <TextInput
            style={styles.input}
            value={text}
            onChangeText={setText}
            placeholder="Сообщение"
            placeholderTextColor={colors.textFaint}
            onSubmitEditing={send}
            returnKeyType="send"
          />
          <Pressable onPress={send} hitSlop={8} accessibilityLabel="Отправить" style={[styles.send, !text.trim() && { opacity: 0.4 }]} disabled={!text.trim()}>
            <Icon name="send" size={18} color={colors.onPrimary} />
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const useStyles = makeStyles((c) => ({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: c.border,
  },
  title: {
    ...type.bodyStrong,
    color: c.text,
  },
  subtitle: {
    ...type.small,
    color: c.textMuted,
  },
  list: {
    padding: 16,
    gap: 8,
  },
  empty: {
    textAlign: 'center',
    color: c.textMuted,
    marginTop: 40,
  },
  bubble: {
    maxWidth: '78%',
    paddingHorizontal: 14,
    paddingTop: 9,
    paddingBottom: 6,
    borderRadius: 18,
  },
  bubbleMine: {
    alignSelf: 'flex-end',
    backgroundColor: c.primary,
    borderBottomRightRadius: 6,
  },
  bubbleTheirs: {
    alignSelf: 'flex-start',
    backgroundColor: c.surfaceAlt,
    borderBottomLeftRadius: 6,
  },
  bubbleText: {
    fontSize: 15,
    lineHeight: 20,
    color: c.text,
  },
  time: {
    marginTop: 2,
    fontSize: 11,
    color: c.textFaint,
    alignSelf: 'flex-end',
  },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: c.border,
  },
  input: {
    flex: 1,
    height: 46,
    borderRadius: radius.lg,
    backgroundColor: c.surfaceAlt,
    paddingHorizontal: 16,
    fontSize: 15,
    color: c.text,
  },
  send: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: c.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
}));
