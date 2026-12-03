import { useState } from 'react';
import { Text, View } from 'react-native';
import { Link, router } from 'expo-router';
import AuthLayout from '@/components/AuthLayout';
import Button from '@/components/Button';
import Input from '@/components/Input';
import SocialButtons from '@/components/SocialButtons';
import { errorText } from '@/api/client';
import { useAuth } from '@/constants/authcontext';
import { CHEF_HOME } from '@/constants/routes';
import { makeStyles } from '@/constants/themecontext';
import { emailError, passwordError } from '@/constants/validation';

export default function Login() {
  const styles = useStyles();
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    const next = { email: emailError(email), password: passwordError(password) };
    setErrors(next);
    setServerError('');
    if (next.email || next.password) return;
    setLoading(true);
    try {
      const user = await login(email.trim(), password);
      if (user.role === 'chef') router.replace(CHEF_HOME);
      else router.replace(user.address ? '/home' : '/location');
    } catch (e) {
      setServerError(errorText(e));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout title="Вход в FoodGo" subtitle="Войдите, чтобы заказывать еду и следить за доставкой" back={false}>
      <Input
        label="Email"
        placeholder="example@gmail.com"
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        value={email}
        onChangeText={setEmail}
        error={errors.email}
      />
      <Input label="Пароль" placeholder="Минимум 6 символов" password value={password} onChangeText={setPassword} error={errors.password} onSubmitEditing={submit} />
      <View style={styles.forgotRow}>
        <Link href="/forgot-password" style={styles.link}>
          Забыли пароль?
        </Link>
      </View>
      {!!serverError && <Text style={styles.serverError}>{serverError}</Text>}
      <Button title="Войти" onPress={submit} loading={loading} />
      <Button title="Создать аккаунт" variant="secondary" onPress={() => router.push('/signup')} style={{ marginTop: 10 }} />
      <SocialButtons />
    </AuthLayout>
  );
}

const useStyles = makeStyles((c) => ({
  forgotRow: {
    alignItems: 'flex-end',
    marginTop: -6,
    marginBottom: 20,
  },
  link: {
    color: c.primary,
    fontSize: 14,
    fontWeight: '700',
  },
  serverError: {
    color: c.error,
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 14,
  },
}));
