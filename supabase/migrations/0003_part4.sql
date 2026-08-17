-- SafeYou-Campus: Part 4 additions
-- - trusted_contacts.is_primary (SOS auto-select primary contact)
-- - users.photo_url (profile picture shown on My Account)
-- - users.biometric_enabled (My Account biometric quick-login toggle)
-- - users.default_anonymous (Privacy & Security anonymous identity preference)

alter table public.trusted_contacts
  add column if not exists is_primary boolean not null default false;

-- At most one primary contact per user.
create unique index if not exists trusted_contacts_one_primary_idx
  on public.trusted_contacts (user_id)
  where is_primary;

alter table public.users
  add column if not exists photo_url text;

alter table public.users
  add column if not exists biometric_enabled boolean not null default false;

alter table public.users
  add column if not exists default_anonymous boolean not null default false;