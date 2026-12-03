import { ReactNode } from 'react';
import { ActivityIndicator, Image, Pressable, StyleProp, Text, View, ViewStyle } from 'react-native';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from './Icon';
import type { IconName } from './Icon';
import { money, radius, type } from '@/constants/theme';
import { makeStyles, useTheme } from '@/constants/themecontext';

export function Screen({ children, style, noTop }: { children: ReactNode; style?: StyleProp<ViewStyle>; noTop?: boolean }) {
  const insets = useSafeAreaInsets();
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <View style={[styles.screen, { paddingTop: noTop ? 0 : insets.top }, style]}>
      <StatusBar style={colors.scheme === 'dark' ? 'light' : 'dark'} />
      {children}
    </View>
  );
}

export function IconButton({
  icon,
  onPress,
  badge,
  variant = 'soft',
  label,
  size = 44,
  style,
}: {
  icon: IconName;
  onPress: () => void;
  badge?: number;
  variant?: 'soft' | 'plain' | 'primary' | 'overlay';
  label?: string;
  size?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const styles = useStyles();
  const { colors } = useTheme();
  const bg = {
    soft: colors.surfaceAlt,
    plain: 'transparent',
    primary: colors.primary,
    overlay: colors.surface,
  }[variant];
  return (
    <Pressable
      onPress={onPress}
      hitSlop={6}
      accessibilityLabel={label}
      style={({ pressed }) => [
        styles.iconButton,
        { width: size, height: size, borderRadius: size / 2, backgroundColor: bg },
        variant === 'overlay' && styles.overlayShadow,
        pressed && { opacity: 0.7 },
        style,
      ]}
    >
      <Icon name={icon} size={Math.round(size * 0.48)} color={variant === 'primary' ? colors.onPrimary : colors.text} />
      {!!badge && (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{badge}</Text>
        </View>
      )}
    </Pressable>
  );
}

export function Header({ title, right, onBack, noBack }: { title?: string; right?: ReactNode; onBack?: () => void; noBack?: boolean }) {
  const styles = useStyles();
  const back = onBack ?? (() => (router.canGoBack() ? router.back() : router.replace('/home')));
  return (
    <View style={styles.header}>
      {!noBack && <IconButton icon="back" onPress={back} label="Назад" />}
      {!!title && (
        <Text style={[styles.headerTitle, noBack && styles.headerTitleLarge]} numberOfLines={1}>
          {title}
        </Text>
      )}
      <View style={styles.headerRight}>{right}</View>
    </View>
  );
}

export function FoodImage({
  uri,
  style,
  icon = 'dish',
  iconSize = 28,
}: {
  uri: string | null | undefined;
  style: StyleProp<ViewStyle>;
  icon?: IconName;
  iconSize?: number;
}) {
  const styles = useStyles();
  const { colors } = useTheme();
  if (uri) return <Image source={{ uri }} style={[styles.imageBase, style] as never} resizeMode="cover" />;
  return (
    <View style={[styles.imageBase, styles.placeholder, style]}>
      <Icon name={icon} size={iconSize} color={colors.textFaint} />
    </View>
  );
}

export function Meta({ rating, fee, time, small }: { rating: number; fee?: number; time: string; small?: boolean }) {
  const styles = useStyles();
  const { colors } = useTheme();
  const size = small ? 13 : 14;
  const iconSize = small ? 14 : 15;
  return (
    <View style={styles.meta}>
      <View style={styles.metaItem}>
        <Icon name="star" size={iconSize} color={colors.star} fill={colors.star} />
        <Text style={[styles.metaStrong, { fontSize: size }]}>{rating.toFixed(1)}</Text>
      </View>
      {fee !== undefined && (
        <View style={styles.metaItem}>
          <Icon name="bike" size={iconSize} color={colors.textMuted} />
          <Text style={[styles.metaText, { fontSize: size }]}>{fee === 0 ? 'Бесплатно' : money(fee)}</Text>
        </View>
      )}
      <View style={styles.metaItem}>
        <Icon name="clock" size={iconSize} color={colors.textMuted} />
        <Text style={[styles.metaText, { fontSize: size }]}>{time}</Text>
      </View>
    </View>
  );
}

export function Chip({ label, active, onPress, style }: { label: string; active?: boolean; onPress: () => void; style?: StyleProp<ViewStyle> }) {
  const styles = useStyles();
  return (
    <Pressable onPress={onPress} style={[styles.chip, active && styles.chipActive, style]}>
      <Text style={[styles.chipText, active && styles.chipTextActive]}>{label}</Text>
    </Pressable>
  );
}

export function Stepper({ value, onMinus, onPlus, large }: { value: number; onMinus: () => void; onPlus: () => void; large?: boolean }) {
  const styles = useStyles();
  const { colors } = useTheme();
  const size = large ? 40 : 30;
  return (
    <View style={[styles.stepper, large && styles.stepperLarge]}>
      <Pressable style={[styles.stepBtn, { width: size, height: size }]} onPress={onMinus} hitSlop={6} accessibilityLabel="Меньше">
        <Icon name="minus" size={large ? 20 : 16} color={colors.text} />
      </Pressable>
      <Text style={[styles.stepValue, large && { fontSize: 17 }]}>{value}</Text>
      <Pressable style={[styles.stepBtn, { width: size, height: size }]} onPress={onPlus} hitSlop={6} accessibilityLabel="Больше">
        <Icon name="plus" size={large ? 20 : 16} color={colors.text} />
      </Pressable>
    </View>
  );
}

export function PlusButton({ onPress, count }: { onPress: () => void; count?: number }) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <Pressable onPress={onPress} hitSlop={8} style={[styles.plus, !!count && styles.plusActive]} accessibilityLabel="Добавить в корзину">
      {count ? <Text style={styles.plusText}>{count}</Text> : <Icon name="plus" size={18} color={colors.text} />}
    </Pressable>
  );
}

