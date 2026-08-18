import React, { useEffect, useRef, useState } from 'react';
import { Pressable, Text, StyleSheet, Animated, Easing, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { triggerSOS, SelectedContact } from '../services/sosService';
import { useResponsive } from '../utils/responsive';
import { colors, radius } from '../theme';

const HOLD_MS = 3000;

export default function SOSButton({
  contact,
  incidentType,
  userFullName,
  notifyPolice,
  notifyHospital,
}: {
  contact: SelectedContact | null;
  incidentType: string;
  userFullName: string;
  notifyPolice: boolean;
  notifyHospital: boolean;
}) {
  const { sosButtonSize: SIZE } = useResponsive();
  const iconSize = Math.round(SIZE * 0.183);

  const [holding, setHolding] = useState(false);
  const [sending, setSending] = useState(false);

  const timer  = useRef<ReturnType<typeof setTimeout> | null>(null);
  const progress = useRef(new Animated.Value(0)).current;

  // Idle pulse — runs continuously while not holding/sending.
  const pulse = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1.12, duration: 1100, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 1,    duration: 1100, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  const startHold = () => {
    if (!contact) {
      Alert.alert('No trusted contact set', 'Add a trusted contact in Settings first, or select one below.');
      return;
    }
    setHolding(true);
    progress.setValue(0);
    Animated.timing(progress, { toValue: 1, duration: HOLD_MS, easing: Easing.linear, useNativeDriver: false }).start();
    timer.current = setTimeout(async () => {
      setHolding(false);
      setSending(true);
      try {
        const result = await triggerSOS(contact, incidentType, userFullName, notifyPolice, notifyHospital);
        if (result.mode === 'offline-sms') {
          Alert.alert('SOS sent via SMS', `You're offline — an SMS was opened for ${contact.name}. Tap Send in Messages to complete it.`);
        }
      } catch (err: any) {
        Alert.alert('SOS failed to send', err.message ?? 'Please try again or call campus security directly.');
      } finally {
        setSending(false);
      }
    }, HOLD_MS);
  };

  const cancelHold = () => {
    if (timer.current) clearTimeout(timer.current);
    Animated.timing(progress, { toValue: 0, duration: 200, useNativeDriver: false }).start();
    setHolding(false);
  };

  const ringScale   = progress.interpolate({ inputRange: [0, 1], outputRange: [1, 1.18] });
  const ringOpacity = progress.interpolate({ inputRange: [0, 1], outputRange: [0, 0.35] });

  // While holding we freeze the idle pulse at scale=1 by animating the
  // pulse value to 1 immediately. This avoids mixing drivers.
  useEffect(() => {
    if (holding) {
      Animated.timing(pulse, { toValue: 1, duration: 150, useNativeDriver: true }).start();
    }
  }, [holding, pulse]);

  return (
    // Outer view — idle pulse animation (native driver ✓)
    <Animated.View style={{ transform: [{ scale: pulse }] }}>
      {/* Expanding ring during hold (non-native driver for radius interpolation) */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.ambientRing,
          { transform: [{ scale: ringScale }], opacity: ringOpacity },
        ]}
      />
      <Pressable
        onPressIn={startHold}
        onPressOut={cancelHold}
        disabled={sending}
        style={[styles.button, { width: SIZE, height: SIZE }]}
      >
        <Ionicons
          name={sending ? 'hourglass' : 'alert'}
          size={iconSize}
          color={colors.white}
          style={{ marginBottom: 6 }}
        />
        <Text style={styles.text}>
          {sending ? 'Sending SOS…' : holding ? 'Keep Holding…' : 'HOLD FOR SOS'}
        </Text>
        <Text style={styles.subtext}>
          {sending ? 'Alerting contacts' : contact ? `To: ${contact.name}` : 'No contact selected'}
        </Text>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  ambientRing: {
    position: 'absolute', top: -14, left: -14, right: -14, bottom: -14,
    borderRadius: radius.full, backgroundColor: colors.danger,
  },
  button: {
    borderRadius: radius.full, backgroundColor: colors.danger,
    justifyContent: 'center', alignItems: 'center',
    shadowColor: colors.danger, shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.35, shadowRadius: 20, elevation: 10,
  },
  text:    { color: colors.white, fontWeight: '800', fontSize: 17, letterSpacing: 0.3 },
  subtext: { color: '#FFD9D3', fontSize: 11, marginTop: 6, fontWeight: '600' },
});