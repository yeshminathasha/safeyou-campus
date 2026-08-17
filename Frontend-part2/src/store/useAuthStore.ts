/**
 * Auth store — subscribes to authService.onAuthStateChange and keeps
 * user/session/isLoading/isAuthenticated in sync. Never touches supabase
 * directly; everything goes through authService.
 */

import type { Session } from '@supabase/supabase-js';
import { create } from 'zustand';

import { getCurrentUser, onAuthStateChange } from '@/services/authService';
import type { User } from '@/types/user';

interface AuthState {
  user: User | null;
  session: Session | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  /** Starts the auth-state subscription; call once at app init. Returns the unsubscribe function. */
  initialize: () => () => void;
}

export const useAuthStore = create<AuthState>()((set) => ({
  user: null,
  session: null,
  isLoading: true,
  isAuthenticated: false,

  initialize: () => {
    // Supabase fires an 'INITIAL_SESSION' event as the first callback
    // invocation after subscribing, so this alone seeds the initial state —
    // no separate getCurrentSession() call is needed on top of it.
    const unsubscribe = onAuthStateChange((_event, session) => {
      if (!session) {
        set({ session: null, user: null, isAuthenticated: false, isLoading: false });
        return;
      }

      // Auth state is known immediately; the profile row is fetched
      // separately (onAuthStateChange only carries the auth session, not
      // the profiles row), so isLoading stays true until that resolves.
      set({ session, isAuthenticated: true, isLoading: true });

      void getCurrentUser().then(({ data: user }) => {
        set({ user, isLoading: false });
      });
    });

    return unsubscribe;
  },
}));
