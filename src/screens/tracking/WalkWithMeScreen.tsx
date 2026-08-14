import React, { useState } from 'react';
import { View, Text, StyleSheet, Alert } from 'react-native';
import MapView from 'react-native-maps';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { startJourney, endJourney } from '../../services/journeyService';
import { useAppStore } from '../../store/useAppStore';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import { colors, radius, shadow, spacing, typography } from '../../theme';

export default function WalkWithMeScreen() {
  const [destination, setDestination] = useState('');
  const [starting, setStarting] = useState(false);
  const { activeJourneyId, setActiveJourneyId } = useAppStore();

  const handleStart = async () => {
    if (!destination.trim()) {
      Alert.alert('Add a destination', 'Tell us where you\u2019re headed first.');
      return;
    }
    setStarting(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') throw new Error('Location permission is required to start Walk With Me.');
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
    } catch (err: any) {
      Alert.alert('Could not start journey', err.message);
    } finally {
      setStarting(false);
    }
  };

  const handleEnd = async () => {
    if (activeJourneyId) {
      await endJourney(activeJourneyId);
      setActiveJourneyId(null);
      setDestination('');
    }
  };

  return (
    <View style={styles.container}>
      <MapView style={StyleSheet.absoluteFillObject} showsUserLocation />

      {activeJourneyId ? (
        <View style={styles.liveBanner}>
          <View style={styles.liveDot} />
          <Text style={styles.liveText}>Sharing your live location — trusted contacts can see you now</Text>
        </View>
      ) : null}

      <View style={styles.panel}>
        {!activeJourneyId ? (
          <>
            <Text style={typography.h3}>Walk With Me</Text>
            <Text style={[typography.caption, { marginBottom: spacing.md }]}>
              We'll check in on you and notify contacts automatically if the timer runs out.
            </Text>
            <Input
              icon="location-outline"
              placeholder="Where are you headed?"
              value={destination}
              onChangeText={setDestination}
            />
            <Button label={starting ? 'Starting…' : 'Start Walk With Me'} onPress={handleStart} loading={starting} variant="dark" />
          </>
        ) : (
          <>
            <View style={styles.activeRow}>
              <Ionicons name="navigate-circle" size={24} color={colors.primaryDark} />
              <View style={{ marginLeft: spacing.sm, flex: 1 }}>
                <Text style={typography.bodyStrong}>Heading to {destination || 'destination'}</Text>
                <Text style={typography.caption}>Safety timer active · ETA 12 min</Text>
              </View>
            </View>
            <Button label="End Journey" onPress={handleEnd} variant="danger" />
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  liveBanner: {
    position: 'absolute', top: 60, left: 20, right: 20,
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: colors.ink, borderRadius: radius.full,
    paddingVertical: 10, paddingHorizontal: spacing.lg,
    ...shadow.floating,
  },
  liveDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.success, marginRight: spacing.sm },
  liveText: { color: colors.white, fontSize: 12.5, fontWeight: '600', flex: 1 },
  panel: {
    position: 'absolute', bottom: 30, left: 20, right: 20,
    backgroundColor: colors.white, borderRadius: radius.xl, padding: spacing.xl, gap: spacing.md,
    ...shadow.floating,
  },
  activeRow: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.xs },
});
