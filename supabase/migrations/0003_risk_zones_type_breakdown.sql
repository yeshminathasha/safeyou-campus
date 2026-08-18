-- Migration: add type_breakdown column to risk_zones
-- Run this in Supabase SQL Editor before redeploying incident-moderation.
--
-- The incident-moderation Edge Function writes a jsonb object like
-- {"Harassment": 2, "Theft": 1} into this column after every incident insert.
-- The CampusHeatmapScreen reads it to show the breakdown in the tap detail alert.

alter table public.risk_zones
  add column if not exists type_breakdown jsonb not null default '{}'::jsonb;

-- The Edge Function runs with the service role key (bypasses RLS), but
-- explicitly grant write access in case a stricter policy is added later.
create policy if not exists "risk zones writable by service role"
  on public.risk_zones for all
  to service_role
  using (true)
  with check (true);
