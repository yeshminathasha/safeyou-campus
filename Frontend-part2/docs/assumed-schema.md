# Assumed Schema — Personal Safety / SOS App

> **DRAFT — assumed schema for local development only. Supersede with the
> real backend team's migrations when available. Do not treat as final.**

This schema is hand-derived (no `supabase/migrations/*.sql` exist yet from
Part 1's workstream). It exists so Part 2 (`src/config`, `src/services`,
`src/store`, `src/types`) can be built and type-checked against something
concrete. Every table, column, and constraint below is a judgment call —
see the "Doubtful / ambiguous" line under each table before relying on it,
and expect renames once the real backend lands.

## Conventions used throughout

- Tables and columns: `snake_case`.
- Every table has `id uuid primary key default gen_random_uuid()` **unless
  noted otherwise** (see `profiles`, which deviates on purpose).
- Every table has `created_at timestamptz not null default now()`.
- Foreign keys are named `xxx_id` and reference the parent table's `id`.
- Timestamps are always `timestamptz`, never `text`.
- Location is stored as two separate `numeric` columns, `lat` and `lng`
  (or `*_lat` / `*_lng` when a row has more than one coordinate) — **not
  PostGIS**. This is a deliberate simplification to avoid requiring the
  `postgis` extension in a throwaway dev project. It means "nearby"/radius
  queries are done with bounding-box math in the service layer instead of
  `ST_DWithin`. Flagging this clearly per the task instructions — do not
  silently upgrade to PostGIS without Part 1 signing off, since it changes
  the column types every service function touches.
- No Row Level Security policies are included in the draft migration.
  RLS is explicitly Part 1's ownership per `CLAUDE.md` — this draft is
  for local type-checking only and is **not safe to expose publicly** as-is.

---

## 1. `profiles`

Public profile row, 1:1 with Supabase Auth's `auth.users`. Auth itself
(email/password, sessions, tokens) is entirely owned by `auth.users`; this
table only holds app-facing profile data.

| Column | Type | Nullable | Default | FK |
|---|---|---|---|---|
| `id` | `uuid` | not null | *(none — see note)* | → `auth.users.id` |
| `full_name` | `text` | null | — | — |
| `phone` | `text` | null | — | — |
| `avatar_url` | `text` | null | — | — |
| `date_of_birth` | `date` | null | — | — |
| `emergency_message` | `text` | null | — | — |
| `home_lat` | `numeric` | null | — | — |
| `home_lng` | `numeric` | null | — | — |
| `is_onboarded` | `boolean` | not null | `false` | — |
| `created_at` | `timestamptz` | not null | `now()` | — |
| `updated_at` | `timestamptz` | not null | `now()` | — |

**Indexes:** none beyond the primary key (already indexed); add a
`unique` index on `phone` later if phone becomes a lookup key for
contact-invite matching.

**Doubtful/ambiguous:** `id` intentionally has **no default** and is not a
fresh `gen_random_uuid()` — it must equal the corresponding
`auth.users.id` (set explicitly on insert, right after `supabase.auth.signUp`
succeeds), which breaks the "every table gets a defaulted id" convention on
purpose; flag this to Part 1 to confirm they're comfortable with app code
writing directly into `public.profiles` on sign-up rather than a DB trigger
doing it.

---

## 2. `contacts`

A user's trusted/emergency contacts. Can point at another registered app
user (`contact_user_id`) or just be a raw phone number.

| Column | Type | Nullable | Default | FK |
|---|---|---|---|---|
| `id` | `uuid` | not null | `gen_random_uuid()` | — |
| `user_id` | `uuid` | not null | — | → `profiles.id` |
| `contact_user_id` | `uuid` | null | — | → `profiles.id` |
| `name` | `text` | not null | — | — |
| `phone` | `text` | not null | — | — |
| `relationship` | `text` | null | — | — |
| `priority` | `integer` | not null | `0` | — |
| `is_app_user` | `boolean` | not null | `false` | — |
| `invite_status` | `text` | not null | `'none'` | — |
| `created_at` | `timestamptz` | not null | `now()` | — |
| `updated_at` | `timestamptz` | not null | `now()` | — |

