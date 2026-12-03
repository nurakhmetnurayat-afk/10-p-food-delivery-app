import { Pressable, Text, View } from 'react-native';
import { radius } from '@/constants/theme';
import { makeStyles } from '@/constants/themecontext';
import { notify } from '@/utils/dialog';

const providers = [
  { id: 'google', label: 'Google' },
  { id: 'vk', label: 'VK ID' },
  { id: 'yandex', label: 'Яндекс ID' },
];

export default function SocialButtons() {
  const styles = useStyles();
  return (
    <View style={styles.wrap}>
      <View style={styles.dividerRow}>
        <View style={styles.line} />
        <Text style={styles.or}>или</Text>
        <View style={styles.line} />
      </View>
      <View style={styles.row}>
        {providers.map((p) => (
          <Pressable
            key={p.id}
            onPress={() => notify(p.label, 'Вход через этот сервис появится позже')}
            style={({ pressed }) => [styles.btn, pressed && styles.pressed]}
          >
            <Text style={styles.label}>{p.label}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  wrap: {
    marginTop: 24,
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  line: {
    flex: 1,
    height: 1,
    backgroundColor: c.border,
  },
  or: {
    color: c.textFaint,
    fontSize: 13,
  },
  row: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 16,
  },
  btn: {
    flex: 1,
    height: 46,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: c.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    backgroundColor: c.surfaceAlt,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: c.text,
  },
}));
