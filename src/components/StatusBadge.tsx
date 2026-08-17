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