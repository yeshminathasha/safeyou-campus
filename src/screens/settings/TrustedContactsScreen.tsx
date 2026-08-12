import React, { useEffect, useState } from 'react';
import { View, Text, TextInput, Pressable, FlatList, StyleSheet, Alert } from 'react-native';
import type { RealtimeChannel } from '@supabase/supabase-js';
import supabase from '../../config/supabase';
import { addTrustedContact, toggleAutoShare, removeTrustedContact } from '../../services/contactService';
import ContactCard from '../../components/ContactCard';
import { TrustedContact } from '../../types/contact';

function toTrustedContact(row: Record<string, unknown>): TrustedContact {
  return {
    id: String(row.id),
    name: String(row.name ?? ''),
    phone: String(row.phone ?? ''),
    relationship: String(row.relationship ?? ''),
    autoShare: Boolean(row.auto_share),
    status: (row.status as TrustedContact['status']) ?? 'pending',
    isSystemContact: Boolean(row.is_system_contact),
  };
}

export default function TrustedContactsScreen() {
  const [contacts, setContacts] = useState<TrustedContact[]>([]);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [relationship, setRelationship] = useState('');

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
          if (payload.eventType === 'DELETE') {
            const removedId = String((payload.old as Record<string, unknown>).id);
            setContacts((prev) => prev.filter((c) => c.id !== removedId));
          } else {
            const row = toTrustedContact(payload.new as Record<string, unknown>);
            setContacts((prev) => {
              const rest = prev.filter((c) => c.id !== row.id);
              return [row, ...rest];
            });
          }
        })
        .subscribe();

      const { data } = await supabase
        .from('trusted_contacts')
        .select('*')
        .eq('user_id', uid)
        .order('added_at', { ascending: false });
      if (active && data) setContacts(data.map(toTrustedContact));
    };
    load();

    return () => {
      active = false;
      if (channel) supabase.removeChannel(channel);
    };
  }, []);

  const handleAdd = async () => {
    if (!name || !phone) {
      Alert.alert('Missing info', 'Enter a name and phone number.');
      return;
    }
    await addTrustedContact(name, phone, relationship || 'Contact');
    setName('');
    setPhone('');
    setRelationship('');
  };

  return (
    <FlatList
      style={styles.container}
      contentContainerStyle={{ padding: 20 }}
      data={contacts}
      keyExtractor={(item) => item.id}
      ListHeaderComponent={
        <View style={styles.form}>
          <Text style={styles.title}>Trusted Contacts</Text>
          <TextInput style={styles.input} placeholder="Name" value={name} onChangeText={setName} />
          <TextInput style={styles.input} placeholder="Phone (+94...)" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
          <TextInput style={styles.input} placeholder="Relationship (e.g. Mom, Roommate)" value={relationship} onChangeText={setRelationship} />
          <Pressable style={styles.addButton} onPress={handleAdd}>
            <Text style={styles.addButtonText}>Add Contact</Text>
          </Pressable>
        </View>
      }
      renderItem={({ item }) => (
        <ContactCard contact={item} onToggleAutoShare={(v) => toggleAutoShare(item.id, v)} />
      )}
    />
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: 'white' },
  form: { marginBottom: 20, gap: 10 },
  title: { fontSize: 20, fontWeight: '700', marginBottom: 10 },
  input: { borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 8, padding: 12 },
  addButton: { backgroundColor: '#0F172A', padding: 14, borderRadius: 8, alignItems: 'center' },
  addButtonText: { color: 'white', fontWeight: '600' },
});
