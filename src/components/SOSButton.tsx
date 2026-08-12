import React, { useRef, useState } from 'react';
import { Pressable, Text, StyleSheet, Animated } from 'react-native';
import { triggerSOS } from '../services/sosService';

export default function SOSButton() {
  const [holding, setHolding] = useState(false);
  const timer = useRef<NodeJS.Timeout | null>(null);
  const progress = useRef(new Animated.Value(0)).current;

  const startHold = () => {
    setHolding(true);
    Animated.timing(progress, { toValue: 1, duration: 3000, useNativeDriver: false }).start();
    timer.current = setTimeout(async () => {
      await triggerSOS();
      setHolding(false);
    }, 3000);
  };

  const cancelHold = () => {
    if (timer.current) clearTimeout(timer.current);
    progress.stopAnimation();
    progress.setValue(0);
    setHolding(false);
  };

  return (
    <Pressable onPressIn={startHold} onPressOut={cancelHold} style={styles.button}>
      <Text style={styles.text}>{holding ? 'Keep Holding...' : 'HOLD TO SOS'}</Text>
      <Text style={styles.subtext}>3 SECOND DELAY</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 220, height: 220, borderRadius: 110,
    backgroundColor: '#DC2626', justifyContent: 'center', alignItems: 'center',
  },
  text: { color: 'white', fontWeight: '700', fontSize: 18 },
  subtext: { color: '#FCA5A5', fontSize: 12, marginTop: 4 },
});