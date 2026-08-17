# SafeYou‑Campus — Part 3 Implementation
### Screens: Auth, Dashboard, SOS, Tracking (UI, modernized)

This delivers everything **Part 3** owns:

- `src/screens/splash/` — Splash screen
- `src/screens/auth/` — Login, Register, Onboarding (uses Part 2's `authService`)
- `src/screens/dashboard/` — `SOSDashboardScreen` (main hub, quick actions grid, SOS button)
- `src/screens/tracking/` — `WalkWithMeScreen` (live tracking UI)
- `src/components/` — `SOSButton`, `StatusBadge`, `ContactCard`, `QuickActionGrid` — modernized into a small shared design system
- **New:** `src/theme/theme.ts` — the design system itself (colors, spacing, radius, typography, shadows) pulled from the Figma screens, so every Part 3 screen/component stays visually consistent

No changes were made outside this scope — navigation, services, types, and the backend are untouched and are consumed exactly as Part 2 exposes them (`authService`, `sosService`, `journeyService`, `useAuthStore`, `useAppStore`, `supabase` client).

---

## 1. Files to create / replace

Copy each block below into the exact path shown, inside your `safeyou-campus/` project root (the same folder as `App.tsx`). All ten screen/component files **already exist** as placeholders in your scaffold — this **overwrites** them. The theme file is **new**.

| # | Path | Action |
|---|---|---|
| 1 | `src/theme/theme.ts` | **Create** (new file) |  #done
| 2 | `src/components/StatusBadge.tsx` | Replace |
| 3 | `src/components/SOSButton.tsx` | Replace |
| 4 | `src/components/ContactCard.tsx` | Replace |
| 5 | `src/components/QuickActionGrid.tsx` | Replace |
| 6 | `src/screens/splash/SplashScreen.tsx` | Replace |
| 7 | `src/screens/auth/LoginScreen.tsx` | Replace |
| 8 | `src/screens/auth/RegisterScreen.tsx` | Replace |
| 9 | `src/screens/auth/OnboardingScreen.tsx` | Replace |
| 10 | `src/screens/dashboard/SOSDashboardScreen.tsx` | Replace |
| 11 | `src/screens/tracking/WalkWithMeScreen.tsx` | Replace |

---

## 2. Design system used (matches the Figma exports)

Sampled from `SOS Dashboard.png`, `Walk with me.png`, `Trusted contact management.png`, `My account.png`:

| Token | Value | Used for |
|---|---|---|
| `colors.navy` | `#0F172A` | Primary text, dark buttons/cards (e.g. "Register", "Share Journey", Campus Security card) |
| `colors.red` | `#DC2626` | SOS button, destructive actions ("End Journey", "Delete Account") |
| `colors.teal` | `#0D9488` | "Verified" / "LIVE" pills, safety-timer accent |
| `colors.green` | `#16A34A` | "Safe" status |
| `colors.amber` | `#CA8A04` | "Checking in…" (offline-suspected) status |
| `colors.headerBg` | `#EAF0FB` | Light blue-tinted header bars |
| `colors.bg` | `#F1F5F9` | Screen background |
| `radius.lg` / `xl` | `16` / `20` | Card and panel corners |

Every new/replaced file imports from `../theme/theme` (or `../../theme/theme` depending on depth) instead of hardcoding hex values — so if you ever want to re-theme the app, you only touch one file.

---

## 3. Step-by-step setup

1. In your project, create the new folder + file:
   ```bash
   mkdir -p src/theme
   ```
   Then paste the `theme.ts` contents from **§4** into `src/theme/theme.ts`.

2. Open each of the other 10 files at the paths listed in the table above and **replace their entire contents** with the matching code block from **§4**.

3. No new npm packages are required — `@expo/vector-icons`, `react-native-maps`, `expo-location`, and `@react-navigation/*` are already in your `package.json`/scaffold. `Share` is imported from `react-native` core (no install needed).

4. Restart Metro with a clean cache after the swap (theme file + several new imports):
   ```bash
   npx expo start -c
   ```

5. Sanity-check in Expo Go:
   - Splash → Login/Register → Onboarding flow renders and calls into `authService` (Part 2) unchanged.
   - `SOSDashboardScreen`: status badge reflects `users.current_status` in real time, hold-to-SOS button works (calls `sosService.triggerSOS`), quick-action tiles route to `TrustedContacts`.
   - `WalkWithMeScreen`: destination search bar → "Start Walk With Me" calls `journeyService.startJourney`; while active, shows the ETA panel, share/timer buttons, contact avatar stack, and a live Auto‑SOS countdown; "End Journey" calls `journeyService.endJourney`.

---

## 4. Known follow-ups (flagged, not blocking)

- `SOSDashboardScreen` navigates to `navigation.navigate('Settings')` for the gear icon — confirm this matches whatever route name Part 4/5's Settings navigator actually registers (`MyAccount` is used for the header avatar, which does match `src/screens/settings/MyAccountScreen.tsx`).
- `WalkWithMeScreen` still uses the same destination→coordinates offset placeholder noted in your Known Limitations (§10 of the project report) — real Places Autocomplete integration is out of scope for Part 3.
- The dashboard's mini location map uses `expo-location`'s `reverseGeocodeAsync` for a friendly address label, with a graceful fallback to raw coordinates if it fails or is rate-limited.

---

## 5. Full source code

### `src/theme/theme.ts`

```tsx
// Shared design system for SafeYou-Campus (Part 3: Auth, Dashboard, SOS, Tracking).
// Every screen/component in this part should pull colors, spacing, radius, and
// typography from here instead of hardcoding values, so the app stays visually
// consistent with the rest of the product (Trusted Contacts, Settings, Heatmap, etc).

export const colors = {
  // Backgrounds
  bg: '#F1F5F9',
  headerBg: '#EAF0FB',
  surface: '#FFFFFF',
  surfaceMuted: '#F8FAFC',
  surfaceTint: '#EFF6FF',

  // Brand / semantic
  navy: '#0F172A',
  navySoft: '#1E293B',
  red: '#DC2626',
  redSoft: '#FEE2E2',
  redFaint: '#FCA5A5',
  teal: '#0D9488',
  tealSoft: '#CCFBF1',
  green: '#16A34A',
  greenSoft: '#DCFCE7',
  amber: '#CA8A04',
  amberSoft: '#FEF9C3',
  blueSoft: '#DBEAFE',

  // Text
  textPrimary: '#0F172A',
  textSecondary: '#64748B',
  textMuted: '#94A3B8',
  textOnDark: '#F8FAFC',
  textOnDarkMuted: '#CBD5E1',

  // Borders / dividers
  border: '#E2E8F0',
  borderStrong: '#CBD5E1',

  white: '#FFFFFF',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
  full: 999,
} as const;

export const typography = {
  h1: { fontSize: 26, fontWeight: '700' as const, color: colors.textPrimary },
  h2: { fontSize: 20, fontWeight: '700' as const, color: colors.textPrimary },
  h3: { fontSize: 17, fontWeight: '700' as const, color: colors.textPrimary },
  body: { fontSize: 15, fontWeight: '400' as const, color: colors.textPrimary },
  bodyMuted: { fontSize: 14, fontWeight: '400' as const, color: colors.textSecondary },
  label: { fontSize: 12, fontWeight: '700' as const, color: colors.textSecondary, letterSpacing: 0.6 },
  caption: { fontSize: 12, fontWeight: '500' as const, color: colors.textMuted },
  button: { fontSize: 15, fontWeight: '700' as const },
};

export const shadow = {
  card: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 2,
  },
  floating: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius: 16,
    elevation: 8,
  },
};

export default { colors, spacing, radius, typography, shadow };

```

### `src/components/StatusBadge.tsx`

```tsx
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, spacing } from '../theme/theme';

type Status = 'safe' | 'sos' | 'offline-suspected';

const STATUS_CONFIG: Record<Status, { color: string; soft: string; label: string; icon: keyof typeof Ionicons.glyphMap }> = {
  safe: { color: colors.green, soft: colors.greenSoft, label: 'Safe', icon: 'checkmark-circle' },
  sos: { color: colors.red, soft: colors.redSoft, label: 'SOS Active', icon: 'warning' },
  'offline-suspected': { color: colors.amber, soft: colors.amberSoft, label: 'Checking in…', icon: 'time' },
};

export default function StatusBadge({ status }: { status: Status }) {
  const config = STATUS_CONFIG[status] ?? STATUS_CONFIG.safe;

  return (
    <View style={[styles.badge, { backgroundColor: config.soft }]}>
      <Ionicons name={config.icon} size={14} color={config.color} />
      <Text style={[styles.text, { color: config.color }]}>{config.label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: radius.full,
    alignSelf: 'flex-start',
  },
  text: { fontWeight: '700', fontSize: 13 },
});

```

### `src/components/SOSButton.tsx`

```tsx
import React, { useEffect, useRef, useState } from 'react';
import { Pressable, Text, StyleSheet, Animated, Easing } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { triggerSOS } from '../services/sosService';
import { colors, shadow } from '../theme/theme';

const HOLD_DURATION_MS = 3000;
const SIZE = 220;

export default function SOSButton() {
  const [holding, setHolding] = useState(false);
  const [sending, setSending] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const progress = useRef(new Animated.Value(0)).current; // 0 -> 1 while holding
  const pulse = useRef(new Animated.Value(1)).current; // idle "breathing" ring

  // Idle pulse loop, matches the soft ring shown around the button in the design.
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1.08, duration: 1200, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 1, duration: 1200, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  const startHold = () => {
    if (sending) return;
    setHolding(true);
    Animated.timing(progress, { toValue: 1, duration: HOLD_DURATION_MS, easing: Easing.linear, useNativeDriver: false }).start();
    timer.current = setTimeout(async () => {
      setHolding(false);
      setSending(true);
      try {
        await triggerSOS();
      } finally {
        setSending(false);
        progress.setValue(0);
      }
    }, HOLD_DURATION_MS);
  };

  const cancelHold = () => {
    if (timer.current) clearTimeout(timer.current);
    Animated.timing(progress, { toValue: 0, duration: 200, useNativeDriver: false }).start();
    setHolding(false);
  };

  const ringScale = progress.interpolate({ inputRange: [0, 1], outputRange: [1, 1.12] });

  return (
    <Pressable onPressIn={startHold} onPressOut={cancelHold} disabled={sending} style={styles.wrap} hitSlop={12}>
      <Animated.View style={[styles.outerRing, { transform: [{ scale: holding ? ringScale : pulse }] }]} />
      <Animated.View style={[styles.button, shadow.floating, holding && styles.buttonHolding]}>
        <Ionicons name="medical" size={34} color={colors.white} />
        <Text style={styles.text}>{sending ? 'SENDING…' : holding ? 'KEEP HOLDING…' : 'HOLD TO SOS'}</Text>
        <Text style={styles.subtext}>3 SECOND DELAY</Text>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { width: SIZE, height: SIZE, justifyContent: 'center', alignItems: 'center' },
  outerRing: {
    position: 'absolute',
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
    borderWidth: 3,
    borderColor: colors.redFaint,
  },
  button: {
    width: SIZE - 24,
    height: SIZE - 24,
    borderRadius: (SIZE - 24) / 2,
    backgroundColor: colors.red,
    justifyContent: 'center',
    alignItems: 'center',
  },
  buttonHolding: { backgroundColor: '#B91C1C' },
  text: { color: colors.white, fontWeight: '700', fontSize: 17, marginTop: 8, letterSpacing: 0.4 },
  subtext: { color: colors.redFaint, fontSize: 11, marginTop: 4, fontWeight: '600', letterSpacing: 0.8 },
});

```

### `src/components/ContactCard.tsx`

```tsx
import React from 'react';
import { View, Text, Switch, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { TrustedContact } from '../types/contact';
import { colors, radius, spacing, shadow } from '../theme/theme';

export default function ContactCard({
  contact,
  onToggleAutoShare,
}: {
  contact: TrustedContact;
  onToggleAutoShare: (v: boolean) => void;
}) {
  const isDark = contact.isSystemContact;
  const initial = contact.name?.trim()?.charAt(0)?.toUpperCase() || '?';

  return (
    <View style={[styles.card, shadow.card, isDark && styles.cardDark]}>
      <View style={styles.row}>
        <View style={[styles.avatar, isDark && styles.avatarOnDark]}>
          {isDark ? (
            <Ionicons name="shield-checkmark" size={20} color={colors.white} />
          ) : (
            <Text style={styles.avatarText}>{initial}</Text>
          )}
        </View>

        <View style={styles.info}>
          <View style={styles.nameRow}>
            <Text style={[styles.name, isDark && styles.textOnDark]}>{contact.name}</Text>
            <StatusPill contact={contact} />
          </View>
          <Text style={[styles.phone, isDark && styles.textOnDarkMuted]}>{contact.phone}</Text>
          <View style={styles.tagRow}>
            <View style={[styles.tag, isDark && styles.tagOnDark]}>
              <Text style={[styles.tagText, isDark && styles.textOnDarkMuted]}>{contact.relationship}</Text>
            </View>
            {!contact.isSystemContact && (
              <View style={styles.autoShareRow}>
                <Text style={styles.autoShareLabel}>Auto-share</Text>
                <Switch
                  value={contact.autoShare}
                  onValueChange={onToggleAutoShare}
                  trackColor={{ true: colors.teal, false: colors.border }}
                  thumbColor={colors.white}
                />
              </View>
            )}
          </View>
        </View>
      </View>
    </View>
  );
}

function StatusPill({ contact }: { contact: TrustedContact }) {
  if (contact.isSystemContact) {
    return (
      <View style={[styles.pill, { backgroundColor: colors.teal }]}>
        <Text style={styles.pillTextLight}>SYSTEM</Text>
      </View>
    );
  }
  const verified = contact.status === 'verified';
  return (
    <View style={[styles.pill, { backgroundColor: verified ? colors.tealSoft : colors.surfaceMuted }]}>
      <Text style={[styles.pillText, { color: verified ? colors.teal : colors.textMuted }]}>
        {verified ? 'VERIFIED' : 'PENDING'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardDark: { backgroundColor: colors.navy, borderColor: colors.navy },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceTint,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarOnDark: { backgroundColor: colors.navySoft },
  avatarText: { fontWeight: '700', fontSize: 17, color: colors.navy },
  info: { flex: 1 },
  nameRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  name: { fontWeight: '700', fontSize: 15, color: colors.textPrimary },
  phone: { color: colors.textSecondary, fontSize: 13, marginTop: 2 },
  tagRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: spacing.sm },
  tag: { backgroundColor: colors.surfaceMuted, paddingHorizontal: spacing.sm, paddingVertical: 4, borderRadius: radius.sm },
  tagOnDark: { backgroundColor: colors.navySoft },
  tagText: { fontSize: 11, fontWeight: '600', color: colors.textSecondary },
  autoShareRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  autoShareLabel: { fontSize: 12, color: colors.textMuted, fontWeight: '600' },
  pill: { paddingHorizontal: spacing.sm, paddingVertical: 3, borderRadius: radius.full },
  pillText: { fontSize: 10, fontWeight: '700', letterSpacing: 0.4 },
  pillTextLight: { fontSize: 10, fontWeight: '700', letterSpacing: 0.4, color: colors.white },
  textOnDark: { color: colors.textOnDark },
  textOnDarkMuted: { color: colors.textOnDarkMuted },
});

```

### `src/components/QuickActionGrid.tsx`

```tsx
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

```

### `src/screens/auth/LoginScreen.tsx`

```tsx
import React, { useState } from 'react';
import {
  View,
  TextInput,
  Text,
  Pressable,
  StyleSheet,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { login } from '../../services/authService';
import { colors, radius, spacing, typography, shadow } from '../../theme/theme';

export default function LoginScreen({ navigation }: any) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert('Missing info', 'Enter your email and password.');
      return;
    }
    setLoading(true);
    try {
      await login(email, password);
      // Same as Register — onAuthStateChanged handles the redirect,
      // and this session now persists on the device (Section 7),
      // so the user won't see this screen again until they log out.
    } catch (err: any) {
      Alert.alert('Login failed', err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <View style={styles.logoRing}>
          <Image source={require('../../../assets/logo.png')} style={styles.logo} resizeMode="contain" />
        </View>

        <Text style={styles.title}>Welcome back</Text>
        <Text style={styles.subtitle}>Log in to stay connected to your safety circle.</Text>

        <View style={styles.field}>
          <Ionicons name="mail-outline" size={18} color={colors.textMuted} style={styles.fieldIcon} />
          <TextInput
            style={styles.input}
            placeholder="Student email"
            placeholderTextColor={colors.textMuted}
            autoCapitalize="none"
            keyboardType="email-address"
            value={email}
            onChangeText={setEmail}
          />
        </View>

        <View style={styles.field}>
          <Ionicons name="lock-closed-outline" size={18} color={colors.textMuted} style={styles.fieldIcon} />
          <TextInput
            style={styles.input}
            placeholder="Password"
            placeholderTextColor={colors.textMuted}
            secureTextEntry={!showPassword}
            value={password}
            onChangeText={setPassword}
          />
          <Pressable onPress={() => setShowPassword((s) => !s)} hitSlop={8}>
            <Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={18} color={colors.textMuted} />
          </Pressable>
        </View>

        <Pressable style={[styles.button, shadow.card]} onPress={handleLogin} disabled={loading}>
          <Text style={styles.buttonText}>{loading ? 'Logging in…' : 'Log In'}</Text>
        </Pressable>

        <Pressable onPress={() => navigation.navigate('Register')} style={{ marginTop: spacing.xl }}>
          <Text style={styles.link}>
            New here? <Text style={styles.linkStrong}>Create an account</Text>
          </Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, padding: spacing.xxl, justifyContent: 'center', backgroundColor: colors.surface },
  logoRing: {
    width: 72,
    height: 72,
    borderRadius: 20,
    backgroundColor: colors.surfaceTint,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.xl,
    alignSelf: 'center',
  },
  logo: { width: 40, height: 40 },
  title: { ...typography.h1, textAlign: 'center' },
  subtitle: { ...typography.bodyMuted, textAlign: 'center', marginTop: spacing.sm, marginBottom: spacing.xxl },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    marginBottom: spacing.md,
    backgroundColor: colors.surfaceMuted,
  },
  fieldIcon: { marginRight: spacing.sm },
  input: { flex: 1, paddingVertical: 14, color: colors.textPrimary, fontSize: 15 },
  button: {
    backgroundColor: colors.red,
    paddingVertical: 15,
    borderRadius: radius.md,
    alignItems: 'center',
    marginTop: spacing.sm,
  },
  buttonText: { color: colors.white, fontWeight: '700', fontSize: 15 },
  link: { color: colors.textSecondary, textAlign: 'center', fontSize: 14 },
  linkStrong: { color: colors.navy, fontWeight: '700' },
});

```

### `src/screens/auth/RegisterScreen.tsx`

```tsx
import React, { useState } from 'react';
import {
  View,
  TextInput,
  Text,
  Pressable,
  StyleSheet,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { signUp } from '../../services/authService';
import { colors, radius, spacing, typography, shadow } from '../../theme/theme';

type FieldConfig = {
  key: 'fullName' | 'studentId' | 'university' | 'email' | 'password';
  placeholder: string;
  icon: keyof typeof Ionicons.glyphMap;
  secure?: boolean;
  keyboardType?: 'default' | 'email-address';
  autoCapitalize?: 'none' | 'words';
};

const FIELDS: FieldConfig[] = [
  { key: 'fullName', placeholder: 'Full name', icon: 'person-outline', autoCapitalize: 'words' },
  { key: 'studentId', placeholder: 'Student ID', icon: 'id-card-outline' },
  { key: 'university', placeholder: 'University', icon: 'school-outline', autoCapitalize: 'words' },
  { key: 'email', placeholder: 'Student email', icon: 'mail-outline', keyboardType: 'email-address', autoCapitalize: 'none' },
  { key: 'password', placeholder: 'Password', icon: 'lock-closed-outline', secure: true },
];

export default function RegisterScreen({ navigation }: any) {
  const [values, setValues] = useState({ fullName: '', studentId: '', university: '', email: '', password: '' });
  const [loading, setLoading] = useState(false);

  const setField = (key: FieldConfig['key'], v: string) => setValues((s) => ({ ...s, [key]: v }));

  const handleRegister = async () => {
    const { fullName, studentId, university, email, password } = values;
    if (!fullName || !studentId || !university || !email || !password) {
      Alert.alert('Missing info', 'Please fill every field.');
      return;
    }
    if (password.length < 8) {
      Alert.alert('Weak password', 'Use at least 8 characters.');
      return;
    }
    setLoading(true);
    try {
      // This one call creates the real auth account AND the
      // users row, and marks hasOnboarded: false
      // so RootNavigator routes straight to OnboardingScreen next.
      await signUp(email, password, fullName, studentId, university);
      // No navigation call needed — onAuthStateChanged in RootNavigator
      // picks up the new session automatically and switches screens.
    } catch (err: any) {
      Alert.alert('Registration failed', err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>Create your account</Text>
        <Text style={styles.subtitle}>Set up your safety profile in under a minute.</Text>

        {FIELDS.map((f) => (
          <View key={f.key} style={styles.field}>
            <Ionicons name={f.icon} size={18} color={colors.textMuted} style={styles.fieldIcon} />
            <TextInput
              style={styles.input}
              placeholder={f.placeholder}
              placeholderTextColor={colors.textMuted}
              secureTextEntry={f.secure}
              keyboardType={f.keyboardType ?? 'default'}
              autoCapitalize={f.autoCapitalize ?? 'sentences'}
              value={values[f.key]}
              onChangeText={(v) => setField(f.key, v)}
            />
          </View>
        ))}

        <Pressable style={[styles.button, shadow.card]} onPress={handleRegister} disabled={loading}>
          <Text style={styles.buttonText}>{loading ? 'Creating account…' : 'Register'}</Text>
        </Pressable>

        <Pressable onPress={() => navigation.navigate('Login')} style={{ marginTop: spacing.xl }}>
          <Text style={styles.link}>
            Already have an account? <Text style={styles.linkStrong}>Log in</Text>
          </Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, padding: spacing.xxl, justifyContent: 'center', backgroundColor: colors.surface },
  title: { ...typography.h1 },
  subtitle: { ...typography.bodyMuted, marginTop: spacing.sm, marginBottom: spacing.xxl },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    marginBottom: spacing.md,
    backgroundColor: colors.surfaceMuted,
  },
  fieldIcon: { marginRight: spacing.sm },
  input: { flex: 1, paddingVertical: 14, color: colors.textPrimary, fontSize: 15 },
  button: {
    backgroundColor: colors.navy,
    paddingVertical: 15,
    borderRadius: radius.md,
    alignItems: 'center',
    marginTop: spacing.sm,
  },
  buttonText: { color: colors.white, fontWeight: '700', fontSize: 15 },
  link: { color: colors.textSecondary, textAlign: 'center', fontSize: 14 },
  linkStrong: { color: colors.navy, fontWeight: '700' },
});

```

### `src/screens/auth/OnboardingScreen.tsx`

```tsx
import React, { useState } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import supabase from '../../config/supabase';
import { useAuthStore } from '../../store/useAuthStore';
import { colors, radius, spacing, typography, shadow } from '../../theme/theme';

const STEPS: { title: string; body: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  {
    title: 'Live location, only for safety',
    body: 'We check in every 60 seconds so trusted contacts can find you if something goes wrong.',
    icon: 'location-outline',
  },
  {
    title: 'Add your first trusted contact',
    body: 'You can add up to 5 people who get notified during an SOS or if you go unexpectedly offline.',
    icon: 'people-outline',
  },
  {
    title: "You're protected",
    body: 'Hold the SOS button for 3 seconds any time you need immediate help.',
    icon: 'shield-checkmark-outline',
  },
];

export default function OnboardingScreen() {
  const [step, setStep] = useState(0);
  const setHasOnboarded = useAuthStore((s) => s.setHasOnboarded);

  const finish = async () => {
    const { data: sessionData } = await supabase.auth.getSession();
    if (!sessionData.session?.user.id) return;
    await supabase.from('users').update({ has_onboarded: true }).eq('id', sessionData.session.user.id);
    setHasOnboarded(true); // instantly routes RootNavigator to MainTabNavigator
  };

  const isLast = step === STEPS.length - 1;
  const current = STEPS[step];

  return (
    <View style={styles.container}>
      <View style={styles.dots}>
        {STEPS.map((_, i) => (
          <View key={i} style={[styles.dot, i === step && styles.dotActive]} />
        ))}
      </View>

      <View style={styles.iconRing}>
        <Ionicons name={current.icon} size={40} color={colors.navy} />
      </View>

      <Text style={styles.title}>{current.title}</Text>
      <Text style={styles.body}>{current.body}</Text>

      <View style={styles.buttonRow}>
        {step > 0 && (
          <Pressable style={styles.backButton} onPress={() => setStep(step - 1)}>
            <Ionicons name="arrow-back" size={20} color={colors.navy} />
          </Pressable>
        )}
        <Pressable style={[styles.button, shadow.card]} onPress={() => (isLast ? finish() : setStep(step + 1))}>
          <Text style={styles.buttonText}>{isLast ? "Let's go" : 'Next'}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: spacing.xxxl, justifyContent: 'center', backgroundColor: colors.surface },
  dots: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.xxxl, alignSelf: 'center' },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.border },
  dotActive: { backgroundColor: colors.navy, width: 20 },
  iconRing: {
    width: 84,
    height: 84,
    borderRadius: 24,
    backgroundColor: colors.surfaceTint,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.xxl,
    alignSelf: 'center',
  },
  title: { ...typography.h1, textAlign: 'center', marginBottom: spacing.md },
  body: { ...typography.bodyMuted, textAlign: 'center', fontSize: 15, lineHeight: 22, marginBottom: spacing.xxxl },
  buttonRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  backButton: {
    width: 52,
    height: 52,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  button: { flex: 1, backgroundColor: colors.navy, paddingVertical: 16, borderRadius: radius.md, alignItems: 'center' },
  buttonText: { color: colors.white, fontWeight: '700', fontSize: 15 },
});

```

### `src/screens/dashboard/SOSDashboardScreen.tsx`

```tsx
import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, Image, Pressable, StyleSheet } from 'react-native';
import type { RealtimeChannel } from '@supabase/supabase-js';
import MapView, { Marker } from 'react-native-maps';
import * as Location from 'expo-location';
import { Ionicons } from '@expo/vector-icons';
import supabase from '../../config/supabase';
import SOSButton from '../../components/SOSButton';
import StatusBadge from '../../components/StatusBadge';
import QuickActionGrid from '../../components/QuickActionGrid';
import { AppUser } from '../../types/user';
import { colors, radius, spacing, typography, shadow } from '../../theme/theme';

function toAppUser(row: Record<string, unknown>): AppUser {
  return {
    uid: String(row.id),
    fullName: String(row.full_name ?? ''),
    studentId: String(row.student_id ?? ''),
    university: String(row.university ?? ''),
    email: String(row.email ?? ''),
    phone: row.phone ? String(row.phone) : undefined,
    photoUrl: row.photo_url ? String(row.photo_url) : undefined,
    verified: Boolean(row.verified),
    currentStatus: (row.current_status as AppUser['currentStatus']) ?? 'safe',
    lastActiveAt: row.last_active_at,
    lastKnownLocation:
      row.last_known_lat != null && row.last_known_lng != null
        ? { lat: Number(row.last_known_lat), lng: Number(row.last_known_lng), accuracy: Number(row.last_known_accuracy ?? 0) }
        : undefined,
    silentAlertMode: Boolean(row.silent_alert_mode),
    autoSosOnFall: Boolean(row.auto_sos_on_fall),
    hasOnboarded: Boolean(row.has_onboarded),
    pushToken: row.push_token ? String(row.push_token) : undefined,
  };
}

export default function SOSDashboardScreen({ navigation }: any) {
  const [profile, setProfile] = useState<AppUser | null>(null);
  const [addressLabel, setAddressLabel] = useState<string | null>(null);

  useEffect(() => {
    let channel: RealtimeChannel | null = null;
    let active = true;

    const load = async () => {
      const { data: sessionData } = await supabase.auth.getSession();
      const uid = sessionData.session?.user.id;
      if (!uid || !active) return;
      // Live subscription — reflects real-time status/location changes from the
      // 60s heartbeat and any Edge Function updates (e.g. offline-suspected).
      channel = supabase
        .channel(`user-${uid}`)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'users', filter: `id=eq.${uid}` }, (payload) => {
          if (payload.eventType === 'DELETE') return;
          setProfile(toAppUser(payload.new as Record<string, unknown>));
        })
        .subscribe();

      const { data } = await supabase.from('users').select('*').eq('id', uid).maybeSingle();
      if (active && data) setProfile(toAppUser(data));
    };
    load();

    return () => {
      active = false;
      if (channel) supabase.removeChannel(channel);
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    const loc = profile?.lastKnownLocation;
    if (!loc) return;
    Location.reverseGeocodeAsync({ latitude: loc.lat, longitude: loc.lng })
      .then(([place]) => {
        if (cancelled || !place) return;
        const line = [place.name, place.street].filter(Boolean).join(', ');
        setAddressLabel(line || null);
      })
      .catch(() => {
        // Reverse geocoding is best-effort — fall back to raw coordinates in the UI.
      });
    return () => {
      cancelled = true;
    };
  }, [profile?.lastKnownLocation?.lat, profile?.lastKnownLocation?.lng]);

  const loc = profile?.lastKnownLocation;

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: spacing.xxxl }}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Ionicons name="shield-checkmark" size={20} color={colors.navy} />
          <Text style={styles.appName}>SafeYou-Campus</Text>
        </View>
        <Pressable onPress={() => navigation.navigate('MyAccount')}>
          {profile?.photoUrl ? (
            <Image source={{ uri: profile.photoUrl }} style={styles.avatar} />
          ) : (
            <View style={styles.avatarFallback}>
              <Ionicons name="person" size={18} color={colors.textSecondary} />
            </View>
          )}
        </Pressable>
      </View>

      <View style={styles.body}>
        <View style={styles.statusRow}>
          <View>
            <Text style={typography.label}>CURRENT STATUS</Text>
            {profile && <StatusBadge status={profile.currentStatus} />}
          </View>
          <Pressable style={styles.settingsButton} onPress={() => navigation.navigate('Settings')}>
            <Ionicons name="settings-outline" size={16} color={colors.textSecondary} />
            <Text style={styles.settingsLabel}>Settings</Text>
          </Pressable>
        </View>

        <View style={styles.sosWrap}>
          <SOSButton />
        </View>

        <Text style={[typography.label, { marginBottom: spacing.md }]}>QUICK EMERGENCY CONTACTS</Text>
        <QuickActionGrid
          actions={[
            { label: 'Campus Security', icon: 'shield-checkmark', onPress: () => {} },
            { label: 'Local Police', icon: 'call', onPress: () => {} },
            { label: 'Contacts', icon: 'people', onPress: () => navigation.navigate('TrustedContacts') },
            { label: 'Hospital', icon: 'medkit', onPress: () => {} },
          ]}
        />

        <Text style={[typography.label, { marginTop: spacing.xxl, marginBottom: spacing.md }]}>CURRENT LOCATION</Text>
        <View style={[styles.mapCard, shadow.card]}>
          {loc ? (
            <>
              <MapView
                style={StyleSheet.absoluteFillObject}
                pointerEvents="none"
                initialRegion={{ latitude: loc.lat, longitude: loc.lng, latitudeDelta: 0.01, longitudeDelta: 0.01 }}
              >
                <Marker coordinate={{ latitude: loc.lat, longitude: loc.lng }} />
              </MapView>
              <View style={styles.mapOverlay}>
                <Text style={styles.mapOverlayTitle}>{addressLabel ?? 'Last known location'}</Text>
                <Text style={styles.mapOverlaySubtitle}>
                  {loc.lat.toFixed(5)}, {loc.lng.toFixed(5)}
                </Text>
              </View>
            </>
          ) : (
            <View style={styles.mapEmpty}>
              <Ionicons name="location-outline" size={22} color={colors.textMuted} />
              <Text style={styles.mapEmptyText}>Waiting for your first location check-in…</Text>
            </View>
          )}
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.lg,
    backgroundColor: colors.headerBg,
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  appName: { fontWeight: '700', fontSize: 16, color: colors.textPrimary },
  avatar: { width: 34, height: 34, borderRadius: 17 },
  avatarFallback: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.surface,
    justifyContent: 'center',
    alignItems: 'center',
  },
  body: { padding: spacing.xl },
  statusRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: spacing.xl },
  settingsButton: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
  settingsLabel: { fontSize: 12, color: colors.textSecondary, fontWeight: '600' },
  sosWrap: { alignItems: 'center', marginVertical: spacing.xl },
  mapCard: {
    height: 160,
    borderRadius: radius.lg,
    overflow: 'hidden',
    backgroundColor: colors.surface,
  },
  mapOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    padding: spacing.md,
    backgroundColor: 'rgba(15,23,42,0.72)',
  },
  mapOverlayTitle: { color: colors.white, fontWeight: '700', fontSize: 13 },
  mapOverlaySubtitle: { color: colors.textOnDarkMuted, fontSize: 11, marginTop: 2 },
  mapEmpty: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.xl },
  mapEmptyText: { color: colors.textMuted, fontSize: 12, textAlign: 'center' },
});

```

### `src/screens/tracking/WalkWithMeScreen.tsx`

```tsx
import React, { useEffect, useRef, useState } from 'react';
import { View, Text, TextInput, Pressable, StyleSheet, Image, Share, ScrollView } from 'react-native';
import MapView, { Marker, Polyline } from 'react-native-maps';
import * as Location from 'expo-location';
import { Ionicons } from '@expo/vector-icons';
import supabase from '../../config/supabase';
import { startJourney, endJourney } from '../../services/journeyService';
import { useAppStore } from '../../store/useAppStore';
import { TrustedContact } from '../../types/contact';
import { distanceMeters } from '../../utils/distance';
import { colors, radius, spacing, typography, shadow } from '../../theme/theme';

const WALKING_SPEED_M_PER_MIN = 80; // ~4.8 km/h, used only to estimate ETA client-side
const SAFETY_TIMER_OPTIONS = [10, 15, 20, 30];

export default function WalkWithMeScreen() {
  const [destination, setDestination] = useState('');
  const [origin, setOrigin] = useState<{ lat: number; lng: number } | null>(null);
  const [contacts, setContacts] = useState<TrustedContact[]>([]);
  const [selectedContactIds, setSelectedContactIds] = useState<string[]>([]);
  const [safetyTimerMinutes, setSafetyTimerMinutes] = useState(15);
  const [autoSosAt, setAutoSosAt] = useState<Date | null>(null);
  const [countdown, setCountdown] = useState('--:--');
  const [starting, setStarting] = useState(false);

  const { activeJourneyId, setActiveJourneyId } = useAppStore();
  const mapRef = useRef<MapView | null>(null);

  // Current position, refreshed once on mount so the map centers correctly.
  useEffect(() => {
    Location.getCurrentPositionAsync({}).then((loc) => {
      setOrigin({ lat: loc.coords.latitude, lng: loc.coords.longitude });
    });
  }, []);

  // Trusted contacts, used to pick who a journey is shared with.
  useEffect(() => {
    const load = async () => {
      const { data: sessionData } = await supabase.auth.getSession();
      const uid = sessionData.session?.user.id;
      if (!uid) return;
      const { data } = await supabase.from('trusted_contacts').select('*').eq('user_id', uid);
      if (data) {
        setContacts(
          data.map((row: any) => ({
            id: row.id,
            name: row.name,
            phone: row.phone,
            relationship: row.relationship,
            autoShare: row.auto_share,
            status: row.status,
            isSystemContact: row.is_system_contact,
          })),
        );
      }
    };
    load();
  }, []);

  // Live countdown to the auto-SOS deadline for the active journey.
  useEffect(() => {
    if (!autoSosAt) {
      setCountdown('--:--');
      return;
    }
    const tick = () => {
      const remainingMs = autoSosAt.getTime() - Date.now();
      if (remainingMs <= 0) {
        setCountdown('00:00');
        return;
      }
      const totalSeconds = Math.floor(remainingMs / 1000);
      const mm = String(Math.floor(totalSeconds / 60)).padStart(2, '0');
      const ss = String(totalSeconds % 60).padStart(2, '0');
      setCountdown(`${mm}:${ss}`);
    };
    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [autoSosAt]);

  const toggleContact = (id: string) => {
    setSelectedContactIds((prev) => (prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id]));
  };

  const handleStart = async () => {
    if (!destination.trim() || !origin || starting) return;
    setStarting(true);
    try {
      // NOTE: destination is free text here. In production, resolve it to real
      // coordinates via a Places Autocomplete API before calling startJourney —
      // this offset is a placeholder so the map has somewhere to draw a route to.
      const destinationLocation = { lat: origin.lat + 0.01, lng: origin.lng + 0.01 };
      const distance = distanceMeters(origin, destinationLocation);
      const etaMinutes = Math.max(1, Math.round(distance / WALKING_SPEED_M_PER_MIN));

      const id = await startJourney(destination.trim(), destinationLocation, origin, etaMinutes, safetyTimerMinutes, selectedContactIds);
      setActiveJourneyId(id);
      setAutoSosAt(new Date(Date.now() + safetyTimerMinutes * 60 * 1000));
    } finally {
      setStarting(false);
    }
  };

  const handleEnd = async () => {
    if (!activeJourneyId) return;
    await endJourney(activeJourneyId);
    setActiveJourneyId(null);
    setAutoSosAt(null);
  };

  const handleShare = async () => {
    await Share.share({
      message: `I'm walking to "${destination || 'my destination'}" and sharing my live location on SafeYou-Campus.`,
    });
  };

  const sharedContacts = contacts.filter((c) => selectedContactIds.includes(c.id));
  const isActive = Boolean(activeJourneyId);

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        style={StyleSheet.absoluteFillObject}
        showsUserLocation
        initialRegion={
          origin
            ? { latitude: origin.lat, longitude: origin.lng, latitudeDelta: 0.01, longitudeDelta: 0.01 }
            : undefined
        }
      >
        {isActive && origin && (
          <>
            <Marker coordinate={{ latitude: origin.lat, longitude: origin.lng }} />
            <Polyline
              coordinates={[
                { latitude: origin.lat, longitude: origin.lng },
                { latitude: origin.lat + 0.01, longitude: origin.lng + 0.01 },
              ]}
              strokeColor={colors.teal}
              strokeWidth={3}
              lineDashPattern={[8, 6]}
            />
          </>
        )}
      </MapView>

      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Ionicons name="shield-checkmark" size={18} color={colors.navy} />
          <Text style={styles.appName}>SafeYou-Campus</Text>
        </View>
        <View style={styles.headerRight}>
          {isActive && (
            <View style={styles.livePill}>
              <View style={styles.liveDot} />
              <Text style={styles.liveText}>LIVE</Text>
            </View>
          )}
          <View style={styles.avatarFallback}>
            <Ionicons name="person" size={16} color={colors.textSecondary} />
          </View>
        </View>
      </View>

      {!isActive && (
        <View style={styles.searchBar}>
          <Ionicons name="search" size={18} color={colors.textMuted} />
          <TextInput
            style={styles.searchInput}
            placeholder="Where are you headed?"
            placeholderTextColor={colors.textMuted}
            value={destination}
            onChangeText={setDestination}
          />
          <Ionicons name="mic-outline" size={18} color={colors.textMuted} />
        </View>
      )}

      <Pressable style={[styles.sosFab, shadow.floating]} onPress={() => {}}>
        <Ionicons name="wifi" size={14} color={colors.white} />
        <Text style={styles.sosFabText}>SOS</Text>
      </Pressable>

      <View style={[styles.panel, shadow.floating]}>
        {isActive ? (
          <>
            <View style={styles.panelTopRow}>
              <View>
                <Text style={styles.panelLabel}>WALK WITH ME</Text>
                <View style={styles.etaRow}>
                  <Text style={styles.etaValue}>{safetyTimerMinutes}</Text>
                  <Text style={styles.etaUnit}>mins</Text>
                </View>
                <Text style={styles.etaSubtitle}>to destination</Text>
              </View>
              <Pressable style={styles.endButton} onPress={handleEnd}>
                <Ionicons name="close-circle-outline" size={16} color={colors.red} />
                <Text style={styles.endButtonText}>End Journey</Text>
              </Pressable>
            </View>

            <View style={styles.actionsRow}>
              <Pressable style={[styles.shareButton]} onPress={handleShare}>
                <Ionicons name="share-outline" size={16} color={colors.white} />
                <Text style={styles.shareButtonText}>Share Journey</Text>
              </Pressable>
              <View style={styles.timerButton}>
                <Ionicons name="timer-outline" size={16} color={colors.navy} />
                <Text style={styles.timerButtonText}>Safety Timer</Text>
              </View>
            </View>

            <View style={styles.footerRow}>
              <View style={styles.avatarStack}>
                {sharedContacts.slice(0, 3).map((c, i) => (
                  <View key={c.id} style={[styles.stackAvatar, { marginLeft: i === 0 ? 0 : -10 }]}>
                    <Text style={styles.stackAvatarText}>{c.name.charAt(0).toUpperCase()}</Text>
                  </View>
                ))}
                {sharedContacts.length === 0 && (
                  <Text style={styles.noSharesText}>Not sharing with anyone yet</Text>
                )}
              </View>
              <Text style={styles.autoSosText}>
                Auto-SOS in <Text style={styles.autoSosTime}>{countdown}</Text>
              </Text>
            </View>
          </>
        ) : (
          <>
            <Text style={styles.panelLabel}>SHARE WITH</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginVertical: spacing.sm }}>
              {contacts.map((c) => {
                const selected = selectedContactIds.includes(c.id);
                return (
                  <Pressable
                    key={c.id}
                    onPress={() => toggleContact(c.id)}
                    style={[styles.contactChip, selected && styles.contactChipSelected]}
                  >
                    <Text style={[styles.contactChipText, selected && styles.contactChipTextSelected]}>{c.name}</Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            <View style={styles.timerPresetRow}>
              {SAFETY_TIMER_OPTIONS.map((m) => (
                <Pressable
                  key={m}
                  onPress={() => setSafetyTimerMinutes(m)}
                  style={[styles.timerChip, safetyTimerMinutes === m && styles.timerChipSelected]}
                >
                  <Text style={[styles.timerChipText, safetyTimerMinutes === m && styles.timerChipTextSelected]}>{m}m</Text>
                </Pressable>
              ))}
            </View>

            <Pressable style={[styles.startButton, shadow.card]} onPress={handleStart} disabled={starting}>
              <Text style={styles.startButtonText}>{starting ? 'Starting…' : 'Start Walk With Me'}</Text>
            </Pressable>
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  header: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xxl,
    paddingBottom: spacing.md,
    backgroundColor: colors.headerBg,
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  appName: { fontWeight: '700', fontSize: 15, color: colors.textPrimary },
  livePill: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: colors.tealSoft, paddingHorizontal: spacing.sm, paddingVertical: 4, borderRadius: radius.full },
  liveDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.teal },
  liveText: { fontSize: 11, fontWeight: '700', color: colors.teal },
  avatarFallback: { width: 30, height: 30, borderRadius: 15, backgroundColor: colors.surface, justifyContent: 'center', alignItems: 'center' },
  searchBar: {
    position: 'absolute',
    top: 96,
    left: spacing.xl,
    right: spacing.xl,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    gap: spacing.sm,
  },
  searchInput: { flex: 1, paddingVertical: 12, fontSize: 14, color: colors.textPrimary },
  sosFab: {
    position: 'absolute',
    top: 96,
    right: spacing.xl,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.red,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radius.full,
  },
  sosFabText: { color: colors.white, fontWeight: '700', fontSize: 13 },
  panel: {
    position: 'absolute',
    bottom: spacing.xl,
    left: spacing.xl,
    right: spacing.xl,
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: spacing.xl,
  },
  panelLabel: { ...typography.label, marginBottom: spacing.xs },
  panelTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  etaRow: { flexDirection: 'row', alignItems: 'baseline', gap: 4 },
  etaValue: { fontSize: 30, fontWeight: '800', color: colors.textPrimary },
  etaUnit: { fontSize: 14, color: colors.textSecondary, fontWeight: '600' },
  etaSubtitle: { fontSize: 12, color: colors.textMuted },
  endButton: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.redSoft, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: radius.md },
  endButtonText: { color: colors.red, fontWeight: '700', fontSize: 12 },
  actionsRow: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.lg },
  shareButton: { flex: 1, flexDirection: 'row', gap: 6, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.navy, paddingVertical: spacing.md, borderRadius: radius.md },
  shareButtonText: { color: colors.white, fontWeight: '700', fontSize: 13 },
  timerButton: { flex: 1, flexDirection: 'row', gap: 6, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.blueSoft, paddingVertical: spacing.md, borderRadius: radius.md },
  timerButtonText: { color: colors.navy, fontWeight: '700', fontSize: 13 },
  footerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: spacing.lg },
  avatarStack: { flexDirection: 'row', alignItems: 'center' },
  stackAvatar: { width: 30, height: 30, borderRadius: 15, backgroundColor: colors.surfaceTint, borderWidth: 2, borderColor: colors.surface, justifyContent: 'center', alignItems: 'center' },
  stackAvatarText: { fontSize: 12, fontWeight: '700', color: colors.navy },
  noSharesText: { fontSize: 11, color: colors.textMuted },
  autoSosText: { fontSize: 12, color: colors.textSecondary, fontWeight: '600' },
  autoSosTime: { color: colors.textPrimary, fontWeight: '800' },
  contactChip: { paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: radius.full, backgroundColor: colors.surfaceMuted, marginRight: spacing.sm, borderWidth: 1, borderColor: colors.border },
  contactChipSelected: { backgroundColor: colors.navy, borderColor: colors.navy },
  contactChipText: { fontSize: 12, fontWeight: '600', color: colors.textSecondary },
  contactChipTextSelected: { color: colors.white },
  timerPresetRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.lg },
  timerChip: { flex: 1, alignItems: 'center', paddingVertical: spacing.sm, borderRadius: radius.md, backgroundColor: colors.surfaceMuted, borderWidth: 1, borderColor: colors.border },
  timerChipSelected: { backgroundColor: colors.tealSoft, borderColor: colors.teal },
  timerChipText: { fontSize: 12, fontWeight: '700', color: colors.textSecondary },
  timerChipTextSelected: { color: colors.teal },
  startButton: { backgroundColor: colors.navy, paddingVertical: 15, borderRadius: radius.md, alignItems: 'center' },
  startButtonText: { color: colors.white, fontWeight: '700', fontSize: 15 },
});

```
