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