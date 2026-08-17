import React, { useEffect, useState } from 'react';
import { View, Text, TextInput, Pressable, StyleSheet, ScrollView, Alert, Switch, Image, ActivityIndicator, SafeAreaView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import type { RealtimeChannel } from '@supabase/supabase-js';
import supabase from '../../config/supabase';
import { logout } from '../../services/authService';
import { stopLocationHeartbeat } from '../../services/locationService';
import { AppUser } from '../../types/user';
import { colors, radii, spacing } from '../../theme/colors';

function toAppUser(row: Record<string, unknown>): AppUser {
  return {
    uid: String(row.id),
    fullName: String(row.full_name ?? ''),
    studentId: String(row.student_id ?? ''),
    university: String(row.university ?? ''),
    email: String(row.email ?? ''),
    phone: row.phone ? String(row.phone) : undefined,
    photoUrl: row.photo_url ? String(row.photo_url) : undefined,
    verified: Boolean(row.verified),
    currentStatus: (row.current_status as AppUser['currentStatus']) ?? 'safe',
    lastActiveAt: row.last_active_at,
    lastKnownLocation:
      row.last_known_lat != null && row.last_known_lng != null
        ? { lat: Number(row.last_known_lat), lng: Number(row.last_known_lng), accuracy: Number(row.last_known_accuracy ?? 0) }
        : undefined,
    silentAlertMode: Boolean(row.silent_alert_mode),
    autoSosOnFall: Boolean(row.auto_sos_on_fall),
    biometricEnabled: Boolean(row.biometric_enabled),
    defaultAnonymous: Boolean(row.default_anonymous),
    hasOnboarded: Boolean(row.has_onboarded),
    pushToken: row.push_token ? String(row.push_token) : undefined,
  };
}

export default function MyAccountScreen() {
  const [profile, setProfile] = useState<AppUser | null>(null);
  const [fullName, setFullName] = useState('');
  const [studentId, setStudentId] = useState('');
  const [university, setUniversity] = useState('');
  const [phone, setPhone] = useState('');
  const [biometric, setBiometric] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let channel: RealtimeChannel | null = null;
    let active = true;

    const load = async () => {
      const { data: sessionData } = await supabase.auth.getSession();
      const uid = sessionData.session?.user.id;
      if (!uid || !active) return;
      channel = supabase
        .channel(`account-users-${uid}`)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'users', filter: `id=eq.${uid}` }, (payload) => {
          if (payload.eventType === 'DELETE') return;
          const data = toAppUser(payload.new as Record<string, unknown>);
          applyProfile(data);
        })
        .subscribe();

      const { data } = await supabase.from('users').select('*').eq('id', uid).maybeSingle();
      if (active && data) applyProfile(toAppUser(data));
    };
    load();

    return () => {
      active = false;
      if (channel) supabase.removeChannel(channel);
    };
  }, []);

  const applyProfile = (p: AppUser) => {
    setProfile(p);
    setFullName(p.fullName);
    setStudentId(p.studentId);
    setUniversity(p.university);
    setPhone(p.phone ?? '');
    setBiometric(p.biometricEnabled);
  };

  const saveField = async (column: string, value: string) => {
    const { data: sessionData } = await supabase.auth.getSession();
    const uid = sessionData.session?.user.id;
    if (!uid) return;
    await supabase.from('users').update({ [column]: value }).eq('id', uid);
  };

  const saveBiometric = async (value: boolean) => {
    setBiometric(value);
    const { data: sessionData } = await supabase.auth.getSession();
    const uid = sessionData.session?.user.id;
    if (!uid) return;
    await supabase.from('users').update({ biometric_enabled: value }).eq('id', uid);
  };

  const changePhoto = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7 });
    if (result.canceled) return;

    const { data: sessionData } = await supabase.auth.getSession();
    const uid = sessionData.session?.user.id;
    if (!uid) return;

    setUploadingPhoto(true);
    try {
      const response = await fetch(result.assets[0].uri);
      const blob = await response.blob();
      const path = `${uid}/avatar-${Date.now()}.jpg`;
      const { error: uploadError } = await supabase.storage
        .from('profile-photos')
        .upload(path, blob, { contentType: 'image/jpeg', upsert: true });
      if (uploadError) throw uploadError;

      const { data: urlData } = supabase.storage.from('profile-photos').getPublicUrl(path);
      await supabase.from('users').update({ photo_url: urlData.publicUrl }).eq('id', uid);
    } catch (err: any) {
      Alert.alert('Photo upload failed', err.message);
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleLogout = async () => {
    await stopLocationHeartbeat();
    await logout();
  };

  const confirmDelete = () => {
    Alert.alert(
      'Delete Account?',
      'This permanently wipes your profile, trusted contacts, journeys, and SOS history. Incident reports stay for campus safety records. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete everything',
          style: 'destructive',
          onPress: async () => {
            setDeleting(true);
            try {
              await supabase.functions.invoke('account-deletion');
              await stopLocationHeartbeat();
              await logout();
            } catch (err: any) {
              setDeleting(false);
              Alert.alert('Deletion failed', err.message);
            }
          },
        },
      ],
    );
  };

  const initials = (profile?.fullName || '?').trim().split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase();

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView style={styles.container} contentContainerStyle={{ padding: spacing.xl, paddingBottom: 48 }} showsVerticalScrollIndicator={false}>
        <Text style={styles.title}>My Account</Text>

        <View style={styles.profileCard}>
          <View style={styles.avatarWrap}>
            {profile?.photoUrl ? (
              <Image source={{ uri: profile.photoUrl }} style={styles.avatar} />
            ) : (
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{initials}</Text>
              </View>
            )}
            <Pressable style={styles.editBadge} onPress={changePhoto} disabled={uploadingPhoto} hitSlop={6}>
              {uploadingPhoto ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Ionicons name="camera" size={12} color="#FFFFFF" />
              )}
            </Pressable>
          </View>
          <Text style={styles.profileName}>{profile?.fullName || 'Loading…'}</Text>
          <Text style={styles.profileEmail}>{profile?.email}</Text>
          <View style={styles.verifiedBadge}>
            <Ionicons name="checkmark-circle" size={13} color={colors.mintDark} />
            <Text style={styles.verifiedText}>Verified Student</Text>
          </View>
        </View>

        <Text style={styles.sectionLabel}>Personal Details</Text>
        <View style={styles.card}>
          <View style={styles.field}>
            <Text style={styles.fieldLabel}>Full name</Text>
            <TextInput
              style={styles.input}
              value={fullName}
              onChangeText={setFullName}
              onEndEditing={() => saveField('full_name', fullName)}
              placeholderTextColor={colors.textFaint}
            />
          </View>
          <View style={styles.field}>
            <Text style={styles.fieldLabel}>Student ID</Text>
            <TextInput
              style={styles.input}
              value={studentId}
              onChangeText={setStudentId}
              onEndEditing={() => saveField('student_id', studentId)}
              placeholderTextColor={colors.textFaint}
            />
          </View>
          <View style={styles.field}>
            <Text style={styles.fieldLabel}>University</Text>
            <TextInput
              style={styles.input}
              value={university}
              onChangeText={setUniversity}
              onEndEditing={() => saveField('university', university)}
              placeholderTextColor={colors.textFaint}
            />
          </View>
          <View style={[styles.field, styles.fieldLast]}>
            <Text style={styles.fieldLabel}>Phone</Text>
            <TextInput
              style={styles.input}
              value={phone}
              onChangeText={setPhone}
              onEndEditing={() => saveField('phone', phone)}
              keyboardType="phone-pad"
              placeholderTextColor={colors.textFaint}
            />
          </View>
        </View>

        <Text style={styles.sectionLabel}>Security</Text>
        <View style={styles.card}>
          <View style={styles.toggleRow}>
            <View style={styles.toggleIcon}>
              <Ionicons name="finger-print-outline" size={20} color={colors.mintDark} />
            </View>
            <View style={styles.toggleTextWrap}>
              <Text style={styles.toggleLabel}>Unlock with biometrics</Text>
              <Text style={styles.toggleHint}>Face ID or fingerprint instead of your password.</Text>
            </View>
            <Switch
              value={biometric}
              onValueChange={saveBiometric}
              trackColor={{ true: colors.mint, false: colors.borderStrong }}
              thumbColor="#FFFFFF"
            />
          </View>
        </View>

        <Pressable style={styles.logoutButton} onPress={() => {
          Alert.alert('Log out?', 'You will need to log in again.', [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Log Out', style: 'destructive', onPress: handleLogout },
          ]);
        }}>
          <Ionicons name="log-out-outline" size={18} color={colors.text} />
          <Text style={styles.logoutText}>Log Out</Text>
        </Pressable>

        <Pressable style={styles.deleteButton} onPress={confirmDelete} disabled={deleting}>
          {deleting ? (
            <ActivityIndicator size="small" color={colors.red} />
          ) : (
            <Ionicons name="trash-outline" size={18} color={colors.red} />
          )}
          <Text style={styles.deleteText}>Delete Account & Data</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  container: { flex: 1, backgroundColor: colors.background },
  title: { fontSize: 24, fontWeight: '800', color: colors.text, marginBottom: spacing.xl },
  profileCard: {
    backgroundColor: colors.card,
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    paddingVertical: spacing.xxl,
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.xl,
  },
  avatarWrap: { position: 'relative', marginBottom: spacing.md },
  avatar: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: colors.mintSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 30, fontWeight: '800', color: colors.mintDark },
  editBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.text,
    borderWidth: 2.5,
    borderColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileName: { fontSize: 19, fontWeight: '800', color: colors.text },
  profileEmail: { color: colors.textMuted, fontSize: 13, marginTop: 2 },
  verifiedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.mintSoft,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    marginTop: spacing.md,
  },
  verifiedText: { color: colors.mintDark, fontSize: 12, fontWeight: '700' },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: spacing.sm,
  },
  card: { backgroundColor: colors.card, borderRadius: radii.lg, borderWidth: 1, borderColor: colors.border, padding: spacing.lg, marginBottom: spacing.xl },
  field: { marginBottom: spacing.lg },
  fieldLast: { marginBottom: 0 },
  fieldLabel: { fontSize: 12, fontWeight: '600', color: colors.textMuted, marginBottom: 6 },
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
  toggleRow: { flexDirection: 'row', alignItems: 'center' },
  toggleIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.mintFaint,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  toggleTextWrap: { flex: 1, marginRight: spacing.md },
  toggleLabel: { fontSize: 15, fontWeight: '600', color: colors.text },
  toggleHint: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    paddingVertical: spacing.lg,
    marginBottom: spacing.md,
  },
  logoutText: { color: colors.text, fontWeight: '700', fontSize: 15 },
  deleteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    backgroundColor: colors.redFaint,
    borderWidth: 1,
    borderColor: colors.red,
    borderRadius: radii.md,
    paddingVertical: spacing.lg,
  },
  deleteText: { color: colors.red, fontWeight: '700', fontSize: 15 },
});