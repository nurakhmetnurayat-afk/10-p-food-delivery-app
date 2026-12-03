import { useState } from 'react';
import { Pressable, Text, TextInput, TextInputProps, View } from 'react-native';
import Icon from './Icon';
import { radius } from '@/constants/theme';
import { makeStyles, useTheme } from '@/constants/themecontext';

type Props = TextInputProps & {
  label: string;
  error?: string;
  password?: boolean;
};

export default function Input({ label, error, password, style, ...props }: Props) {
  const styles = useStyles();
  const { colors } = useTheme();
  const [hidden, setHidden] = useState(true);
  const [focused, setFocused] = useState(false);

  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>{label}</Text>
      <View>
        <TextInput
          {...props}
          secureTextEntry={password && hidden}
          placeholderTextColor={colors.textFaint}
          onFocus={(e) => {
            setFocused(true);
            props.onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            props.onBlur?.(e);
          }}
          style={[styles.input, focused && styles.focused, !!error && styles.invalid, password && styles.withIcon, style]}
        />
        {password && (
          <Pressable
            style={styles.eye}
            onPress={() => setHidden((v) => !v)}
            hitSlop={10}
            accessibilityLabel={hidden ? 'Показать пароль' : 'Скрыть пароль'}
          >
            <Icon name={hidden ? 'eye' : 'eye-off'} size={20} color={colors.textMuted} />
          </Pressable>
        )}
      </View>
      {!!error && <Text style={styles.error}>{error}</Text>}
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  wrap: {
    marginBottom: 16,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: c.textMuted,
    marginBottom: 6,
  },
  input: {
    height: 54,
    borderRadius: radius.md,
    backgroundColor: c.surfaceAlt,
    paddingHorizontal: 16,
    fontSize: 16,
    color: c.text,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  withIcon: {
    paddingRight: 52,
  },
  focused: {
    borderColor: c.primary,
    backgroundColor: c.surface,
  },
  invalid: {
    borderColor: c.error,
  },
  eye: {
    position: 'absolute',
    right: 16,
    top: 0,
    bottom: 0,
    justifyContent: 'center',
  },
  error: {
    marginTop: 6,
    fontSize: 13,
    color: c.error,
  },
}));
