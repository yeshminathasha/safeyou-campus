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