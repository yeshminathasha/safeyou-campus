-- =============================================================================
-- DRAFT — assumed schema for local development only. Supersede with the real
-- backend team's migrations when available. Do not treat as final.
--
-- This is a hand-derived migration for a PERSONAL dev Supabase project only.
-- It is NOT Part 1's real migration set (there is no supabase/migrations/
-- from Part 1 yet). Push this to your own throwaway project to unblock
-- Part 2 (src/config, src/services, src/store, src/types) type-checking and
-- manual testing. See ../../docs/assumed-schema.md for the column-by-column
-- rationale and every doubtful/ambiguous call made below.
--
-- No Row Level Security policies are defined here on purpose — RLS is
-- Part 1's ownership. Do not expose a project using only this migration to
-- untrusted clients.
-- =============================================================================

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- 1. profiles
-- Public profile row, 1:1 with auth.users. `id` intentionally has no default
-- — it must be set explicitly to the auth.users.id it mirrors.
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  phone text,
  avatar_url text,
  date_of_birth date,
  emergency_message text,
  home_lat numeric,
  home_lng numeric,
  is_onboarded boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- 2. contacts
-- ---------------------------------------------------------------------------
create table public.contacts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  contact_user_id uuid references public.profiles (id) on delete set null,
  name text not null,
  phone text not null,
  relationship text,
  priority integer not null default 0,
  is_app_user boolean not null default false,
  invite_status text not null default 'none'
    check (invite_status in ('none', 'pending', 'accepted', 'declined')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, phone)
);

create index contacts_user_id_idx on public.contacts (user_id);
create index contacts_contact_user_id_idx on public.contacts (contact_user_id);

-- ---------------------------------------------------------------------------
-- 3. journeys
-- ---------------------------------------------------------------------------
create table public.journeys (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  start_lat numeric not null,
  start_lng numeric not null,
  start_address text,
  destination_lat numeric,
  destination_lng numeric,
  destination_address text,
  planned_route jsonb,
  notify_contact_ids uuid[],
  status text not null default 'active'
    check (status in ('active', 'completed', 'cancelled')),
  eta timestamptz,
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  created_at timestamptz not null default now()
);

create index journeys_user_id_idx on public.journeys (user_id);
create index journeys_status_idx on public.journeys (status);
create index journeys_start_lat_lng_idx on public.journeys (start_lat, start_lng);

-- ---------------------------------------------------------------------------
-- 3b. journey_locations — live pings tied to a journey
-- ---------------------------------------------------------------------------
create table public.journey_locations (
  id uuid primary key default gen_random_uuid(),
  journey_id uuid not null references public.journeys (id) on delete cascade,
  lat numeric not null,
  lng numeric not null,
  recorded_at timestamptz not null default now(),
  speed numeric,
  heading numeric,
  accuracy numeric,
  created_at timestamptz not null default now()
);

create index journey_locations_journey_id_recorded_at_idx
  on public.journey_locations (journey_id, recorded_at);

-- ---------------------------------------------------------------------------
-- 4. incidents
-- ---------------------------------------------------------------------------
create table public.incidents (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid references public.profiles (id) on delete set null,
  type text not null,
  description text,
  lat numeric not null,
  lng numeric not null,
  address text,
  severity text not null default 'medium'
    check (severity in ('low', 'medium', 'high', 'critical')),
  occurred_at timestamptz not null default now(),
  moderation_status text not null default 'pending'
    check (moderation_status in ('pending', 'approved', 'rejected')),
  moderated_by uuid references public.profiles (id) on delete set null,
  moderated_at timestamptz,
  created_at timestamptz not null default now()
);

create index incidents_lat_lng_idx on public.incidents (lat, lng);
create index incidents_moderation_status_idx on public.incidents (moderation_status);
create index incidents_occurred_at_idx on public.incidents (occurred_at);
create index incidents_reporter_id_idx on public.incidents (reporter_id);

-- ---------------------------------------------------------------------------
-- 5. sos_events
-- ---------------------------------------------------------------------------
create table public.sos_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  journey_id uuid references public.journeys (id) on delete set null,
  lat numeric not null,
  lng numeric not null,
  triggered_at timestamptz not null default now(),
  trigger_source text
    check (trigger_source in ('manual', 'shake', 'voice', 'auto_no_checkin')),
  status text not null default 'active'
    check (status in ('active', 'resolved', 'cancelled')),
  resolved_at timestamptz,
  resolved_by uuid references public.profiles (id) on delete set null,
  notes text,
  created_at timestamptz not null default now()
);

create index sos_events_user_id_idx on public.sos_events (user_id);
create index sos_events_status_idx on public.sos_events (status);
create index sos_events_journey_id_idx on public.sos_events (journey_id);

-- ---------------------------------------------------------------------------
-- 5b. sos_event_contacts — which contacts were notified, per-contact status
-- ---------------------------------------------------------------------------
create table public.sos_event_contacts (
  id uuid primary key default gen_random_uuid(),
  sos_event_id uuid not null references public.sos_events (id) on delete cascade,
  contact_id uuid not null references public.contacts (id) on delete cascade,
  notification_channel text
    check (notification_channel in ('sms', 'push', 'call', 'email')),
  delivery_status text not null default 'pending'
    check (delivery_status in ('pending', 'sent', 'failed', 'acknowledged')),
  notified_at timestamptz,
  created_at timestamptz not null default now(),
  unique (sos_event_id, contact_id)
);

create index sos_event_contacts_sos_event_id_idx on public.sos_event_contacts (sos_event_id);
create index sos_event_contacts_contact_id_idx on public.sos_event_contacts (contact_id);

-- ---------------------------------------------------------------------------
-- 6. risk_zones
-- Supports BOTH center+radius and polygon representations (nullable columns,
-- a row uses one or the other) — a placeholder until Part 1 picks one.
-- ---------------------------------------------------------------------------
create table public.risk_zones (
  id uuid primary key default gen_random_uuid(),
  name text,
  description text,
  risk_level text not null default 'medium'
    check (risk_level in ('low', 'medium', 'high')),
  source text,
  center_lat numeric not null,
  center_lng numeric not null,
  radius_meters numeric,
  polygon jsonb,
  is_active boolean not null default true,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index risk_zones_center_lat_lng_idx on public.risk_zones (center_lat, center_lng);
create index risk_zones_risk_level_idx on public.risk_zones (risk_level);
create index risk_zones_is_active_idx on public.risk_zones (is_active);
