import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import type { Href } from 'expo-router';
import { errorText } from '@/api/client';
import Avatar from '@/components/Avatar';
import Icon from '@/components/Icon';
import type { IconName } from '@/components/Icon';
import { useTabScreenPadding } from '@/components/TabBar';
import { EmptyState, Group, ListRow, Screen } from '@/components/ui';
import { useAuth } from '@/constants/authcontext';
import { radius, type } from '@/constants/theme';
import { makeStyles, useTheme } from '@/constants/themecontext';
import type { ThemeMode } from '@/constants/themecontext';
import { confirm, notify } from '@/utils/dialog';
import { pickImage } from '@/utils/pickImage';

type Item = { icon: IconName; label: string; href: Href };

const ACCOUNT: Item[] = [
  { icon: 'user', label: 'Личные данные', href: '/edit-profile' },
  { icon: 'pin', label: 'Адреса доставки', href: '/addresses' },
  { icon: 'card', label: 'Способы оплаты', href: '/cards' },
];

const MORE: Item[] = [
  { icon: 'heart', label: 'Избранное', href: '/favorites' },
  { icon: 'bell', label: 'Уведомления', href: '/notifications' },
  { icon: 'help', label: 'Вопросы и ответы', href: '/faq' },
];

const MODES: { id: ThemeMode; label: string; icon: IconName }[] = [
  { id: 'system', label: 'Авто', icon: 'system' },
  { id: 'light', label: 'Светлая', icon: 'sun' },
  { id: 'dark', label: 'Тёмная', icon: 'moon' },
];

export default function Profile() {
  const styles = useStyles();
  const { colors, mode, setMode } = useTheme();
  const bottom = useTabScreenPadding();
  const { user, logout, setAvatar } = useAuth();
  const [uploading, setUploading] = useState(false);

  const changeAvatar = async () => {
    try {
      const image = await pickImage(320, true);
      if (!image) return;
      setUploading(true);
      await setAvatar(image);
    } catch (e) {
      notify('Не удалось загрузить фото', errorText(e));
    } finally {
      setUploading(false);
    }
  };

  const removeAvatar = async () => {
    if (!(await confirm('Удалить фото?', 'Вместо фото будут показаны инициалы.', 'Удалить'))) return;
    try {
      await setAvatar(null);
    } catch (e) {
      notify('Ошибка', errorText(e));
    }
  };

  const exit = async () => {
    if (!(await confirm('Выйти из аккаунта?', 'Корзина сохранится до закрытия приложения.', 'Выйти'))) return;
    await logout();
    router.replace('/login');
  };

  const Appearance = (
    <Group title="Оформление">
      <View style={styles.modes}>
        {MODES.map((m) => (
          <Pressable key={m.id} style={[styles.mode, mode === m.id && styles.modeActive]} onPress={() => setMode(m.id)}>
            <Icon name={m.icon} size={20} color={mode === m.id ? colors.primary : colors.textMuted} />
            <Text style={[styles.modeText, mode === m.id && styles.modeTextActive]}>{m.label}</Text>
          </Pressable>
        ))}
      </View>
    </Group>
  );

  if (!user) {
    return (
      <Screen>
        <Text style={styles.title}>Профиль</Text>
        <ScrollView contentContainerStyle={[styles.content, { paddingBottom: bottom }]}>
          <EmptyState icon="user" title="Вы не вошли" text="Войдите, чтобы видеть заказы, адреса и избранное" action="Войти" onAction={() => router.push('/login')} />
          {Appearance}
        </ScrollView>
      </Screen>
    );
  }

  return (
    <Screen>
      <Text style={styles.title}>Профиль</Text>
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: bottom }]}>
        <View style={styles.user}>
          <Pressable onPress={changeAvatar} accessibilityLabel="Сменить фото профиля">
            <Avatar name={user.name} uri={user.avatar} size={84} />
            <View style={styles.camera}>
              {uploading ? <ActivityIndicator size="small" color={colors.onPrimary} /> : <Icon name="camera" size={15} color={colors.onPrimary} />}
            </View>
          </Pressable>
          <View style={{ flex: 1 }}>
            <Text style={styles.name}>{user.name}</Text>
            <Text style={styles.email}>{user.phone || user.email}</Text>
            {!!user.avatar && (
              <Pressable onPress={removeAvatar} hitSlop={6}>
                <Text style={styles.removePhoto}>Удалить фото</Text>
              </Pressable>
            )}
          </View>
        </View>

        <Group title="Аккаунт">
          {ACCOUNT.map((i) => (
            <ListRow key={i.label} icon={i.icon} label={i.label} onPress={() => router.push(i.href)} />
          ))}
        </Group>
        <Group title="Ещё">
          {MORE.map((i) => (
            <ListRow key={i.label} icon={i.icon} label={i.label} onPress={() => router.push(i.href)} />
          ))}
        </Group>
        {Appearance}
        <Group>
          <ListRow icon="logout" label="Выйти" danger onPress={exit} />
        </Group>
      </ScrollView>
    </Screen>
  );
}

const useStyles = makeStyles((c) => ({
  title: {
    ...type.h1,
    color: c.text,
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  content: {
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  user: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    marginBottom: 24,
  },
  camera: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: c.primary,
    borderWidth: 3,
    borderColor: c.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: {
    ...type.h2,
    color: c.text,
  },
  email: {
    marginTop: 3,
    ...type.caption,
    color: c.textMuted,
  },
  removePhoto: {
    marginTop: 6,
    fontSize: 13,
    fontWeight: '600',
    color: c.error,
  },
  modes: {
    flexDirection: 'row',
    padding: 6,
    gap: 6,
  },
  mode: {
    flex: 1,
    height: 64,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  modeActive: {
    backgroundColor: c.surface,
    borderColor: c.primary,
  },
  modeText: {
    fontSize: 13,
    fontWeight: '600',
    color: c.textMuted,
  },
  modeTextActive: {
    color: c.text,
  },
}));
