import { Text, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { makeStyles, useTheme } from '@/constants/themecontext';

export function LogoMark({ size = 48 }: { size?: number }) {
  const { colors } = useTheme();
  return (
    <View style={{ width: size, height: size, borderRadius: size * 0.28, backgroundColor: colors.primary, overflow: 'hidden' }}>
      <Svg width={size} height={size} viewBox="0 0 1024 1024">
        <Circle cx={512} cy={300} r={46} fill="#FFFFFF" />
        <Path d="M232 640 A280 280 0 0 1 792 640 Z" fill="#FFFFFF" />
        <Rect x={180} y={660} width={664} height={64} rx={32} fill="#FFFFFF" />
      </Svg>
    </View>
  );
}

export default function Logo({ size = 40, light }: { size?: number; light?: boolean }) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <View style={styles.row}>
      <LogoMark size={size * 1.3} />
      <Text style={[styles.text, { fontSize: size, color: light ? colors.onBrandDark : colors.text }]}>
        Food<Text style={{ color: colors.primary }}>Go</Text>
      </Text>
    </View>
  );
}

const useStyles = makeStyles(() => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  text: {
    fontWeight: '800',
    letterSpacing: -0.8,
  },
}));
