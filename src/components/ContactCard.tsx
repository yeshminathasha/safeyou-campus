import React from 'react';
import { View, Text, Switch, StyleSheet } from 'react-native';
import { TrustedContact } from '../types/contact';

export default function ContactCard({
  contact,
  onToggleAutoShare,
}: {
  contact: TrustedContact;
  onToggleAutoShare: (v: boolean) => void;
}) {
  return (
    <View style={styles.card}>
      <View>
        <Text style={styles.name}>{contact.name}</Text>
        <Text style={styles.meta}>{contact.relationship} · {contact.status}</Text>
      </View>
      <Switch value={contact.autoShare} onValueChange={onToggleAutoShare} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 14, borderRadius: 10, backgroundColor: '#F8FAFC', marginBottom: 10 },
  name: { fontWeight: '600', fontSize: 15 },
  meta: { color: '#64748B', fontSize: 12, marginTop: 2 },
});