export function Stars({ value, onChange, size = 20 }: { value: number; onChange?: (v: number) => void; size?: number }) {
  const { colors } = useTheme();
  return (
    <View style={{ flexDirection: 'row', gap: 4 }}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Pressable key={n} disabled={!onChange} onPress={() => onChange?.(n)} hitSlop={4} accessibilityLabel={`${n} из 5`}>
          <Icon name="star" size={size} color={n <= value ? colors.star : colors.border} fill={n <= value ? colors.star : colors.border} />
        </Pressable>
      ))}
    </View>
  );
}

export function Loading() {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <View style={styles.state}>
      <ActivityIndicator color={colors.primary} size="large" />
    </View>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return <EmptyState icon="offline" title="Не удалось загрузить" text={message} action={onRetry ? 'Повторить' : undefined} onAction={onRetry} />;
}

export function EmptyState({
  icon,
  title,
  text,
  action,
  onAction,
}: {
  icon: IconName;
  title: string;
  text?: string;
  action?: string;
  onAction?: () => void;
}) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <View style={styles.state}>
      <View style={styles.stateIcon}>
        <Icon name={icon} size={34} color={colors.textMuted} />
      </View>
      <Text style={styles.stateTitle}>{title}</Text>
      {!!text && <Text style={styles.stateText}>{text}</Text>}
      {!!action && (
        <Pressable style={styles.stateBtn} onPress={onAction}>
          <Text style={styles.stateBtnText}>{action}</Text>
        </Pressable>
      )}
    </View>
  );
}

export function SectionTitle({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {!!action && (
        <Pressable onPress={onAction} hitSlop={8} style={styles.sectionAction}>
          <Text style={styles.sectionActionText}>{action}</Text>
          <Icon name="chevron-right" size={16} color={colors.textMuted} />
        </Pressable>
      )}
    </View>
  );
}

