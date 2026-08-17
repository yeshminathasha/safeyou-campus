/**
 * Auth service — Supabase Auth.
 *
 * There is no old Firebase Auth file to diff against here (this app was
 * built from scratch against Supabase, never Firebase); this is a
 * from-scratch implementation, not a migration.
 */

import type { AuthChangeEvent, Session } from '@supabase/supabase-js';

import { supabase } from '@/config/supabase';
import type { Database } from '@/types/database';
import type { User } from '@/types/user';

/** Fields the caller can set on the profiles row created alongside a new auth user. */
export interface SignUpProfileFields {
  fullName?: string | null;
  phone?: string | null;
  avatarUrl?: string | null;
  dateOfBirth?: string | null;
  emergencyMessage?: string | null;
  homeLat?: number | null;
  homeLng?: number | null;
}

/** Normalized error shape returned by every function in this service. */
export interface ServiceError {
  message: string;
}

function mapProfileRowToUser(row: Database['public']['Tables']['profiles']['Row']): User {
  return {
    id: row.id,
    fullName: row.full_name,
    phone: row.phone,
    avatarUrl: row.avatar_url,
    dateOfBirth: row.date_of_birth,
    emergencyMessage: row.emergency_message,
    homeLat: row.home_lat,
    homeLng: row.home_lng,
    isOnboarded: row.is_onboarded,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/** Creates an auth user and its matching profiles row, returning the app-facing User. */
export async function signUp(
  email: string,
  password: string,
  profileFields: SignUpProfileFields = {}
): Promise<{ data: User | null; error: ServiceError | null }> {
  const { data: authData, error: authError } = await supabase.auth.signUp({ email, password });

  if (authError) {
    return { data: null, error: { message: authError.message } };
  }

  const authUser = authData.user;
  if (!authUser) {
    return { data: null, error: { message: 'Sign-up succeeded but no auth user was returned.' } };
  }

  const profileInsert: Database['public']['Tables']['profiles']['Insert'] = {
    id: authUser.id,
    full_name: profileFields.fullName ?? null,
    phone: profileFields.phone ?? null,
    avatar_url: profileFields.avatarUrl ?? null,
    date_of_birth: profileFields.dateOfBirth ?? null,
    emergency_message: profileFields.emergencyMessage ?? null,
    home_lat: profileFields.homeLat ?? null,
    home_lng: profileFields.homeLng ?? null,
  };

  const { data: profileRow, error: profileError } = await supabase
    .from('profiles')
    .insert(profileInsert)
    .select()
    .single();

  if (profileError) {
    // KNOWN EDGE CASE — test manually: auth.users now has a confirmed/pending
    // user with no matching public.profiles row (Supabase gives no
    // transaction spanning auth.signUp + a public-table insert, so a network
    // blip or an RLS/policy mismatch between the two calls can orphan the
    // auth user). Surface this clearly instead of silently dropping it so
    // the caller can prompt a retry or flag the account for manual cleanup.
    return {
      data: null,
      error: {
        message: `Account created but profile setup failed: ${profileError.message}. An auth user now exists without a matching profile — retry profile creation or investigate manually.`,
      },
    };
  }

  return { data: mapProfileRowToUser(profileRow), error: null };
}

/** Signs in with email and password, returning the app-facing User for the session. */
export async function signIn(
  email: string,
  password: string
): Promise<{ data: User | null; error: ServiceError | null }> {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    return { data: null, error: { message: error.message } };
  }

  const { data: profileRow, error: profileError } = await supabase
    .from('profiles')
    .select()
    .eq('id', data.user.id)
    .single();

  if (profileError) {
    return {
      data: null,
      error: { message: `Signed in but failed to load profile: ${profileError.message}` },
    };
  }

  return { data: mapProfileRowToUser(profileRow), error: null };
}

/** Signs the current user out of this device/session. */
export async function signOut(): Promise<{ data: null; error: ServiceError | null }> {
  const { error } = await supabase.auth.signOut();
  return { data: null, error: error ? { message: error.message } : null };
}

/** Returns the current Supabase auth session, or null if signed out. */
export async function getCurrentSession(): Promise<{
  data: Session | null;
  error: ServiceError | null;
}> {
  const { data, error } = await supabase.auth.getSession();
  return { data: data.session, error: error ? { message: error.message } : null };
}

/** Returns the current signed-in user's profile, mapped to the app-facing User shape. */
export async function getCurrentUser(): Promise<{
  data: User | null;
  error: ServiceError | null;
}> {
  const { data: sessionData, error: sessionError } = await supabase.auth.getSession();

  if (sessionError) {
    return { data: null, error: { message: sessionError.message } };
  }

  const authUser = sessionData.session?.user;
  if (!authUser) {
    return { data: null, error: null };
  }

  const { data: profileRow, error: profileError } = await supabase
    .from('profiles')
    .select()
    .eq('id', authUser.id)
    .single();

  if (profileError) {
    return { data: null, error: { message: profileError.message } };
  }

  return { data: mapProfileRowToUser(profileRow), error: null };
}

/** Subscribes to auth state changes; returns an unsubscribe function. */
export function onAuthStateChange(
  callback: (event: AuthChangeEvent, session: Session | null) => void
): () => void {
  const {
    data: { subscription },
  } = supabase.auth.onAuthStateChange(callback);
  return () => subscription.unsubscribe();
}

/** Sends a password-reset email to the given address. */
export async function resetPassword(
  email: string
): Promise<{ data: null; error: ServiceError | null }> {
  const { error } = await supabase.auth.resetPasswordForEmail(email);
  return { data: null, error: error ? { message: error.message } : null };
}
