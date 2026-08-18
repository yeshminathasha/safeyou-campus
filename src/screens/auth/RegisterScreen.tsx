import React, { useState } from 'react';
import { View, Text, Pressable, StyleSheet, Alert, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { signUp } from '../../services/authService';
import { isValidEmail, isStrongPassword } from '../../utils/validators';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import ScreenHeader from '../../components/ui/ScreenHeader';
import { AuthStackParamList } from '../../navigation/types';
import { colors, spacing } from '../../theme';

type Props = NativeStackScreenProps<AuthStackParamList, 'Register'>;

export default function RegisterScreen({ navigation }: Props) {
  const [fullName, setFullName] = useState('');
  const [studentId, setStudentId] = useState('');
  const [university, setUniversity] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRegister = async () => {
    if (!fullName || !studentId || !university || !email || !password) {
      Alert.alert('Missing info', 'Please fill every field.');
      return;
    }
    if (!isValidEmail(email)) {
      Alert.alert('Invalid email', 'Enter a valid email address.');
      return;
    }
    if (!isStrongPassword(password)) {
      Alert.alert('Weak password', 'Use at least 8 characters with an uppercase letter, a number, and a special character (e.g. Password1!).');
      return;
    }
    setLoading(true);
    try {
      const data = await signUp(email, password, fullName, studentId, university);
      
      // If email confirmation is required by Supabase, the user is created
      // but no session is returned. They must verify their email first.
      if (!data.session) {
        Alert.alert('Check your email', 'Registration successful! Please check your email to verify your account before logging in.');
        navigation.navigate('Login');
        return;
      }
      
      // If a session IS returned, onAuthStateChanged in RootNavigator
      // will pick it up automatically and route them to Onboarding.
    } catch (err: any) {
      // Supabase returns 'over_email_send_rate_limit' when the same email
      // is re-used too quickly (e.g. after account deletion). Surface a
      // clear, human-readable message instead of the raw API error.
      const msg: string = err.message ?? '';
      if (
        msg.toLowerCase().includes('rate limit') ||
        msg.toLowerCase().includes('over_email_send_rate_limit') ||
        msg.toLowerCase().includes('email rate limit exceeded') ||
        msg.toLowerCase().includes('for security purposes')
      ) {
        Alert.alert(
          'Please wait a moment',
          'This email was recently used. Please wait 60 seconds before registering again.',
        );
      } else {
        Alert.alert('Registration failed', msg);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.white }}>
      <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.white }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <ScreenHeader title="Create your account" subtitle="Takes under a minute." onBack={() => navigation.goBack()} />

        <Input label="Full Name" icon="person-outline" placeholder="Jane Perera" value={fullName} onChangeText={setFullName} />
        <Input label="Student ID" icon="card-outline" placeholder="EG/2022/1234" value={studentId} onChangeText={setStudentId} />
        <Input label="University" icon="school-outline" placeholder="University of Colombo" value={university} onChangeText={setUniversity} />
        <Input label="Student Email" icon="mail-outline" placeholder="you@university.edu" autoCapitalize="none" keyboardType="email-address" value={email} onChangeText={setEmail} />
        <Input label="Password" icon="lock-closed-outline" placeholder="Min 8 chars, uppercase, number, symbol" secureTextEntry value={password} onChangeText={setPassword} />

        <Button label={loading ? 'Creating account…' : 'Register'} onPress={handleRegister} loading={loading} variant="dark" />

        <Pressable onPress={() => navigation.navigate('Login')} style={{ marginTop: spacing.xxl }}>
          <Text style={styles.link}>Already have an account? <Text style={{ color: colors.primaryDark, fontWeight: '700' }}>Log in</Text></Text>
        </Pressable>
      </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, padding: spacing.xxl },
  link: { textAlign: 'center', color: colors.ink500, fontSize: 14 },
});
