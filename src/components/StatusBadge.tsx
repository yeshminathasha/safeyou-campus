import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

export default function StatusBadge({ status }: { status: 'safe' | 'sos' | 'offline-suspected' }) {
  const color = status === 'safe' ? '#16A34A' : status === 'sos' ? '#DC2626' : '#CA8A04';
  const label = status === 'safe' ? 'Safe' : status === 'sos' ? 'SOS Active' : 'Checking in...';
  return (
    <View style={[styles.badge, { backgroundColor: color + '22' }]}>
      <View style={[styles.dot, { backgroundColor: color }]} />
      <Text style={[styles.text, { color }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 20 },
  dot: { width: 8, height: 8, borderRadius: 4, marginRight: 6 },
  text: { fontWeight: '600', fontSize: 13 },
});
