import { useEffect, useState } from 'react';
import { Animated, Platform, Text, View } from 'react-native';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import Logo from '@/components/Logo';
import { useAuth } from '@/constants/authcontext';
import { CHEF_HOME } from '@/constants/routes';
import { makeStyles, useTheme } from '@/constants/themecontext';

export default function Splash() {
  const styles = useStyles();
  const { colors } = useTheme();
  const [logo] = useState(() => new Animated.Value(0));
  const { user, ready } = useAuth();
  const [shown, setShown] = useState(false);

  useEffect(() => {
    Animated.spring(logo, { toValue: 1, friction: 7, useNativeDriver: Platform.OS !== 'web' }).start();
    const timer = setTimeout(() => setShown(true), 1400);
    return () => clearTimeout(timer);
  }, [logo]);

  useEffect(() => {
    if (!shown || !ready) return;
    if (!user) router.replace('/onboarding');
    else router.replace(user.role === 'chef' ? CHEF_HOME : '/home');
  }, [shown, ready, user]);

  return (
    <View style={styles.root}>
      <StatusBar style={colors.scheme === 'dark' ? 'light' : 'dark'} />
      <Animated.View style={{ opacity: logo, transform: [{ scale: logo.interpolate({ inputRange: [0, 1], outputRange: [0.85, 1] }) }] }}>
        <Logo size={34} />
      </Animated.View>
      <Text style={styles.caption}>Доставка еды из ресторанов</Text>
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  root: {
    flex: 1,
    backgroundColor: c.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  caption: {
    position: 'absolute',
    bottom: 56,
    fontSize: 14,
    color: c.textFaint,
  },
}));
