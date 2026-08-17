import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  Switch,
  Alert,
  ScrollView,
  Image,
  ActivityIndicator,
  SafeAreaView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import MapView, { Marker } from 'react-native-maps';
import { submitIncident, MAX_MEDIA } from '../../services/incidentService';
import { IncidentType } from '../../types/incident';
import { colors, radii, spacing } from '../../theme/colors';

const TYPES: { key: IncidentType; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { key: 'harassment', label: 'Harassment', icon: 'hand-left-outline' },
  { key: 'stalking', label: 'Stalking', icon: 'eye-outline' },
  { key: 'ragging', label: 'Ragging', icon: 'people-outline' },
  { key: 'unsafe-area', label: 'Unsafe Area', icon: 'warning-outline' },
  { key: 'hazard', label: 'Hazard', icon: 'flash-outline' },
  { key: 'other', label: 'Other', icon: 'ellipsis-horizontal-circle-outline' },
];

export default function ReportIncidentScreen({ navigation }: any) {
  const [type, setType] = useState<IncidentType>('harassment');
  const [description, setDescription] = useState('');
  const [anonymous, setAnonymous] = useState(true);
  const [urgent, setUrgent] = useState(false);
  const [mediaUris, setMediaUris] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [location, setLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [locating, setLocating] = useState(false);

  useEffect(() => {
    locate();
  }, []);

  const locate = async () => {
    setLocating(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Location needed', 'Enable location access so the report pinpoints where this happened.');
        return;
      }
      const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      setLocation({ lat: loc.coords.latitude, lng: loc.coords.longitude });
    } catch (err: any) {
      Alert.alert('Location failed', err.message);
    } finally {
      setLocating(false);
    }
  };

  const pickImage = async () => {
    if (mediaUris.length >= MAX_MEDIA) {
      Alert.alert('Limit reached', `You can attach up to ${MAX_MEDIA} photos.`);
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      selectionLimit: MAX_MEDIA - mediaUris.length,
      quality: 0.8,
    });
    if (!result.canceled) {
      setMediaUris((prev) => [...prev, ...result.assets.map((a) => a.uri)].slice(0, MAX_MEDIA));
    }
  };

  const handleSubmit = async () => {
    if (!description.trim()) {
      Alert.alert('Add details', 'Please describe what happened.');
      return;
    }
    if (!location) {
      Alert.alert('Location missing', 'We need your location to route this report.');
      return;
    }
    setSubmitting(true);
    try {
      await submitIncident(type, description, location, anonymous, mediaUris);
      Alert.alert(
        'Report submitted',
        urgent ? 'Marked as urgent — campus security has been notified immediately.' : 'Campus security has been notified.',
      );
      setDescription('');
      setMediaUris([]);
      setUrgent(false);
    } catch (err: any) {
      Alert.alert('Submission failed', err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView style={styles.container} contentContainerStyle={{ padding: spacing.xl, paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.title}>Report Incident</Text>
            <Text style={styles.subtitle}>Help keep campus safe for everyone.</Text>
          </View>
          <Pressable style={styles.headerIcon} onPress={() => navigation.navigate('MyReports')}>
            <Ionicons name="document-text" size={22} color={colors.mintDark} />
          </Pressable>
        </View>

        <View style={styles.card}>
          <View style={styles.anonRow}>
            <View style={styles.anonTextWrap}>
              <Text style={styles.cardLabel}>Report anonymously</Text>
              <Text style={styles.cardHint}>Your identity is hidden from the public heatmap, but we still link the report to your account so you can track it.</Text>
            </View>
            <Switch
              value={anonymous}
              onValueChange={setAnonymous}
              trackColor={{ true: colors.mint, false: colors.borderStrong }}
              thumbColor="#FFFFFF"
            />
          </View>
        </View>

        <Text style={styles.sectionLabel}>What happened?</Text>
        <View style={styles.typeGrid}>
          {TYPES.map((t) => {
            const active = type === t.key;
            return (
              <Pressable
                key={t.key}
                style={[styles.typeCard, active && styles.typeCardActive]}
                onPress={() => setType(t.key)}
              >
                <Ionicons name={t.icon} size={20} color={active ? colors.mintDark : colors.textSecondary} />
                <Text style={[styles.typeLabel, active && styles.typeLabelActive]}>{t.label}</Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={styles.sectionLabel}>Details</Text>
        <View style={styles.card}>
          <TextInput
            style={styles.textArea}
            multiline
            placeholder="Describe what happened, who was involved, and any immediate danger."
            placeholderTextColor={colors.textFaint}
            value={description}
            onChangeText={setDescription}
          />
          <Pressable
            style={[styles.urgentButton, urgent && styles.urgentButtonActive]}
            onPress={() => setUrgent((v) => !v)}
          >
            <Ionicons name="alert-circle" size={18} color={urgent ? '#FFFFFF' : colors.red} />
            <Text style={[styles.urgentText, urgent && styles.urgentTextActive]}>
              {urgent ? 'Marked as urgent' : 'Mark as urgent'}
            </Text>
          </Pressable>
        </View>

        <Text style={styles.sectionLabel}>Evidence</Text>
        <View style={styles.card}>
          <View style={styles.mediaRow}>
            {mediaUris.map((uri) => (
              <View key={uri} style={styles.mediaThumbWrap}>
                <Image source={{ uri }} style={styles.mediaThumb} />
                <Pressable
                  style={styles.mediaRemove}
                  onPress={() => setMediaUris((prev) => prev.filter((u) => u !== uri))}
                  hitSlop={6}
                >
                  <Ionicons name="close" size={12} color="#FFFFFF" />
                </Pressable>
              </View>
            ))}
            {mediaUris.length < MAX_MEDIA && (
              <Pressable style={styles.addMedia} onPress={pickImage}>
                <Ionicons name="camera-outline" size={22} color={colors.mintDark} />
                <Text style={styles.addMediaText}>Add photo</Text>
              </Pressable>
            )}
          </View>
          <Text style={styles.cardHint}>Photos are uploaded to secure storage and shared only with campus security.</Text>
        </View>

        <Text style={styles.sectionLabel}>Location</Text>
        <View style={styles.card}>
          <View style={styles.mapWrap}>
            {location ? (
              <MapView
                style={StyleSheet.absoluteFillObject}
                initialRegion={{ latitude: location.lat, longitude: location.lng, latitudeDelta: 0.005, longitudeDelta: 0.005 }}
              >
                <Marker coordinate={{ latitude: location.lat, longitude: location.lng }} title="Incident location" />
              </MapView>
            ) : (
              <View style={styles.mapPlaceholder}>
                <ActivityIndicator color={colors.mint} />
                <Text style={styles.cardHint}>Getting your location…</Text>
              </View>
            )}
            <Pressable style={styles.locateButton} onPress={locate} disabled={locating}>
              <Ionicons name="locate" size={18} color={colors.text} />
            </Pressable>
          </View>
          {location && (
            <Text style={styles.coordsText}>
              {location.lat.toFixed(5)}, {location.lng.toFixed(5)}
            </Text>
          )}
        </View>

        <Pressable style={[styles.submitButton, submitting && styles.submitButtonDisabled]} onPress={handleSubmit} disabled={submitting}>
          {submitting ? <ActivityIndicator color="#FFFFFF" /> : <Ionicons name="paper-plane" size={18} color="#FFFFFF" />}
          <Text style={styles.submitButtonText}>{submitting ? 'Submitting…' : 'Submit Report'}</Text>
        </Pressable>
      </ScrollView>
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
  card: { backgroundColor: colors.card, borderRadius: radii.lg, padding: spacing.lg, marginBottom: spacing.lg, borderWidth: 1, borderColor: colors.border },
  anonRow: { flexDirection: 'row', alignItems: 'center' },
  anonTextWrap: { flex: 1, marginRight: spacing.md },
  cardLabel: { fontSize: 15, fontWeight: '600', color: colors.text },
  cardHint: { fontSize: 12, color: colors.textMuted, marginTop: 4, lineHeight: 17 },
  sectionLabel: { fontSize: 12, fontWeight: '700', color: colors.textMuted, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: spacing.sm },
  typeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md, marginBottom: spacing.xl },
  typeCard: {
    width: '47%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.md,
  },
  typeCardActive: { backgroundColor: colors.mintSoft, borderColor: colors.mint },
  typeLabel: { fontSize: 13, fontWeight: '600', color: colors.textSecondary },
  typeLabelActive: { color: colors.mintDark },
  textArea: { minHeight: 110, textAlignVertical: 'top', fontSize: 14, color: colors.text },
  urgentButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.red,
    backgroundColor: colors.redFaint,
  },
  urgentButtonActive: { backgroundColor: colors.red, borderColor: colors.red },
  urgentText: { color: colors.red, fontWeight: '700', fontSize: 13 },
  urgentTextActive: { color: '#FFFFFF' },
  mediaRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  mediaThumbWrap: { position: 'relative' },
  mediaThumb: { width: 76, height: 76, borderRadius: radii.sm, backgroundColor: colors.slateSoft },
  mediaRemove: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.text,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addMedia: {
    width: 76,
    height: 76,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.mint,
    backgroundColor: colors.mintFaint,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  addMediaText: { color: colors.mintDark, fontSize: 10, fontWeight: '600' },
  mapWrap: { height: 150, borderRadius: radii.md, overflow: 'hidden' },
  mapPlaceholder: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: colors.cardMuted },
  locateButton: {
    position: 'absolute',
    right: spacing.md,
    top: spacing.md,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.text,
    shadowOpacity: 0.12,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  coordsText: { color: colors.textFaint, fontSize: 11, marginTop: spacing.sm, textAlign: 'right' },
  submitButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    backgroundColor: colors.text,
    paddingVertical: spacing.lg,
    borderRadius: radii.md,
    marginTop: spacing.xs,
  },
  submitButtonDisabled: { opacity: 0.6 },
  submitButtonText: { color: '#FFFFFF', fontWeight: '700', fontSize: 15 },
});