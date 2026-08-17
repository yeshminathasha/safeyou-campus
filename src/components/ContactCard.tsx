import React from 'react';
import { View, Text, Switch, Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { TrustedContact } from '../types/contact';
import { colors, radii, spacing } from '../theme/colors';

export default function ContactCard({
  contact,
  onToggleAutoShare,
  onSetPrimary,
  onRemove,
}: {
  contact: TrustedContact;
  onToggleAutoShare: (v: boolean) => void;
  onSetPrimary?: () => void;
  onRemove?: () => void;
}) {
  const isVerified = contact.status === 'verified';
  return (
    <View style={[styles.card, contact.isPrimary && styles.cardPrimary]}>
      <View style={styles.avatar}>
        <Text style={styles.avatarText}>{contact.name.trim().charAt(0).toUpperCase() || '?'}</Text>
      </View>

      <View style={styles.body}>
        <View style={styles.nameRow}>
          <Text style={styles.name} numberOfLines={1}>{contact.name}</Text>
          {contact.isPrimary && (
            <View style={styles.primaryBadge}>
              <Ionicons name="star" size={10} color={colors.mintDark} />
              <Text style={styles.primaryBadgeText}>Primary</Text>
            </View>
          )}
        </View>
        <Text style={styles.meta}>{contact.relationship} · {contact.phone}</Text>
        <View style={styles.metaRow}>
          <View style={[styles.statusBadge, isVerified ? styles.statusVerified : styles.statusPending]}>
            <Text style={[styles.statusText, { color: isVerified ? colors.mintDark : colors.textMuted }]}>
              {isVerified ? 'Verified' : 'Awaiting verification'}
            </Text>
          </View>
          <Text style={styles.autoShareLabel}>Auto-share</Text>
        </View>
      </View>

      <View style={styles.actions}>
        <Switch
          value={contact.autoShare}
          onValueChange={onToggleAutoShare}
          trackColor={{ true: colors.mint, false: colors.borderStrong }}
          thumbColor="#FFFFFF"
        />
        {onRemove && (
          <Pressable onPress={onRemove} hitSlop={8} style={styles.iconButton}>
            <Ionicons name="trash-outline" size={18} color={colors.red} />
          </Pressable>
        )}
      </View>

      {onSetPrimary && !contact.isPrimary && (
        <Pressable style={styles.primaryButton} onPress={onSetPrimary}>
          <Ionicons name="star-outline" size={14} color={colors.mintDark} />
          <Text style={styles.primaryButtonText}>Set as primary</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: radii.lg,
    padding: spacing.lg,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardPrimary: { borderColor: colors.mint, backgroundColor: colors.mintFaint },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.mintSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  avatarText: { color: colors.mintDark, fontWeight: '700', fontSize: 16 },
  body: { flex: 1, marginRight: spacing.sm },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  name: { fontWeight: '700', fontSize: 15, color: colors.text, flexShrink: 1 },
  primaryBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: colors.mintSoft,
    borderRadius: radii.pill,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  primaryBadgeText: { color: colors.mintDark, fontSize: 10, fontWeight: '700' },
  meta: { color: colors.textMuted, fontSize: 12, marginTop: 3 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6 },
  statusBadge: { borderRadius: radii.pill, paddingHorizontal: 8, paddingVertical: 3 },
  statusVerified: { backgroundColor: colors.mintSoft },
  statusPending: { backgroundColor: colors.slateSoft },
  statusText: { fontSize: 10, fontWeight: '700' },
  autoShareLabel: { color: colors.textFaint, fontSize: 11 },
  actions: { alignItems: 'center', gap: 10 },
  iconButton: { padding: 4 },
  primaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    alignSelf: 'flex-start',
    marginTop: 10,
  },
  primaryButtonText: { color: colors.mintDark, fontSize: 12, fontWeight: '600' },
});