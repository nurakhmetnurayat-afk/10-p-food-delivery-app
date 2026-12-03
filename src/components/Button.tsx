import { ActivityIndicator, Pressable, StyleProp, Text, View, ViewStyle } from 'react-native';
import Icon from './Icon';
import type { IconName } from './Icon';
import { radius } from '@/constants/theme';
import { makeStyles, useTheme } from '@/constants/themecontext';

type Props = {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'ghost';
  disabled?: boolean;
  loading?: boolean;
  icon?: IconName;
  right?: string;
  style?: StyleProp<ViewStyle>;
};

export default function Button({ title, onPress, variant = 'primary', disabled, loading, icon, right, style }: Props) {
  const styles = useStyles();
  const { colors } = useTheme();
  const fg = variant === 'primary' ? colors.onPrimary : variant === 'secondary' ? colors.text : colors.textMuted;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.base,
        styles[variant],
        pressed && variant === 'primary' && { backgroundColor: colors.primaryPressed },
        pressed && variant === 'secondary' && { backgroundColor: colors.surfacePressed },
        (disabled || loading) && styles.disabled,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <View style={styles.content}>
          {!!icon && <Icon name={icon} size={19} color={fg} />}
          <Text style={[styles.text, { color: fg }, variant === 'ghost' && styles.ghostText]}>{title}</Text>
          {!!right && <Text style={[styles.right, { color: fg }]}>{right}</Text>}
        </View>
      )}
    </Pressable>
  );
}

const useStyles = makeStyles((c) => ({
  base: {
    height: 54,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
  },
  primary: {
    backgroundColor: c.primary,
  },
  secondary: {
    backgroundColor: c.surfaceAlt,
  },
  ghost: {
    height: 46,
    backgroundColor: 'transparent',
  },
  disabled: {
    opacity: 0.45,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    alignSelf: 'stretch',
    justifyContent: 'center',
  },
  text: {
    fontSize: 16,
    fontWeight: '700',
  },
  ghostText: {
    fontWeight: '500',
  },
  right: {
    marginLeft: 'auto',
    fontSize: 16,
    fontWeight: '700',
  },
}));
