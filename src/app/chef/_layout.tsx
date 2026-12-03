import { useEffect } from 'react';
import { Stack, router } from 'expo-router';
import { useAuth } from '@/constants/authcontext';
import { useTheme } from '@/constants/themecontext';

export default function ChefLayout() {
  const { user, ready } = useAuth();
  const { colors } = useTheme();

  useEffect(() => {
    if (ready && user?.role !== 'chef') router.replace('/login');
  }, [ready, user]);

  return (
    <Stack screenOptions={{ headerShown: false, animation: 'slide_from_right', contentStyle: { backgroundColor: colors.bg } }}>
      <Stack.Screen name="(tabs)" options={{ animation: 'fade' }} />
    </Stack>
  );
}
