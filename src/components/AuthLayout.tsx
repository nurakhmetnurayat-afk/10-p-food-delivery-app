import { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LogoMark } from './Logo';
import { IconButton, Screen } from './ui';
import { type } from '@/constants/theme';
import { makeStyles } from '@/constants/themecontext';

type Props = {
  title: string;
  subtitle?: ReactNode;
  back?: boolean;
  children: ReactNode;
};

export default function AuthLayout({ title, subtitle, back = true, children }: Props) {
  const insets = useSafeAreaInsets();
  const styles = useStyles();

  return (
    <Screen>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 24 }]}
          keyboardShouldPersistTaps="handled"
          bounces={false}
        >
          <View style={styles.top}>
            {back ? (
              <IconButton icon="back" label="Назад" onPress={() => (router.canGoBack() ? router.back() : router.replace('/login'))} />
            ) : (
              <LogoMark size={44} />
            )}
          </View>
          <Text style={styles.title}>{title}</Text>
          {!!subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
          <View style={styles.body}>{children}</View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const useStyles = makeStyles((c) => ({
  scroll: {
    flexGrow: 1,
    paddingHorizontal: 20,
  },
  top: {
    paddingTop: 8,
    paddingBottom: 24,
    alignItems: 'flex-start',
  },
  title: {
    ...type.title,
    color: c.text,
  },
  subtitle: {
    marginTop: 8,
    ...type.body,
    lineHeight: 21,
    color: c.textMuted,
  },
  body: {
    marginTop: 28,
  },
}));
