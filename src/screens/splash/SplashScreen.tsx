import React from 'react';
import { View, Image, Text, ActivityIndicator, StyleSheet } from 'react-native';
import { colors, spacing } from '../../theme/theme';

export default function SplashScreen() {
  return (
    <View style={styles.container}>
      <View style={styles.logoRing}>
        <Image source={require('../../../assets/logo.png')} style={styles.logo} resizeMode="contain" />
      </View>
      <Text style={styles.title}>SafeYou-Campus</Text>
      <Text style={styles.tagline}>Campus safety, always on</Text>
      <ActivityIndicator size="small" color={colors.red} style={{ marginTop: spacing.xxl }} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.navy, justifyContent: 'center', alignItems: 'center' },
  logoRing: {
    width: 112,
    height: 112,
    borderRadius: 56,
    alignItems: 'center',
    backgroundColor: colors.navySoft,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.xl,
  },
  logo: { width: 64, height: 64 },
  title: { color: colors.white, fontSize: 22, fontWeight: '700' },
  tagline: { color: colors.textOnDarkMuted, fontSize: 13, marginTop: spacing.xs, fontWeight: '500' },
});