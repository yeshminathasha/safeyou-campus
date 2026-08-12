import React, { useState } from 'react';
import { View, Text, TextInput, Pressable, StyleSheet } from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import * as Location from 'expo-location';
import { startJourney, endJourney } from '../../services/journeyService';
import { useAppStore } from '../../store/useAppStore';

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
        <TextInput
          style={styles.input}
          placeholder="Where are you headed?"
          value={destination}
          onChangeText={setDestination}
        />
        {activeJourneyId ? (
          <Pressable style={[styles.button, styles.endButton]} onPress={handleEnd}>
            <Text style={styles.buttonText}>End Journey</Text>
          </Pressable>
        ) : (
          <Pressable style={styles.button} onPress={handleStart}>
            <Text style={styles.buttonText}>Start Walk With Me</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  panel: { position: 'absolute', bottom: 30, left: 20, right: 20, backgroundColor: 'white', borderRadius: 14, padding: 16, gap: 10 },
  input: { borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 8, padding: 12 },
  button: { backgroundColor: '#0F172A', padding: 14, borderRadius: 8, alignItems: 'center' },
  endButton: { backgroundColor: '#DC2626' },
  buttonText: { color: 'white', fontWeight: '600' },
});
