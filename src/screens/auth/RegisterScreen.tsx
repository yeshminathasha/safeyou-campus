import React, { useState } from 'react';
import {
  View,
  TextInput,
  Text,
  Pressable,
  StyleSheet,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { signUp } from '../../services/authService';
import { colors, radius, spacing, typography, shadow } from '../../theme/theme';

type FieldConfig = {
  key: 'fullName' | 'studentId' | 'university' | 'email' | 'password';
  placeholder: string;
  icon: keyof typeof Ionicons.glyphMap;
  secure?: boolean;
  keyboardType?: 'default' | 'email-address';
  autoCapitalize?: 'none' | 'words';
};

const FIELDS: FieldConfig[] = [
  { key: 'fullName', placeholder: 'Full name', icon: 'person-outline', autoCapitalize: 'words' },
  { key: 'studentId', placeholder: 'Student ID', icon: 'id-card-outline' },
  { key: 'university', placeholder: 'University', icon: 'school-outline', autoCapitalize: 'words' },
  { key: 'email', placeholder: 'Student email', icon: 'mail-outline', keyboardType: 'email-address', autoCapitalize: 'none' },
  { key: 'password', placeholder: 'Password', icon: 'lock-closed-outline', secure: true },
];

export default function RegisterScreen({ navigation }: any) {
  const [values, setValues] = useState({ fullName: '', studentId: '', university: '', email: '', password: '' });
  const [loading, setLoading] = useState(false);

  const setField = (key: FieldConfig['key'], v: string) => setValues((s) => ({ ...s, [key]: v }));

  const handleRegister = async () => {
    const { fullName, studentId, university, email, password } = values;
    if (!fullName || !studentId || !university || !email || !password) {
      Alert.alert('Missing info', 'Please fill every field.');
      return;
    }
    if (password.length < 8) {
      Alert.alert('Weak password', 'Use at least 8 characters.');
      return;
    }
    setLoading(true);
    try {
      // This one call creates the real auth account AND the
      // users row, and marks hasOnboarded: false
      // so RootNavigator routes straight to OnboardingScreen next.
      await signUp(email, password, fullName, studentId, university);
      // No navigation call needed — onAuthStateChanged in RootNavigator
      // picks up the new session automatically and switches screens.
    } catch (err: any) {
      Alert.alert('Registration failed', err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>Create your account</Text>
        <Text style={styles.subtitle}>Set up your safety profile in under a minute.</Text>

        {FIELDS.map((f) => (
          <View key={f.key} style={styles.field}>
            <Ionicons name={f.icon} size={18} color={colors.textMuted} style={styles.fieldIcon} />
            <TextInput
              style={styles.input}
              placeholder={f.placeholder}
              placeholderTextColor={colors.textMuted}
              secureTextEntry={f.secure}
              keyboardType={f.keyboardType ?? 'default'}
              autoCapitalize={f.autoCapitalize ?? 'sentences'}
              value={values[f.key]}
              onChangeText={(v) => setField(f.key, v)}
            />
          </View>
        ))}

        <Pressable style={[styles.button, shadow.card]} onPress={handleRegister} disabled={loading}>
          <Text style={styles.buttonText}>{loading ? 'Creating account…' : 'Register'}</Text>
        </Pressable>

        <Pressable onPress={() => navigation.navigate('Login')} style={{ marginTop: spacing.xl }}>
          <Text style={styles.link}>
            Already have an account? <Text style={styles.linkStrong}>Log in</Text>
          </Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, padding: spacing.xxl, justifyContent: 'center', backgroundColor: colors.surface },
  title: { ...typography.h1 },
  subtitle: { ...typography.bodyMuted, marginTop: spacing.sm, marginBottom: spacing.xxl },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    marginBottom: spacing.md,
    backgroundColor: colors.surfaceMuted,
  },
  fieldIcon: { marginRight: spacing.sm },
  input: { flex: 1, paddingVertical: 14, color: colors.textPrimary, fontSize: 15 },
  button: {
    backgroundColor: colors.navy,
    paddingVertical: 15,
    borderRadius: radius.md,
    alignItems: 'center',
    marginTop: spacing.sm,
  },
  buttonText: { color: colors.white, fontWeight: '700', fontSize: 15 },
  link: { color: colors.textSecondary, textAlign: 'center', fontSize: 14 },
  linkStrong: { color: colors.navy, fontWeight: '700' },
});