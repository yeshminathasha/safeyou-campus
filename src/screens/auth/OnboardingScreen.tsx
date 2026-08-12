import React, { useState } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import supabase from '../../config/supabase';
import { useAuthStore } from '../../store/useAuthStore';

const STEPS = [
  { title: 'Live location, only for safety', body: 'We check in every 60 seconds so trusted contacts can find you if something goes wrong.' },
  { title: 'Add your first trusted contact', body: 'You can add up to 5 people who get notified during an SOS or if you go unexpectedly offline.' },
  { title: "You're protected", body: 'Hold the SOS button for 3 seconds any time you need immediate help.' },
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

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{STEPS[step].title}</Text>
      <Text style={styles.body}>{STEPS[step].body}</Text>
      <Pressable style={styles.button} onPress={() => (isLast ? finish() : setStep(step + 1))}>
        <Text style={styles.buttonText}>{isLast ? "Let's go" : 'Next'}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 32, justifyContent: 'center', backgroundColor: 'white' },
  title: { fontSize: 24, fontWeight: '700', marginBottom: 12 },
  body: { fontSize: 16, color: '#475569', marginBottom: 32 },
  button: { backgroundColor: '#0F172A', padding: 16, borderRadius: 8, alignItems: 'center' },
  buttonText: { color: 'white', fontWeight: '600' },
});