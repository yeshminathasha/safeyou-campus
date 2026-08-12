import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

type Action = { label: string; icon: keyof typeof Ionicons.glyphMap; onPress: () => void };

export default function QuickActionGrid({ actions }: { actions: Action[] }) {
  return (
    <View style={styles.grid}>
      {actions.map((a) => (
        <Pressable key={a.label} style={styles.item} onPress={a.onPress}>
          <Ionicons name={a.icon} size={20} color="#0F172A" />
          <Text style={styles.label}>{a.label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  item: { width: '47%', backgroundColor: '#EFF6FF', borderRadius: 10, padding: 14 },
  label: { marginTop: 8, fontWeight: '600', fontSize: 13 },
});
