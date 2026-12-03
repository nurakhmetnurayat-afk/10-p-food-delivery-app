import { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { errorText } from '@/api/client';
import Avatar from '@/components/Avatar';
import Button from '@/components/Button';
import Input from '@/components/Input';
import { Header, Screen } from '@/components/ui';
import { useAuth } from '@/constants/authcontext';
import { radius } from '@/constants/theme';
import { makeStyles, useTheme } from '@/constants/themecontext';
import { notify } from '@/utils/dialog';
import { pickImage } from '@/utils/pickImage';

export default function EditProfile() {
  const styles = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { user, updateProfile, setAvatar } = useAuth();
  const [name, setName] = useState(user?.name ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [bio, setBio] = useState(user?.bio ?? '');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);

  const save = async () => {
    setError('');
    setLoading(true);
    try {
      await updateProfile({ name, phone, bio });
      router.back();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setLoading(false);
    }
  };

  const changePhoto = async () => {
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

  return (
    <Screen>
      <Header title="Личные данные" />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Pressable style={styles.avatarWrap} onPress={changePhoto} accessibilityLabel="Сменить фото">
            <Avatar name={name || user?.name || '?'} uri={user?.avatar} size={104} />
            {uploading ? <ActivityIndicator style={{ marginTop: 10 }} color={colors.primary} /> : <Text style={styles.change}>Сменить фото</Text>}
          </Pressable>
          <Input label="Имя и фамилия" value={name} onChangeText={setName} placeholder="Иван Иванов" />
          <Input label="Email" value={user?.email ?? ''} editable={false} style={{ color: colors.textMuted }} />
          <Input label="Телефон" value={phone} onChangeText={setPhone} placeholder="+7 700 000 00 00" keyboardType="phone-pad" />
          <Text style={styles.label}>О себе</Text>
          <TextInput
            style={styles.bio}
            value={bio}
            onChangeText={setBio}
            placeholder="Например: люблю острое"
            placeholderTextColor={colors.textFaint}
            multiline
          />
          {!!error && <Text style={styles.error}>{error}</Text>}
        </ScrollView>
        <View style={{ paddingHorizontal: 16, paddingBottom: insets.bottom + 12, paddingTop: 10 }}>
          <Button title="Сохранить" onPress={save} loading={loading} />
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
  avatarWrap: {
    alignItems: 'center',
    marginVertical: 12,
  },
  change: {
    marginTop: 10,
    fontSize: 15,
    fontWeight: '700',
    color: c.primary,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: c.textMuted,
    marginBottom: 6,
  },
  bio: {
    minHeight: 96,
    borderRadius: radius.md,
    backgroundColor: c.surfaceAlt,
    padding: 16,
    fontSize: 16,
    color: c.text,
    textAlignVertical: 'top',
  },
  error: {
    color: c.error,
    textAlign: 'center',
    marginTop: 12,
  },
}));
