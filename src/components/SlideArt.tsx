import { View } from 'react-native';
import Icon from './Icon';
import type { IconName } from './Icon';
import { FoodImage } from './ui';
import { makeStyles, useTheme } from '@/constants/themecontext';

export default function SlideArt({ hero, side, badge }: { hero: string; side: [string, string]; badge: IconName }) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <View style={styles.wrap}>
      <View style={styles.ring} />
      <FoodImage uri={hero} style={styles.hero} />
      <FoodImage uri={side[0]} style={[styles.small, styles.smallLeft]} />
      <FoodImage uri={side[1]} style={[styles.small, styles.smallRight]} />
      <View style={styles.badge}>
        <Icon name={badge} size={26} color={colors.onPrimary} />
      </View>
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  wrap: {
    width: 300,
    height: 300,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ring: {
    position: 'absolute',
    width: 280,
    height: 280,
    borderRadius: 140,
    backgroundColor: c.primarySoft,
  },
  hero: {
    width: 200,
    height: 200,
    borderRadius: 100,
    borderWidth: 6,
    borderColor: c.bg,
  },
  small: {
    position: 'absolute',
    width: 92,
    height: 92,
    borderRadius: 46,
    borderWidth: 5,
    borderColor: c.bg,
  },
  smallLeft: {
    left: 0,
    bottom: 18,
  },
  smallRight: {
    right: 4,
    top: 14,
  },
  badge: {
    position: 'absolute',
    right: 30,
    bottom: 26,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: c.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 4,
    borderColor: c.bg,
  },
}));
