/**
 * App store — cross-cutting state (active journey, active SOS event, if
 * any) sourced from journeyService/sosService. Never touches supabase
 * directly; everything goes through those services.
 */

import { create } from 'zustand';

import * as journeyService from '@/services/journeyService';
import * as sosService from '@/services/sosService';
import type { Journey } from '@/types/journey';
import type { SosEvent } from '@/types/sosEvent';

interface AppState {
  activeJourney: Journey | null;
  activeSosEvent: SosEvent | null;
  isLoading: boolean;
  /** Re-fetches the user's active journey (the most recently started one with status 'active'), if any. */
  refreshActiveJourney: (userId: string) => Promise<void>;
  /** Re-fetches the user's active SOS event (the most recently triggered one), if any. */
  refreshActiveSosEvent: (userId: string) => Promise<void>;
  /** Refreshes both activeJourney and activeSosEvent for a user. */
  refreshAll: (userId: string) => Promise<void>;
}

export const useAppStore = create<AppState>()((set, get) => ({
  activeJourney: null,
  activeSosEvent: null,
  isLoading: false,

  refreshActiveJourney: async (userId) => {
    const { data } = await journeyService.listByUser(userId);
    const activeJourney = data?.find((journey) => journey.status === 'active') ?? null;
    set({ activeJourney });
  },

  refreshActiveSosEvent: async (userId) => {
    // getActiveByUser returns every active event (no DB constraint caps a
    // user to one); it's already ordered most-recent-first, so take [0].
    const { data } = await sosService.getActiveByUser(userId);
    const activeSosEvent = data?.[0] ?? null;
    set({ activeSosEvent });
  },

  refreshAll: async (userId) => {
    set({ isLoading: true });
    await Promise.all([get().refreshActiveJourney(userId), get().refreshActiveSosEvent(userId)]);
    set({ isLoading: false });
  },
}));
