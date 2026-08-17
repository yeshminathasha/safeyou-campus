import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radii, spacing } from '../theme/colors';

type Action = { label: string; icon: keyof typeof Ionicons.glyphMap; onPress: () => void };

export default function QuickActionGrid({ actions }: { actions: Action[] }) {
  return (
    <View style={styles.grid}>
      {actions.map((a) => (
        <Pressable key={a.label} style={({ pressed }) => [styles.item, pressed && styles.itemPressed]} onPress={a.onPress}>
          <View style={styles.iconWrap}>
            <Ionicons name={a.icon} size={20} color={colors.mintDark} />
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
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.lg,
    padding: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  itemPressed: { backgroundColor: colors.cardMuted },
  iconWrap: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.mintFaint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: { fontWeight: '600', fontSize: 13, color: colors.text, flexShrink: 1 },
});