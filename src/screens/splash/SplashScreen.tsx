import React from 'react';
import { View, Image, StyleSheet, ActivityIndicator, Text } from 'react-native';

export default function SplashScreen() {
  return (
    <View style={styles.container}>
      <Image source={require('../../../assets/logo.png')} style={styles.logo} resizeMode="contain" />
      <Text style={styles.title}>SafeYou-Campus</Text>
      <ActivityIndicator size="small" color="#DC2626" style={{ marginTop: 24 }} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0F172A', justifyContent: 'center', alignItems: 'center' },
  logo: { width: 96, height: 96, marginBottom: 16 },
  title: { color: 'white', fontSize: 20, fontWeight: '700' },
});