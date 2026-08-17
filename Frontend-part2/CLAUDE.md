# Project context for Claude Code

This is an Expo + React Native + TypeScript app currently migrating its backend
from Firebase (Firestore) to Supabase. The Supabase schema and edge functions
live in `supabase/` and are owned by another workstream (Part 1) — treat
`supabase/migrations/*.sql` as the source of truth for table/column names,
do not invent columns.

## My scope (Part 2 — Auth & Core Services)
I own:
- src/config/supabase.ts
- src/services/** (authService, contactService, incidentService,
  journeyService, sosService, locationService, notificationService)
- src/store/** (useAuthStore, useAppStore — Zustand)
- src/types/**

I do NOT touch supabase/migrations, supabase/functions, or any RLS policy —
that's Part 1. If something in the schema is missing or wrong, flag it in a
TODO/comment and keep going, don't try to write migrations yourself.

## Conventions
- Supabase tables use snake_case columns; TypeScript types use camelCase.
  Every service function must map between them explicitly (no raw pass-through).
- All services return a consistent shape: { data, error } — never throw on
  expected Supabase errors, only on programmer errors.
- Auth session persistence uses expo-secure-store (not AsyncStorage) for
  tokens; AsyncStorage is fine for non-sensitive cached state.
- Realtime subscriptions (if used) must be cleaned up (`.unsubscribe()`) in
  the calling component's useEffect cleanup, not inside the service itself.
- Do not delete old Firebase service files until I confirm — rename them
  with a `.firebase.bak.ts` suffix instead so I can diff against them.

## Definition of done for a service file
- Designed from scratch against docs/assumed-schema.md (no old Firestore
  code exists to port from — this is a new build)
- Has basic input validation
- Has TypeScript types imported from src/types, not redefined locally
- No `any` types
- Includes a one-line JSDoc per exported function
- Exports a small, predictable set of functions per domain (e.g. list,
  getById, create, update, delete, plus any domain-specific actions like
  sos-trigger) — keep names consistent across all service files
---

## Expo version note
This project scaffolded on Expo SDK 57. Read versioned docs at https://docs.expo.dev/versions/v57.0.0/ before writing any code (APIs have changed across versions).