**Indexes:** btree on `user_id` (list a user's contacts fast); btree on
`contact_user_id`; unique composite on `(user_id, phone)` to stop the same
number being added twice for one owner.

**Doubtful/ambiguous:** the whole `contact_user_id` / `is_app_user` /
`invite_status` trio is a guess at an "invite a contact who isn't on the
app yet, upgrade the row once they sign up" flow — the task only asked for
"registered app user or just a phone number," so this may be more machinery
than Part 1 intends; confirm before building `contactService`'s invite
logic around it.

---

## 3. `journeys`

A tracked trip a user starts and ends.

| Column | Type | Nullable | Default | FK |
|---|---|---|---|---|
| `id` | `uuid` | not null | `gen_random_uuid()` | — |
| `user_id` | `uuid` | not null | — | → `profiles.id` |
| `start_lat` | `numeric` | not null | — | — |
| `start_lng` | `numeric` | not null | — | — |
| `start_address` | `text` | null | — | — |
| `destination_lat` | `numeric` | null | — | — |
| `destination_lng` | `numeric` | null | — | — |
| `destination_address` | `text` | null | — | — |
| `planned_route` | `jsonb` | null | — | — |
| `notify_contact_ids` | `uuid[]` | null | — | — |
| `status` | `text` | not null | `'active'` | — |
| `eta` | `timestamptz` | null | — | — |
| `started_at` | `timestamptz` | not null | `now()` | — |
| `ended_at` | `timestamptz` | null | — | — |
| `created_at` | `timestamptz` | not null | `now()` | — |

`status` is constrained to `active` / `completed` / `cancelled`.

**Indexes:** btree on `user_id`; btree on `status` (fast "find my active
journey" lookups); btree on `(start_lat, start_lng)` if a future "journeys
near me" feature appears.

**Doubtful/ambiguous:** `planned_route` is a raw `jsonb` array of
`{lat, lng}` waypoints rather than a normalized waypoints table — cheaper
to write but harder to query/index; and `notify_contact_ids` is a plain
`uuid[]` rather than a join table, which means **no FK enforcement** on
those ids (Postgres can't FK-constrain array elements) — a deleted contact
silently leaves a dangling id here. Both are simplifications for a
throwaway dev schema; a real backend likely wants a `journey_contacts`
join table instead.

## 3b. `journey_locations`

Live location pings tied to a journey (kept as a separate table from
`journeys` since a journey has many pings over time).

| Column | Type | Nullable | Default | FK |
|---|---|---|---|---|
| `id` | `uuid` | not null | `gen_random_uuid()` | — |
| `journey_id` | `uuid` | not null | — | → `journeys.id` |
| `lat` | `numeric` | not null | — | — |
| `lng` | `numeric` | not null | — | — |
| `recorded_at` | `timestamptz` | not null | `now()` | — |
| `speed` | `numeric` | null | — | — |
| `heading` | `numeric` | null | — | — |
| `accuracy` | `numeric` | null | — | — |
| `created_at` | `timestamptz` | not null | `now()` | — |

**Indexes:** btree on `(journey_id, recorded_at)` (fetch a journey's ping
history in order); btree on `journey_id` alone is covered by the composite.

**Doubtful/ambiguous:** the task described pings as part of "journeys" —
I split them into their own table rather than an array/jsonb column on
`journeys` to keep write volume (one ping every few seconds) from bloating
and rewriting the parent row; confirm this matches Part 1's expectations
if they've already sketched something.

---

## 4. `incidents`

A reported incident, visible to the community (moderated).

| Column | Type | Nullable | Default | FK |
|---|---|---|---|---|
| `id` | `uuid` | not null | `gen_random_uuid()` | — |
| `reporter_id` | `uuid` | null | — | → `profiles.id` |
| `type` | `text` | not null | — | — |
| `description` | `text` | null | — | — |
| `lat` | `numeric` | not null | — | — |
| `lng` | `numeric` | not null | — | — |
| `address` | `text` | null | — | — |
| `severity` | `text` | not null | `'medium'` | — |
| `occurred_at` | `timestamptz` | not null | `now()` | — |
| `moderation_status` | `text` | not null | `'pending'` | — |
| `moderated_by` | `uuid` | null | — | → `profiles.id` |
| `moderated_at` | `timestamptz` | null | — | — |
| `created_at` | `timestamptz` | not null | `now()` | — |

`severity` is constrained to `low` / `medium` / `high` / `critical`.
`moderation_status` is constrained to `pending` / `approved` / `rejected`.

**Indexes:** btree on `(lat, lng)` (map viewport queries — bounding-box
scan, no PostGIS); btree on `moderation_status` (moderation queue); btree
on `occurred_at`; btree on `reporter_id`.

**Doubtful/ambiguous:** assumed incidents are a shared/community feed
(hence `moderation_status`) rather than private-to-reporter records —
if incidents are actually private, drop the moderation columns entirely.
Also `reporter_id` is nullable to allow anonymous reporting, which is a
guess; `type` is a free-text column rather than an enum/lookup table since
the real taxonomy (harassment, theft, assault, ...) wasn't specified.

---

## 5. `sos_events`

A triggered SOS alert.

| Column | Type | Nullable | Default | FK |
|---|---|---|---|---|
| `id` | `uuid` | not null | `gen_random_uuid()` | — |
| `user_id` | `uuid` | not null | — | → `profiles.id` |
| `journey_id` | `uuid` | null | — | → `journeys.id` |
| `lat` | `numeric` | not null | — | — |
| `lng` | `numeric` | not null | — | — |
| `triggered_at` | `timestamptz` | not null | `now()` | — |
| `trigger_source` | `text` | null | — | — |
| `status` | `text` | not null | `'active'` | — |
| `resolved_at` | `timestamptz` | null | — | — |
| `resolved_by` | `uuid` | null | — | → `profiles.id` |
| `notes` | `text` | null | — | — |
| `created_at` | `timestamptz` | not null | `now()` | — |

`trigger_source` is constrained to `manual` / `shake` / `voice` /
`auto_no_checkin`. `status` is constrained to `active` / `resolved` /
`cancelled`.

**Indexes:** btree on `user_id`; btree on `status` (find active SOS events
fast — this is the hot path); btree on `journey_id`.

**Doubtful/ambiguous:** `trigger_source` values are speculative (shake
gesture, voice trigger, "no check-in" auto-escalation) — the task didn't
specify how SOS can be triggered, so treat this list as placeholders, not
a commitment. `resolved_by` allows *any* profile, not just the triggering
user, on the assumption a contact or responder might mark it resolved —
confirm that's actually allowed before relying on it for access control.

## 5b. `sos_event_contacts`

Which contacts were notified for a given SOS event, and delivery status
per contact — modeled as a join table (not an array column) specifically
so each contact's notification can be tracked/audited independently.

| Column | Type | Nullable | Default | FK |
|---|---|---|---|---|
| `id` | `uuid` | not null | `gen_random_uuid()` | — |
| `sos_event_id` | `uuid` | not null | — | → `sos_events.id` |
| `contact_id` | `uuid` | not null | — | → `contacts.id` |
| `notification_channel` | `text` | null | — | — |
| `delivery_status` | `text` | not null | `'pending'` | — |
| `notified_at` | `timestamptz` | null | — | — |
| `created_at` | `timestamptz` | not null | `now()` | — |

`notification_channel` is constrained to `sms` / `push` / `call` /
`email`. `delivery_status` is constrained to `pending` / `sent` / `failed`
/ `acknowledged`.

**Indexes:** btree on `sos_event_id`; btree on `contact_id`; unique
composite on `(sos_event_id, contact_id)` to prevent double-notifying the
same contact for the same event.

**Doubtful/ambiguous:** whether per-channel/per-contact delivery tracking
is even needed yet, versus just a simpler `notified_contact_ids uuid[]`
on `sos_events`, is a guess in the direction of "more auditable" — cheap to
collapse later if Part 1's real schema is simpler.

---

## 6. `risk_zones`

Geographic areas flagged as higher risk.

| Column | Type | Nullable | Default | FK |
|---|---|---|---|---|
| `id` | `uuid` | not null | `gen_random_uuid()` | — |
| `name` | `text` | null | — | — |
| `description` | `text` | null | — | — |
| `risk_level` | `text` | not null | `'medium'` | — |
| `source` | `text` | null | — | — |
| `center_lat` | `numeric` | not null | — | — |
| `center_lng` | `numeric` | not null | — | — |
| `radius_meters` | `numeric` | null | — | — |
| `polygon` | `jsonb` | null | — | — |
| `is_active` | `boolean` | not null | `true` | — |
| `created_by` | `uuid` | null | — | → `profiles.id` |
| `created_at` | `timestamptz` | not null | `now()` | — |
| `updated_at` | `timestamptz` | not null | `now()` | — |

`risk_level` is constrained to `low` / `medium` / `high`.

**Indexes:** btree on `(center_lat, center_lng)`; btree on `risk_level`;
btree on `is_active`.

**Doubtful/ambiguous:** the table hedges by supporting *both*
representations the task mentioned — `center_lat`/`center_lng`/
`radius_meters` (circle) and `polygon` (jsonb array of `{lat, lng}`
points) — as nullable columns, so a row uses one or the other. That's a
placeholder, not a real design: pick exactly one representation once
Part 1 confirms how risk zones are actually authored (manual admin entry
vs. derived from an `incidents` cluster vs. imported from external data),
since it changes the geometry math in `locationService` either way.
