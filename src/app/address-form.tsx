import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Address } from '@/api/types';
import { api, errorText } from '@/api/client';
import Button from '@/components/Button';
import CityMap from '@/components/CityMap';
import Icon from '@/components/Icon';
import Input from '@/components/Input';
import { IconButton } from '@/components/ui';
import { useAuth } from '@/constants/authcontext';
import { useCart } from '@/constants/cartcontext';
import { radius, type } from '@/constants/theme';
import { makeStyles, useTheme } from '@/constants/themecontext';
import { fullAddress, LABELS } from '@/utils/address';

export default function AddressForm() {
  const styles = useStyles();
  const { colors } = useTheme();
  const { id, first } = useLocalSearchParams<{ id?: string; first?: string }>();
  const insets = useSafeAreaInsets();
  const { user, updateProfile } = useAuth();
  const { setAddress } = useCart();
  const [street, setStreet] = useState('');
  const [apartment, setApartment] = useState('');
  const [comment, setComment] = useState('');
  const [label, setLabel] = useState<Address['label']>('home');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!id) return;
    api
      .get<Address[]>('/addresses')
      .then((list) => {
        const a = list.find((x) => x.id === id);
        if (!a) return;
        setStreet(a.street);
        setApartment(a.apartment);
        setComment(a.comment);
        setLabel(a.label);
      })
      .catch((e) => setError(errorText(e)));
  }, [id]);

  const save = async () => {
    setError('');
    if (!street.trim()) return setError('Укажите улицу и дом');
    setLoading(true);
    try {
      const body = { street, apartment, comment, label };
      const saved = id ? await api.patch<Address>(`/addresses/${id}`, body) : await api.post<Address>('/addresses', body);
      setAddress(fullAddress(saved));
      if (user && !user.address) await updateProfile({ address: saved.street });
      if (first || !router.canGoBack()) router.replace('/home');
      else router.back();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.root}>
      <CityMap progress={0} height={240 + insets.top} pinOnly />
      <View style={[styles.back, { top: insets.top + 10 }]}>
        <IconButton icon="back" variant="overlay" onPress={() => (router.canGoBack() ? router.back() : router.replace('/home'))} label="Назад" />
      </View>
      <KeyboardAvoidingView style={styles.sheet} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Text style={styles.title}>{id ? 'Изменить адрес' : 'Новый адрес'}</Text>
          <Input label="Улица и дом" value={street} onChangeText={setStreet} placeholder="пр. Абая, 44" />
          <Input label="Квартира или офис" value={apartment} onChangeText={setApartment} placeholder="12" />
          <Input label="Комментарий курьеру" value={comment} onChangeText={setComment} placeholder="Подъезд 2, домофон 12" />
          <Text style={styles.label}>Как назвать</Text>
          <View style={styles.labels}>
            {(Object.keys(LABELS) as Address['label'][]).map((key) => {
              const active = label === key;
              return (
                <Pressable key={key} style={[styles.tag, active && styles.tagActive]} onPress={() => setLabel(key)}>
                  <Icon name={LABELS[key].icon} size={16} color={active ? colors.bg : colors.text} />
                  <Text style={[styles.tagText, active && styles.tagTextActive]}>{LABELS[key].title}</Text>
                </Pressable>
              );
            })}
          </View>
          {!!error && <Text style={styles.error}>{error}</Text>}
        </ScrollView>
        <View style={{ paddingHorizontal: 16, paddingBottom: insets.bottom + 12, paddingTop: 8 }}>
          <Button title="Сохранить адрес" onPress={save} loading={loading} />
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  root: {
    flex: 1,
    backgroundColor: c.bg,
  },
  back: {
    position: 'absolute',
    left: 16,
  },
  sheet: {
    flex: 1,
    marginTop: -24,
    backgroundColor: c.bg,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
  },
  content: {
    paddingHorizontal: 16,
    paddingTop: 22,
  },
  title: {
    ...type.h1,
    color: c.text,
    marginBottom: 18,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: c.textMuted,
    marginBottom: 8,
  },
  labels: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
  },
  tag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    height: 40,
    borderRadius: 20,
    backgroundColor: c.surfaceAlt,
  },
  tagActive: {
    backgroundColor: c.text,
  },
  tagText: {
    fontSize: 14,
    fontWeight: '600',
    color: c.text,
  },
  tagTextActive: {
    color: c.bg,
  },
  error: {
    color: c.error,
    textAlign: 'center',
    marginTop: 14,
  },
}));
