import { View } from 'react-native';
import { Tabs } from 'expo-router';
import CartBar from '@/components/CartBar';
import Icon from '@/components/Icon';
import type { IconName } from '@/components/Icon';
import { TAB_BAR_HEIGHT, useTabBarHeight } from '@/components/TabBar';
import { useTheme } from '@/constants/themecontext';

const TABS: { name: string; title: string; icon: IconName }[] = [
  { name: 'home', title: 'Главная', icon: 'home' },
  { name: 'search', title: 'Поиск', icon: 'search' },
  { name: 'orders', title: 'Заказы', icon: 'receipt' },
  { name: 'profile', title: 'Профиль', icon: 'user' },
];

export default function TabsLayout() {
  const { colors } = useTheme();
  const height = useTabBarHeight();

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: colors.primary,
          tabBarInactiveTintColor: colors.textFaint,
          tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
          tabBarStyle: {
            height,
            paddingTop: 6,
            paddingBottom: height - TAB_BAR_HEIGHT + 6,
            backgroundColor: colors.surface,
            borderTopColor: colors.border,
          },
          sceneStyle: { backgroundColor: colors.bg },
        }}
      >
        {TABS.map((t) => (
          <Tabs.Screen
            key={t.name}
            name={t.name}
            options={{
              title: t.title,
              tabBarIcon: ({ color, focused }) => <Icon name={t.icon} size={24} color={String(color)} strokeWidth={focused ? 2.4 : 2} />,
            }}
          />
        ))}
      </Tabs>
      <CartBar />
    </View>
  );
}
