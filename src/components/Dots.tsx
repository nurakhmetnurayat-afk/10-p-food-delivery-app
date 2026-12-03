import { Pressable, View } from 'react-native';
import { makeStyles } from '@/constants/themecontext';

type Props = {
  count: number;
  active: number;
  onSelect?: (index: number) => void;
};

export default function Dots({ count, active, onSelect }: Props) {
  const styles = useStyles();
  return (
    <View style={styles.row}>
      {Array.from({ length: count }, (_, i) => (
        <Pressable key={i} onPress={() => onSelect?.(i)} hitSlop={6} accessibilityLabel={`Слайд ${i + 1}`}>
          <View style={[styles.dot, i === active && styles.active]} />
        </Pressable>
      ))}
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  row: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: c.border,
  },
  active: {
    width: 24,
    backgroundColor: c.primary,
  },
}));