export function ListRow({
  icon,
  label,
  value,
  onPress,
  danger,
  right,
}: {
  icon: IconName;
  label: string;
  value?: string;
  onPress?: () => void;
  danger?: boolean;
  right?: ReactNode;
}) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <Pressable style={({ pressed }) => [styles.row, pressed && !!onPress && { backgroundColor: colors.surfacePressed }]} onPress={onPress} disabled={!onPress}>
      <View style={[styles.rowIcon, danger && { backgroundColor: colors.errorSoft }]}>
        <Icon name={icon} size={19} color={danger ? colors.error : colors.text} />
      </View>
      <Text style={[styles.rowLabel, danger && { color: colors.error }]}>{label}</Text>
      {!!value && <Text style={styles.rowValue}>{value}</Text>}
      {right ?? (onPress && !danger ? <Icon name="chevron-right" size={18} color={colors.textFaint} /> : null)}
    </Pressable>
  );
}

export function Group({ children, title }: { children: ReactNode; title?: string }) {
  const styles = useStyles();
  return (
    <View style={styles.groupWrap}>
      {!!title && <Text style={styles.groupTitle}>{title}</Text>}
      <View style={styles.group}>{children}</View>
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  screen: {
    flex: 1,
    backgroundColor: c.bg,
  },
  iconButton: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  overlayShadow: {
    shadowColor: c.shadow,
    shadowOpacity: 0.15,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },
  badge: {
    position: 'absolute',
    top: -3,
    right: -3,
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: c.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
    borderWidth: 2,
    borderColor: c.bg,
  },
  badgeText: {
    color: c.onPrimary,
    fontSize: 11,
    fontWeight: '800',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 12,
    minHeight: 64,
  },
  headerTitle: {
    flex: 1,
    ...type.h3,
    color: c.text,
  },
  headerTitleLarge: {
    ...type.h1,
    paddingLeft: 4,
  },
  headerRight: {
    marginLeft: 'auto',
    flexDirection: 'row',
    gap: 8,
  },
  imageBase: {
    overflow: 'hidden',
    backgroundColor: c.surfaceAlt,
  },
  placeholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  meta: {
    flexDirection: 'row',
    gap: 14,
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  metaStrong: {
    color: c.text,
    fontWeight: '700',
  },
  metaText: {
    color: c.textMuted,
  },
  chip: {
    paddingHorizontal: 16,
    height: 38,
    borderRadius: 19,
    backgroundColor: c.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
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
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: c.surfaceAlt,
    borderRadius: 999,
    padding: 3,
    gap: 4,
  },
  stepperLarge: {
    padding: 4,
    gap: 8,
  },
  stepBtn: {
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepValue: {
    color: c.text,
    fontSize: 15,
    fontWeight: '700',
    minWidth: 20,
    textAlign: 'center',
  },
  plus: {
    minWidth: 34,
    height: 34,
    borderRadius: 17,
    paddingHorizontal: 8,
    backgroundColor: c.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  plusActive: {
    backgroundColor: c.primary,
  },
  plusText: {
    color: c.onPrimary,
    fontSize: 15,
    fontWeight: '800',
  },
  state: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
    minHeight: 280,
  },
  stateIcon: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: c.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  stateTitle: {
    ...type.h3,
    color: c.text,
    textAlign: 'center',
  },
  stateText: {
    marginTop: 8,
    ...type.caption,
    color: c.textMuted,
    textAlign: 'center',
    lineHeight: 19,
  },
  stateBtn: {
    marginTop: 20,
    backgroundColor: c.primary,
    paddingHorizontal: 22,
    height: 46,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stateBtnText: {
    color: c.onPrimary,
    fontWeight: '700',
    fontSize: 15,
  },
  section: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 26,
    marginBottom: 12,
  },
  sectionTitle: {
    ...type.h2,
    color: c.text,
  },
  sectionAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  sectionActionText: {
    fontSize: 14,
    color: c.textMuted,
    fontWeight: '500',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  rowIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: c.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowLabel: {
    flex: 1,
    ...type.body,
    color: c.text,
  },
  rowValue: {
    ...type.caption,
    color: c.textMuted,
  },
  groupWrap: {
    marginBottom: 18,
  },
  groupTitle: {
    ...type.small,
    color: c.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
    marginBottom: 8,
    marginLeft: 4,
  },
  group: {
    backgroundColor: c.surfaceAlt,
    borderRadius: radius.lg,
    overflow: 'hidden',
    paddingVertical: 4,
  },
}));
