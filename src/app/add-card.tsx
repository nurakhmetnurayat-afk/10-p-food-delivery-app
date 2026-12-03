import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { api, errorText } from '@/api/client';
import Button from '@/components/Button';
import Icon from '@/components/Icon';
import Input from '@/components/Input';
import { Header, Screen } from '@/components/ui';
import { radius, type } from '@/constants/theme';
import { makeStyles, useTheme } from '@/constants/themecontext';

const groups = (v: string) =>
  v
    .replace(/\D/g, '')
    .slice(0, 16)
    .replace(/(\d{4})(?=\d)/g, '$1 ');

const expiry = (v: string) => {
  const d = v.replace(/\D/g, '').slice(0, 4);
  return d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d;
};

export default function AddCard() {
  const styles = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [holder, setHolder] = useState('');
  const [number, setNumber] = useState('');
  const [exp, setExp] = useState('');
  const [cvc, setCvc] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    setError('');
    setLoading(true);
    try {
      await api.post('/cards', { holder, number, exp, cvc });
      router.back();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen>
      <Header title="Новая карта" />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.preview}>
            <Icon name="card" size={26} color="#FFFFFF" />
            <Text style={styles.previewNumber}>{number || '0000 0000 0000 0000'}</Text>
            <View style={styles.previewRow}>
              <Text style={styles.previewText}>{holder.toUpperCase() || 'ИМЯ ВЛАДЕЛЬЦА'}</Text>
              <Text style={styles.previewText}>{exp || 'ММ/ГГ'}</Text>
            </View>
          </View>
          <Input label="Номер карты" placeholder="0000 0000 0000 0000" keyboardType="number-pad" value={number} onChangeText={(v) => setNumber(groups(v))} />
          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Input label="Срок действия" placeholder="ММ/ГГ" keyboardType="number-pad" value={exp} onChangeText={(v) => setExp(expiry(v))} />
            </View>
            <View style={{ flex: 1 }}>
              <Input label="CVC" placeholder="•••" keyboardType="number-pad" password value={cvc} onChangeText={(v) => setCvc(v.replace(/\D/g, '').slice(0, 3))} />
            </View>
          </View>
          <Input label="Имя на карте" placeholder="ALIYA KASYMOVA" autoCapitalize="characters" value={holder} onChangeText={setHolder} />
          {!!error && <Text style={styles.error}>{error}</Text>}
          <View style={styles.note}>
            <Icon name="info" size={18} color={colors.textMuted} />
            <Text style={styles.noteText}>
              Демо-режим: номер проверяется по алгоритму Луна, сохраняются только последние 4 цифры. Тестовая карта: 4242 4242 4242 4242.
            </Text>
          </View>
        </ScrollView>
        <View style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}>
          <Button title="Сохранить карту" onPress={submit} loading={loading} />
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const useStyles = makeStyles((c) => ({
  content: {
    paddingHorizontal: 16,
    paddingBottom: 20,
  },
  preview: {
    height: 180,
    borderRadius: radius.lg,
    backgroundColor: c.brandDark,
    padding: 20,
    justifyContent: 'space-between',
    marginBottom: 22,
  },
  previewNumber: {
    color: '#FFFFFF',
    fontSize: 20,
    letterSpacing: 2,
    fontWeight: '600',
  },
  previewRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  previewText: {
    color: 'rgba(255,255,255,0.75)',
    fontSize: 13,
    fontWeight: '600',
  },
  row: {
    flexDirection: 'row',
    gap: 12,
  },
  error: {
    color: c.error,
    textAlign: 'center',
    marginBottom: 10,
  },
  note: {
    flexDirection: 'row',
    gap: 8,
    backgroundColor: c.surfaceAlt,
    borderRadius: radius.md,
    padding: 12,
  },
  noteText: {
    flex: 1,
    ...type.caption,
    lineHeight: 18,
    color: c.textMuted,
  },
  footer: {
    paddingHorizontal: 16,
    paddingTop: 10,
  },
}));
