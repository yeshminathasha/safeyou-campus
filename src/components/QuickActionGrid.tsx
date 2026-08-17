import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, spacing, shadow } from '../theme/theme';

type Action = { label: string; icon: keyof typeof Ionicons.glyphMap; onPress: () => void };

export default function QuickActionGrid({ actions }: { actions: Action[] }) {
  return (
    <View style={styles.grid}>
      {actions.map((a) => (
        <Pressable
          key={a.label}
          style={({ pressed }) => [styles.item, shadow.card, pressed && styles.itemPressed]}
          onPress={a.onPress}
        >
          <View style={styles.iconWrap}>
            <Ionicons name={a.icon} size={18} color={colors.white} />
          </View>
          <Text style={styles.label}>{a.label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  item: {
    width: '47%',
    backgroundColor: colors.surfaceTint,
    borderRadius: radius.lg,
    padding: spacing.lg,
  },
  itemPressed: { opacity: 0.85 },
  iconWrap: {
    width: 34,
    height: 34,
    borderRadius: radius.sm,
    backgroundColor: colors.navy,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  label: { fontWeight: '700', fontSize: 13, color: colors.textPrimary },
});

```

### `src/screens/splash/SplashScreen.tsx`

```tsx
import React from 'react';
import { View, Image, Text, ActivityIndicator, StyleSheet } from 'react-native';
import { colors, spacing } from '../../theme/theme';

export default function SplashScreen() {
  return (
    <View style={styles.container}>
      <View style={styles.logoRing}>
        <Image source={require('../../../assets/logo.png')} style={styles.logo} resizeMode="contain" />
      </View>
      <Text style={styles.title}>SafeYou-Campus</Text>
      <Text style={styles.tagline}>Campus safety, always on</Text>
      <ActivityIndicator size="small" color={colors.red} style={{ marginTop: spacing.xxl }} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.navy, justifyContent: 'center', alignItems: 'center' },
  logoRing: {
    width: 112,
    height: 112,
    borderRadius: 56,
    backgroundColor: colors.navySoft,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.xl,
  },
  logo: { width: 64, height: 64 },
  title: { color: colors.white, fontSize: 22, fontWeight: '700' },
  tagline: { color: colors.textOnDarkMuted, fontSize: 13, marginTop: spacing.xs, fontWeight: '500' },
});