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