import supabase from '../config/supabase';

export async function signUp(email: string, password: string, fullName: string, studentId: string, university: string) {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { full_name: fullName, student_id: studentId, university } },
  });
  if (error) throw error;

  const uid = data.user?.id;
  if (uid) {
    const { error: insertError } = await supabase.from('users').insert({
      id: uid,
      full_name: fullName,
      student_id: studentId,
      university,
      email,
      verified: false,
      current_status: 'safe',
      last_active_at: new Date().toISOString(),
      created_at: new Date().toISOString(),
      silent_alert_mode: false,
      auto_sos_on_fall: true,
      has_onboarded: false, // RootNavigator routes to OnboardingScreen until this flips to true
    });
    if (insertError) throw insertError;
  }

  return data.user;
}

export async function login(email: string, password: string) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return data.user;
}

export async function logout() {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}