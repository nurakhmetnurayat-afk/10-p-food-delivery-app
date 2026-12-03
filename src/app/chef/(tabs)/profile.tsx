import { useState } from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import type { ChefDashboard, Withdrawal } from '@/api/types';
import { api, errorText } from '@/api/client';
import Avatar from '@/components/Avatar';
import Button from '@/components/Button';
import Icon from '@/components/Icon';
import type { IconName } from '@/components/Icon';
import { Group, ListRow, Loading, Screen } from '@/components/ui';
import { useAuth } from '@/constants/authcontext';
import { money, radius, type } from '@/constants/theme';
import { makeStyles, useTheme } from '@/constants/themecontext';
import type { ThemeMode } from '@/constants/themecontext';
import { useApi } from '@/hooks/useApi';
import { confirm, dateText, notify } from '@/utils/dialog';

const MODES: { id: ThemeMode; label: string; icon: IconName }[] = [
  { id: 'system', label: 'Авто', icon: 'system' },
  { id: 'light', label: 'Светлая', icon: 'sun' },
  { id: 'dark', label: 'Тёмная', icon: 'moon' },
];

export default function ChefProfile() {
  const styles = useStyles();
  const { colors, mode, setMode } = useTheme();
  const { user, logout } = useAuth();
  const dashboard = useApi<ChefDashboard>('/chef/dashboard', { refetchOnFocus: true });
  const history = useApi<Withdrawal[]>('/chef/withdrawals', { refetchOnFocus: true });
  const [done, setDone] = useState<number | null>(null);
  const [showHistory, setShowHistory] = useState(false);

  const withdraw = async () => {
    try {
      const res = await api.post<{ amount: number }>('/chef/withdraw');
      setDone(res.amount);
      dashboard.reload(true);
      history.reload(true);
    } catch (e) {
      notify('Вывод недоступен', errorText(e));
    }
  };

  const exit = async () => {
    if (!(await confirm('Выйти?', 'Вы выйдете из кабинета ресторана.', 'Выйти'))) return;
    await logout();
    router.replace('/login');
  };

  if (dashboard.loading) return <Loading />;
  const d = dashboard.data;

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.user}>
          <Avatar name={user?.name ?? 'Ресторан'} uri={user?.avatar} size={56} />
          <View style={{ flex: 1 }}>
            <Text style={styles.name}>{d?.restaurant.name ?? 'Ресторан'}</Text>
            <Text style={styles.email}>{user?.email}</Text>
          </View>
        </View>

        <View style={styles.balanceCard}>
          <Text style={styles.balanceLabel}>Доступно к выводу</Text>
          <Text style={styles.balance}>{money(d?.balance ?? 0)}</Text>
          <Text style={styles.balanceHint}>Заработано всего {money(d?.earned ?? 0)} · 85% от суммы блюд</Text>
          <Button title="Вывести деньги" icon="wallet" onPress={withdraw} style={styles.withdraw} />
        </View>

        <Group title="Ресторан">
          <ListRow icon="star" label="Отзывы клиентов" onPress={() => router.push('/chef/reviews')} />
          <ListRow icon="history" label="История выводов" value={String(history.data?.length ?? 0)} onPress={() => setShowHistory((v) => !v)} />
          {showHistory &&
            history.data?.map((w) => (
              <View key={w.id} style={styles.historyRow}>
                <Text style={styles.historyText}>{dateText(w.at)}</Text>
                <Text style={styles.historyAmount}>{money(w.amount)}</Text>
              </View>
            ))}
          <ListRow icon="user" label="Личные данные" onPress={() => router.push('/edit-profile')} />
        </Group>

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

        <Group>
          <ListRow icon="logout" label="Выйти" danger onPress={exit} />
        </Group>
        <Text style={styles.note}>Учебный проект: деньги не переводятся.</Text>
      </ScrollView>

      <Modal visible={done !== null} transparent animationType="fade" onRequestClose={() => setDone(null)}>
        <View style={styles.overlay}>
          <View style={styles.modal}>
            <View style={styles.check}>
              <Icon name="check" size={40} color={colors.onPrimary} strokeWidth={3} />
            </View>
            <Text style={styles.modalTitle}>Вывод оформлен</Text>
            <Text style={styles.modalText}>{money(done ?? 0)} будут отправлены на счёт ресторана</Text>
            <Button title="Хорошо" onPress={() => setDone(null)} style={{ alignSelf: 'stretch', marginTop: 20 }} />
          </View>
        </View>
      </Modal>
    </Screen>
  );
}

const useStyles = makeStyles((c) => ({
  content: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 30,
  },
  user: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginBottom: 18,
  },
  name: {
    ...type.h2,
    color: c.text,
  },
  email: {
    ...type.caption,
    color: c.textMuted,
    marginTop: 2,
  },
  balanceCard: {
    backgroundColor: c.brandDark,
    borderRadius: radius.lg,
    padding: 18,
    marginBottom: 18,
  },
  balanceLabel: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 13,
  },
  balance: {
    marginTop: 4,
    color: '#FFFFFF',
    fontSize: 32,
    fontWeight: '800',
  },
  balanceHint: {
    marginTop: 4,
    color: 'rgba(255,255,255,0.6)',
    fontSize: 12,
  },
  withdraw: {
    marginTop: 16,
    height: 46,
  },
  historyRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingLeft: 64,
    paddingRight: 16,
    paddingVertical: 6,
  },
  historyText: {
    ...type.caption,
    color: c.textMuted,
  },
  historyAmount: {
    ...type.caption,
    fontWeight: '700',
    color: c.text,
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
  note: {
    color: c.textFaint,
    fontSize: 12,
    textAlign: 'center',
  },
  overlay: {
    flex: 1,
    backgroundColor: c.overlay,
    justifyContent: 'center',
    padding: 28,
  },
  modal: {
    backgroundColor: c.surface,
    borderRadius: radius.xl,
    padding: 24,
    alignItems: 'center',
  },
  check: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: c.success,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalTitle: {
    marginTop: 18,
    ...type.h2,
    color: c.text,
  },
  modalText: {
    marginTop: 8,
    color: c.textMuted,
    textAlign: 'center',
  },
}));
