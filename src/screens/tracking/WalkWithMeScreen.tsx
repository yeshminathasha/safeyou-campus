import React, { useState } from 'react';
import { View, Text, TextInput, Pressable, StyleSheet, SafeAreaView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import MapView, { Marker } from 'react-native-maps';
import * as Location from 'expo-location';
import { startJourney, endJourney } from '../../services/journeyService';
import { useAppStore } from '../../store/useAppStore';
import { colors, radii, spacing } from '../../theme/colors';

export default function WalkWithMeScreen() {
  const [destination, setDestination] = useState('');
  const { activeJourneyId, setActiveJourneyId } = useAppStore();

  const handleStart = async () => {
    const loc = await Location.getCurrentPositionAsync({});
    // In production, resolve `destination` text to real coordinates via a
    // Places Autocomplete API before calling startJourney.
    const id = await startJourney(
      destination,
      { lat: loc.coords.latitude + 0.01, lng: loc.coords.longitude + 0.01 },
      { lat: loc.coords.latitude, lng: loc.coords.longitude },
      12,
      15,
      [],
    );
    setActiveJourneyId(id);
  };

  const handleEnd = async () => {
    if (activeJourneyId) {
      await endJourney(activeJourneyId);
      setActiveJourneyId(null);
    }
  };

  return (
    <View style={styles.container}>
      <MapView style={StyleSheet.absoluteFillObject} showsUserLocation />
      <View style={styles.panel}>
        <View style={styles.panelHeader}>
          <View style={styles.panelIcon}>
            <Ionicons name="walk" size={20} color={colors.mintDark} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.panelTitle}>{activeJourneyId ? 'Journey in progress' : 'Walk With Me'}</Text>
            <Text style={styles.panelSub}>
              {activeJourneyId ? 'We are watching your route and ETA.' : 'Share a live route with your trusted contacts.'}
            </Text>
          </View>
        </View>
        <TextInput
          style={styles.input}
          placeholder="Where are you headed?"
          placeholderTextColor={colors.textFaint}
          value={destination}
          onChangeText={setDestination}
          editable={!activeJourneyId}
        />
        {activeJourneyId ? (
          <Pressable style={[styles.button, styles.endButton]} onPress={handleEnd}>
            <Ionicons name="stop-circle" size={18} color="#FFFFFF" />
            <Text style={styles.buttonText}>End Journey</Text>
          </Pressable>
        ) : (
          <Pressable style={styles.button} onPress={handleStart}>
            <Ionicons name="play" size={18} color="#FFFFFF" />
            <Text style={styles.buttonText}>Start Walk With Me</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  panel: {
    position: 'absolute',
    bottom: 24,
    left: 16,
    right: 16,
    backgroundColor: colors.card,
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.md,
    shadowColor: colors.text,
    shadowOpacity: 0.16,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
  },
  panelHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  panelIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.mintFaint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  panelTitle: { fontSize: 16, fontWeight: '700', color: colors.text },
  panelSub: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    fontSize: 14,
    color: colors.text,
    backgroundColor: colors.cardMuted,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    backgroundColor: colors.text,
    paddingVertical: spacing.lg,
    borderRadius: radii.md,
  },
  endButton: { backgroundColor: colors.red },
  buttonText: { color: 'white', fontWeight: '700', fontSize: 14 },
});