import { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import type { Category, Ingredient } from '@/api/types';
import { api, errorText } from '@/api/client';
import Button from '@/components/Button';
import Icon from '@/components/Icon';
import Input from '@/components/Input';
import { FoodImage, Header, Screen } from '@/components/ui';
import { radius, type } from '@/constants/theme';
import { makeStyles, useTheme } from '@/constants/themecontext';
import { useApi } from '@/hooks/useApi';
import { notify } from '@/utils/dialog';
import { pickImage } from '@/utils/pickImage';

const INGREDIENTS: Ingredient[] = ['Курица', 'Говядина', 'Баранина', 'Рыба', 'Сыр', 'Томаты', 'Лук', 'Чеснок', 'Перец', 'Грибы', 'Зелень', 'Ягоды'].map(
  (name) => ({ emoji: '', name }),
);

export default function AddDish() {
  const styles = useStyles();
  const { colors } = useTheme();
  const categories = useApi<Category[]>('/categories');
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [category, setCategory] = useState('');
  const [image, setImage] = useState<string | null>(null);
  const [description, setDescription] = useState('');
  const [picked, setPicked] = useState<string[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);

  const toggle = (n: string) => setPicked((p) => (p.includes(n) ? p.filter((x) => x !== n) : [...p, n]));

  const choosePhoto = async () => {
    try {
      setUploading(true);
      const data = await pickImage(800);
      if (data) setImage(data);
    } catch (e) {
      notify('Не удалось открыть фото', errorText(e));
    } finally {
      setUploading(false);
    }
  };

  const save = async () => {
    setError('');
    setLoading(true);
    try {
      await api.post('/chef/dishes', {
        name,
        price: Number(price.replace(/\D/g, '')),
        category,
        image,
        description,
        ingredients: INGREDIENTS.filter((i) => picked.includes(i.name)),
      });
      notify('Готово', `«${name}» уже в меню — клиенты его видят`);
      router.back();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen>
      <Header title="Новое блюдо" />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Pressable style={styles.photo} onPress={choosePhoto} accessibilityLabel="Выбрать фото блюда">
            {image ? (
              <FoodImage uri={image} style={styles.photoImage} />
            ) : (
              <View style={styles.photoEmpty}>
                {uploading ? <ActivityIndicator color={colors.primary} /> : <Icon name="image-plus" size={32} color={colors.textMuted} />}
                <Text style={styles.photoText}>Добавить фото</Text>
              </View>
            )}
          </Pressable>

          <Input label="Название" value={name} onChangeText={setName} placeholder="Например, Бешбармак" />
          <Input label="Цена, ₸" value={price} onChangeText={(v) => setPrice(v.replace(/\D/g, ''))} placeholder="2500" keyboardType="number-pad" />

          <Text style={styles.label}>Категория</Text>
          <View style={styles.wrap}>
            {categories.data?.map((c) => (
              <Pressable key={c.id} style={[styles.chip, category === c.id && styles.chipActive]} onPress={() => setCategory(c.id)}>
                <Text style={[styles.chipText, category === c.id && styles.chipTextActive]}>{c.name}</Text>
              </Pressable>
            ))}
          </View>

          <Text style={[styles.label, { marginTop: 18 }]}>Состав</Text>
          <View style={styles.wrap}>
            {INGREDIENTS.map((i) => (
              <Pressable key={i.name} style={[styles.chip, picked.includes(i.name) && styles.chipActive]} onPress={() => toggle(i.name)}>
                <Text style={[styles.chipText, picked.includes(i.name) && styles.chipTextActive]}>{i.name}</Text>
              </Pressable>
            ))}
          </View>

          <Text style={[styles.label, { marginTop: 18 }]}>Описание</Text>
          <TextInput
            style={styles.textarea}
            value={description}
            onChangeText={setDescription}
            placeholder="Пара слов о блюде"
            placeholderTextColor={colors.textFaint}
            multiline
          />
          {!!error && <Text style={styles.error}>{error}</Text>}
          <Button title="Добавить в меню" onPress={save} loading={loading} style={{ marginTop: 20 }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const useStyles = makeStyles((c) => ({
  content: {
    paddingHorizontal: 16,
    paddingBottom: 30,
  },
  photo: {
    height: 180,
    borderRadius: radius.lg,
    overflow: 'hidden',
    marginBottom: 18,
  },
  photoImage: {
    width: '100%',
    height: '100%',
  },
  photoEmpty: {
    flex: 1,
    backgroundColor: c.surfaceAlt,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: c.border,
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  photoText: {
    ...type.bodyStrong,
    color: c.textMuted,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: c.textMuted,
    marginBottom: 8,
  },
  wrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    borderRadius: 999,
    backgroundColor: c.surfaceAlt,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  chipActive: {
    backgroundColor: c.text,
  },
  chipText: {
    fontSize: 14,
    fontWeight: '600',
    color: c.text,
  },
  chipTextActive: {
    color: c.bg,
  },
  textarea: {
    minHeight: 96,
    borderRadius: radius.md,
    backgroundColor: c.surfaceAlt,
    padding: 16,
    fontSize: 15,
    color: c.text,
    textAlignVertical: 'top',
  },
  error: {
    color: c.error,
    textAlign: 'center',
    marginTop: 14,
  },
}));
