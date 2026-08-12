import React, { useState } from 'react';
import { View, Text, TextInput, Pressable, StyleSheet, Switch, Alert, ScrollView } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { submitIncident } from '../../services/incidentService';
import { IncidentType } from '../../types/incident';

const TYPES: IncidentType[] = ['harassment', 'stalking', 'ragging', 'unsafe-area', 'hazard', 'other'];

export default function ReportIncidentScreen() {
  const [type, setType] = useState<IncidentType>('harassment');
  const [description, setDescription] = useState('');
  const [anonymous, setAnonymous] = useState(true);
  const [mediaUris, setMediaUris] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images });
    if (!result.canceled) setMediaUris((prev) => [...prev, result.assets[0].uri]);
  };

  const handleSubmit = async () => {
    if (!description.trim()) {
      Alert.alert('Add details', 'Please describe what happened.');
      return;
    }
    setSubmitting(true);
    try {
      const loc = await Location.getCurrentPositionAsync({});
      await submitIncident(
        type,
        description,
        { lat: loc.coords.latitude, lng: loc.coords.longitude },
        anonymous,
        mediaUris,
      );
      Alert.alert('Report submitted', 'Campus security has been notified.');
      setDescription('');
      setMediaUris([]);
    } catch (err: any) {
      Alert.alert('Submission failed', err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 20 }}>
      <Text style={styles.title}>Report Incident</Text>

      <View style={styles.row}>
        <Text style={styles.label}>Keep me anonymous</Text>
        <Switch value={anonymous} onValueChange={setAnonymous} />
      </View>

      <Text style={styles.sectionLabel}>Incident Type</Text>
      <View style={styles.typeGrid}>
        {TYPES.map((t) => (
          <Pressable
            key={t}
            style={[styles.typeChip, type === t && styles.typeChipActive]}
            onPress={() => setType(t)}
          >
            <Text style={type === t ? styles.typeTextActive : styles.typeText}>{t}</Text>
          </Pressable>
        ))}
      </View>

      <Text style={styles.sectionLabel}>Details</Text>
      <TextInput
        style={styles.textArea}
        multiline
        placeholder="Describe what happened, who was involved, and any immediate danger."
        value={description}
        onChangeText={setDescription}
      />

      <Pressable style={styles.mediaButton} onPress={pickImage}>
        <Text style={styles.mediaButtonText}>Add Media ({mediaUris.length})</Text>
      </Pressable>

      <Pressable style={styles.submitButton} onPress={handleSubmit} disabled={submitting}>
        <Text style={styles.submitButtonText}>{submitting ? 'Submitting...' : 'Submit Report'}</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: 'white' },
  title: { fontSize: 20, fontWeight: '700', marginBottom: 16 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  label: { fontWeight: '600' },
  sectionLabel: { fontWeight: '600', fontSize: 12, color: '#64748B', marginBottom: 8, textTransform: 'uppercase' },
  typeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 20 },
  typeChip: { borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 8, paddingVertical: 8, paddingHorizontal: 12 },
  typeChipActive: { backgroundColor: '#0F172A', borderColor: '#0F172A' },
  typeText: { color: '#334155' },
  typeTextActive: { color: 'white' },
  textArea: { borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 8, padding: 12, minHeight: 100, textAlignVertical: 'top', marginBottom: 16 },
  mediaButton: { borderWidth: 1, borderStyle: 'dashed', borderColor: '#94A3B8', borderRadius: 8, padding: 14, alignItems: 'center', marginBottom: 20 },
  mediaButtonText: { color: '#475569' },
  submitButton: { backgroundColor: '#0F172A', padding: 16, borderRadius: 8, alignItems: 'center' },
  submitButtonText: { color: 'white', fontWeight: '700' },
});
