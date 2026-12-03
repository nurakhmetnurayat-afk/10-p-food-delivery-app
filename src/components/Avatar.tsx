import { Image, Text, View } from 'react-native';
import { makeStyles } from '@/constants/themecontext';

export const initialsOf = (name: string) =>
  name
    .split(' ')
    .filter(Boolean)
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

export default function Avatar({ name, uri, size = 44 }: { name: string; uri?: string | null; size?: number }) {
  const styles = useStyles();
  const box = { width: size, height: size, borderRadius: size / 2 };
  if (uri) return <Image source={{ uri }} style={[styles.image, box]} />;
  return (
    <View style={[styles.fallback, box]}>
      <Text style={[styles.text, { fontSize: Math.round(size * 0.38) }]}>{initialsOf(name) || '?'}</Text>
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  image: {
    backgroundColor: c.surfaceAlt,
  },
  fallback: {
    backgroundColor: c.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    color: c.primary,
    fontWeight: '800',
  },
}));
