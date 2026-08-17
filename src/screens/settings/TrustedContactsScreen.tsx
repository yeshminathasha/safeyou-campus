import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  FlatList,
  StyleSheet,
  Alert,
  Modal,
  Switch,
  ActivityIndicator,
  SafeAreaView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Contacts from 'expo-contacts';
import type { RealtimeChannel } from '@supabase/supabase-js';
import supabase from '../../config/supabase';
import {
  addTrustedContact,
  removeTrustedContact,
  toggleAutoShare,
  setPrimaryContact,
  MAX_CONTACTS,
  fetchTrustedContacts,
} from '../../services/contactService';
import ContactCard from '../../components/ContactCard';
import { TrustedContact } from '../../types/contact';
import { colors, radii, spacing } from '../../theme/colors';

type PhoneContact = { id: string; name: string; phone: string };

export default function TrustedContactsScreen() {
  const [contacts, setContacts] = useState<TrustedContact[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [relationship, setRelationship] = useState('');
  const [adding, setAdding] = useState(false);

  const [bookOpen, setBookOpen] = useState(false);
  const [bookSearch, setBookSearch] = useState('');
  const [bookContacts, setBookContacts] = useState<PhoneContact[]>([]);
  const [bookLoading, setBookLoading] = useState(false);

  useEffect(() => {
    let channel: RealtimeChannel | null = null;
    let active = true;

    const load = async () => {
      const { data: sessionData } = await supabase.auth.getSession();
      const uid = sessionData.session?.user.id;
      if (!uid || !active) return;
      channel = supabase
        .channel(`trusted-contacts-${uid}`)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'trusted_contacts', filter: `user_id=eq.${uid}` }, (payload) => {
          if (!active) return;
          if (payload.eventType === 'DELETE') {
            const removedId = String((payload.old as Record<string, unknown>).id);
            setContacts((prev) => prev.filter((c) => c.id !== removedId));
            return;
          }
          const row = payload.new as Record<string, unknown>;
          const next: TrustedContact = {
            id: String(row.id),
            name: String(row.name ?? ''),
            phone: String(row.phone ?? ''),
            relationship: String(row.relationship ?? ''),
            autoShare: Boolean(row.auto_share),
            status: (row.status as TrustedContact['status']) ?? 'pending',
            isSystemContact: Boolean(row.is_system_contact),
            isPrimary: Boolean(row.is_primary),
          };
          setContacts((prev) => {
            const rest = prev.filter((c) => c.id !== next.id);
            return [next, ...rest];
          });
        })
        .subscribe();

      try {
        const data = await fetchTrustedContacts();
        if (active) setContacts(data);
      } catch (err: any) {
        Alert.alert('Could not load contacts', err.message);
      } finally {
        if (active) setLoading(false);
      }
    };
    load();

    return () => {
      active = false;
      if (channel) supabase.removeChannel(channel);
    };
  }, []);

  const primaryCount = contacts.filter((c) => c.isPrimary).length;

  const handleAdd = async (cName: string, cPhone: string, cRelationship: string) => {
    if (!cName.trim() || !cPhone.trim()) {
      Alert.alert('Missing info', 'Enter a name and phone number.');
      return false;
    }
    setAdding(true);
    try {
      await addTrustedContact(cName.trim(), cPhone.trim(), cRelationship.trim() || 'Contact');
      setName('');
      setPhone('');
      setRelationship('');
      setModalOpen(false);
      return true;
    } catch (err: any) {
      Alert.alert('Could not add contact', err.message);
      return false;
    } finally {
      setAdding(false);
    }
  };

  const openContactBook = async () => {
    try {
      const { status } = await Contacts.requestPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission needed', 'Allow contact access to import trusted contacts.');
        return;
      }
      setBookOpen(true);
      setBookLoading(true);
      const { data } = await Contacts.getContactsAsync({
        fields: [Contacts.Fields.Name, Contacts.Fields.PhoneNumbers],
        sort: Contacts.SortTypes.FirstName,
      });
      const usable: PhoneContact[] = (data ?? [])
        .filter((c) => c.name && c.phoneNumbers && c.phoneNumbers.length > 0)
        .map((c) => ({
          id: c.id ?? `${c.name}`,
          name: c.name ?? 'Unknown',
          phone: (c.phoneNumbers?.[0].number ?? '').replace(/\s/g, ''),
        }))
        .filter((c) => c.phone.length > 0);
      setBookContacts(usable);
      setBookLoading(false);
    } catch (err: any) {
      setBookOpen(false);
      Alert.alert('Contacts unavailable', err.message);
    }
  };

  const filteredBook = useCallback(() => {
    const q = bookSearch.trim().toLowerCase();
    if (!q) return bookContacts;
    return bookContacts.filter((c) => c.name.toLowerCase().includes(q) || c.phone.includes(q));
  }, [bookContacts, bookSearch]);

  const importContact = (c: PhoneContact) => {
    setBookOpen(false);
    setBookSearch('');
    setName(c.name);
    setPhone(c.phone);
    setRelationship('Contact');
    setModalOpen(true);
  };

  const handleRemove = (contact: TrustedContact) => {
    Alert.alert('Remove contact?', `${contact.name} will no longer receive SOS alerts.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          try {
            await removeTrustedContact(contact.id);
          } catch (err: any) {
            Alert.alert('Remove failed', err.message);
          }
        },
      },
    ]);
  };

  const atLimit = contacts.length >= MAX_CONTACTS;

  return (
    <SafeAreaView style={styles.safe}>
      <FlatList
        style={styles.container}
        contentContainerStyle={{ padding: spacing.xl, paddingBottom: 120 }}
        data={contacts}
        keyExtractor={(item) => item.id}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <>
            <View style={styles.headerRow}>
              <View>
                <Text style={styles.title}>Trusted Contacts</Text>
                <Text style={styles.subtitle}>These people are alerted when you need help.</Text>
              </View>
              <View style={styles.headerIcon}>
                <Ionicons name="people" size={22} color={colors.mintDark} />
              </View>
            </View>

            <View style={styles.summaryRow}>
              <View style={styles.summaryCard}>
                <Text style={styles.summaryValue}>{contacts.length}<Text style={styles.summaryUnit}>/{MAX_CONTACTS}</Text></Text>
                <Text style={styles.summaryLabel}>Contacts added</Text>
              </View>
              <View style={styles.summaryCard}>
                <Text style={styles.summaryValue}>{primaryCount || '—'}</Text>
                <Text style={styles.summaryLabel}>Primary contact</Text>
              </View>
              <View style={styles.summaryCard}>
                <Text style={styles.summaryValue}>{contacts.filter((c) => c.autoShare).length}</Text>
                <Text style={styles.summaryLabel}>Auto-share on</Text>
              </View>
            </View>

            <View style={styles.campusCard}>
              <View style={styles.campusIcon}>
                <Ionicons name="shield-checkmark" size={22} color={colors.mintDark} />
              </View>
              <View style={styles.campusTextWrap}>
                <Text style={styles.campusTitle}>Campus Security</Text>
                <Text style={styles.campusSub}>Always notified during SOS — no setup needed.</Text>
              </View>
              <Pressable style={styles.campusCall} onPress={() => Alert.alert('Campus Security', 'Calling 0112 555 888…')}>
                <Ionicons name="call" size={16} color={colors.mintDark} />
              </Pressable>
            </View>

            <Text style={styles.sectionLabel}>Your Contacts</Text>
            {atLimit && (
              <View style={styles.limitBanner}>
                <Ionicons name="information-circle" size={16} color={colors.textSecondary} />
                <Text style={styles.limitText}>You've reached the {MAX_CONTACTS}-contact limit. Remove one to add another.</Text>
              </View>
            )}
          </>
        }
        renderItem={({ item }) => (
          <ContactCard
            contact={item}
            onToggleAutoShare={(v) => toggleAutoShare(item.id, v)}
            onSetPrimary={() => setPrimaryContact(item.id)}
            onRemove={() => handleRemove(item)}
          />
        )}
        ListEmptyComponent={
          loading ? (
            <ActivityIndicator color={colors.mint} style={{ marginTop: 48 }} />
          ) : (
            <View style={styles.empty}>
              <Ionicons name="people-outline" size={40} color={colors.textFaint} />
              <Text style={styles.emptyTitle}>No contacts yet</Text>
              <Text style={styles.emptyBody}>Tap + to add a contact manually or import straight from your phone book.</Text>
            </View>
          )
        }
      />

      <Pressable style={[styles.fab, atLimit && styles.fabDisabled]} onPress={() => (atLimit ? Alert.alert('Limit reached', `You can have up to ${MAX_CONTACTS} trusted contacts.`) : setModalOpen(true))}>
        <Ionicons name="person-add" size={24} color="#FFFFFF" />
      </Pressable>

      <Modal visible={modalOpen} transparent animationType="slide" onRequestClose={() => setModalOpen(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Add Trusted Contact</Text>
              <Pressable onPress={() => setModalOpen(false)} hitSlop={8}>
                <Ionicons name="close" size={22} color={colors.textMuted} />
              </Pressable>
            </View>

            <Pressable style={styles.importButton} onPress={openContactBook}>
              <Ionicons name="book-outline" size={18} color={colors.mintDark} />
              <Text style={styles.importButtonText}>Import from contacts</Text>
            </Pressable>

            <TextInput style={styles.input} placeholder="Full name" placeholderTextColor={colors.textFaint} value={name} onChangeText={setName} />
            <TextInput style={styles.input} placeholder="Phone (+94…)" placeholderTextColor={colors.textFaint} value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
            <TextInput style={styles.input} placeholder="Relationship (Mom, Roommate…)" placeholderTextColor={colors.textFaint} value={relationship} onChangeText={setRelationship} />

            <Pressable style={[styles.modalAddButton, adding && styles.modalAddDisabled]} onPress={() => handleAdd(name, phone, relationship)} disabled={adding}>
              {adding ? <ActivityIndicator size="small" color="#FFFFFF" /> : <Text style={styles.modalAddText}>Add Contact</Text>}
            </Pressable>
          </View>
        </View>
      </Modal>

      <Modal visible={bookOpen} transparent animationType="slide" onRequestClose={() => setBookOpen(false)}>
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalSheet, styles.bookSheet]}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Import from Phone Book</Text>
              <Pressable onPress={() => setBookOpen(false)} hitSlop={8}>
                <Ionicons name="close" size={22} color={colors.textMuted} />
              </Pressable>
            </View>

            <View style={styles.bookSearchRow}>
              <Ionicons name="search" size={16} color={colors.textMuted} />
              <TextInput
                style={styles.bookSearchInput}
                placeholder="Search contacts…"
                placeholderTextColor={colors.textFaint}
                value={bookSearch}
                onChangeText={setBookSearch}
              />
            </View>

            {bookLoading ? (
              <ActivityIndicator color={colors.mint} style={{ marginTop: 40 }} />
            ) : (
              <FlatList
                style={{ marginTop: spacing.md }}
                data={filteredBook()}
                keyExtractor={(item) => item.id}
                showsVerticalScrollIndicator={false}
                renderItem={({ item }) => (
                  <Pressable style={styles.bookRow} onPress={() => importContact(item)}>
                    <View style={styles.bookAvatar}>
                      <Text style={styles.bookAvatarText}>{item.name.charAt(0).toUpperCase()}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.bookName} numberOfLines={1}>{item.name}</Text>
                      <Text style={styles.bookPhone}>{item.phone}</Text>
                    </View>
                    <Ionicons name="add-circle" size={22} color={colors.mint} />
                  </Pressable>
                )}
                ListEmptyComponent={<Text style={styles.emptyBody}>No contacts with phone numbers found.</Text>}
              />
            )}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  container: { flex: 1, backgroundColor: colors.background },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.xl },
  title: { fontSize: 24, fontWeight: '800', color: colors.text },
  subtitle: { color: colors.textSecondary, fontSize: 13, marginTop: 2 },
  headerIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.mintSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryRow: { flexDirection: 'row', gap: spacing.md, marginBottom: spacing.lg },
  summaryCard: {
    flex: 1,
    backgroundColor: colors.card,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: spacing.lg,
    alignItems: 'center',
  },
  summaryValue: { fontSize: 20, fontWeight: '800', color: colors.text },
  summaryUnit: { fontSize: 13, color: colors.textFaint, fontWeight: '600' },
  summaryLabel: { fontSize: 11, color: colors.textMuted, marginTop: 4 },
  campusCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.mintFaint,
    borderWidth: 1,
    borderColor: colors.mint,
    borderRadius: radii.lg,
    padding: spacing.lg,
    marginBottom: spacing.xl,
  },
  campusIcon: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.mintSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  campusTextWrap: { flex: 1 },
  campusTitle: { fontSize: 15, fontWeight: '700', color: colors.text },
  campusSub: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  campusCall: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: spacing.sm,
  },
  limitBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.amberSoft,
    borderRadius: radii.md,
    padding: spacing.md,
    marginBottom: spacing.lg,
  },
  limitText: { flex: 1, fontSize: 12, color: colors.textSecondary, fontWeight: '600' },
  empty: { alignItems: 'center', marginTop: 48, gap: 8, paddingHorizontal: spacing.xl },
  emptyTitle: { fontSize: 16, fontWeight: '700', color: colors.text },
  emptyBody: { fontSize: 13, color: colors.textMuted, textAlign: 'center', lineHeight: 19 },
  fab: {
    position: 'absolute',
    right: spacing.xl,
    bottom: 28,
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: colors.mint,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.mintDark,
    shadowOpacity: 0.4,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
  },
  fabDisabled: { backgroundColor: colors.textFaint },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(15,23,42,0.5)', justifyContent: 'flex-end' },
  modalSheet: {
    backgroundColor: colors.card,
    borderTopLeftRadius: radii.xl,
    borderTopRightRadius: radii.xl,
    padding: spacing.xl,
    paddingBottom: 40,
    maxHeight: '75%',
  },
  bookSheet: { minHeight: '60%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.xl },
  modalTitle: { fontSize: 18, fontWeight: '800', color: colors.text },
  importButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    backgroundColor: colors.mintFaint,
    borderWidth: 1,
    borderColor: colors.mint,
    borderRadius: radii.md,
    paddingVertical: spacing.md,
    marginBottom: spacing.lg,
  },
  importButtonText: { color: colors.mintDark, fontWeight: '700', fontSize: 14 },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    fontSize: 14,
    color: colors.text,
    backgroundColor: colors.cardMuted,
    marginBottom: spacing.md,
  },
  modalAddButton: {
    backgroundColor: colors.text,
    borderRadius: radii.md,
    paddingVertical: spacing.lg,
    alignItems: 'center',
    marginTop: spacing.sm,
  },
  modalAddDisabled: { opacity: 0.6 },
  modalAddText: { color: '#FFFFFF', fontWeight: '700', fontSize: 15 },
  bookSearchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.cardMuted,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
  },
  bookSearchInput: { flex: 1, paddingVertical: 10, fontSize: 14, color: colors.text },
  bookRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  bookAvatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.mintSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bookAvatarText: { color: colors.mintDark, fontWeight: '700', fontSize: 14 },
  bookName: { fontSize: 14, fontWeight: '600', color: colors.text },
  bookPhone: { fontSize: 12, color: colors.textMuted, marginTop: 1 },
});