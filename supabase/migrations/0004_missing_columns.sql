-- SafeYou-Campus: Migration 0004
-- Adds all missing columns identified during the full project audit.
-- Run this in Supabase SQL Editor (Project → SQL Editor → New query).

-- ============================================================================
-- 1. sos_events — missing columns used by sosService.ts and sos-fanout
--    These were inserted/read by the app but never defined in the schema.
-- ============================================================================
alter table public.sos_events
  add column if not exists target_contact_id uuid references public.trusted_contacts (id) on delete set null,
  add column if not exists incident_type     text not null default 'General',
  add column if not exists notify_police     boolean not null default false,
  add column if not exists notify_hospital   boolean not null default false;

-- ============================================================================
-- 2. users — missing notification_prefs column
--    Written by NotificationSettingsScreen and read by offline-detection.
-- ============================================================================
alter table public.users
  add column if not exists notification_prefs jsonb not null default '{}'::jsonb;

-- ============================================================================
-- 3. users — smart_offline_detection column
--    Previously the Privacy & Security toggle had no backing column.
--    Now it persists correctly alongside auto_sos_on_fall / silent_alert_mode.
-- ============================================================================
alter table public.users
  add column if not exists smart_offline_detection boolean not null default true;
