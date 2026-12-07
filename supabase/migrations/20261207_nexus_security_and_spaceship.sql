-- ============================================================================
-- SREEHARI J P — NEXUS Security, Storage & Schema Migration (Idempotent)
-- Safe for existing databases: preserves all tables, records, and files.
-- Do NOT execute against production until reviewed and approved.
-- ============================================================================

create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. VERIFY / CREATE UPDATED_AT TRIGGER FUNCTION SAFELY (TRUE TIMESTAMPTZ)
-- ----------------------------------------------------------------------------
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
set search_path = pg_catalog, public
as $$
begin
  new.updated_at = pg_catalog.now();
  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- 2. ADMIN ALLOWLIST & HARDENED SECURITY DEFINER AUTHORIZATION HELPER
-- ----------------------------------------------------------------------------
create table if not exists public.admin_allowlist (
  email text primary key,
  is_active boolean not null default true,
  created_at timestamptz not null default pg_catalog.now()
);

alter table public.admin_allowlist enable row level security;

-- Audit and remove only PERMISSIVE policies on admin_allowlist so it is never
-- readable/writable via API; fail closed if any RESTRICTIVE policy exists.
do $$
declare
  pol record;
begin
  for pol in
    select policyname, permissive, cmd, roles, qual, with_check
    from pg_catalog.pg_policies
    where schemaname = 'public'
      and tablename = 'admin_allowlist'
  loop
    if pol.permissive = 'RESTRICTIVE' then
      raise exception 'MIGRATION BLOCKED (FAIL-CLOSED): RESTRICTIVE policy "%" on public.admin_allowlist (cmd=%, roles=%, qual=%, with_check=%) found. Review manually without auto-dropping.',
        pol.policyname, pol.cmd, pol.roles, pol.qual, pol.with_check;
    end if;
  end loop;

  for pol in
    select policyname, permissive
    from pg_catalog.pg_policies
    where schemaname = 'public'
      and tablename = 'admin_allowlist'
  loop
    if pol.permissive = 'PERMISSIVE' then
      execute format('drop policy if exists %I on public.admin_allowlist', pol.policyname);
    else
      raise exception 'MIGRATION BLOCKED (FAIL-CLOSED): Unexpected permissive value "%" for policy "%" on public.admin_allowlist.',
        pol.permissive, pol.policyname;
    end if;
  end loop;
end
$$;

revoke all on table public.admin_allowlist from PUBLIC, anon, authenticated;

-- Seed sreeharijp7@gmail.com as the sole active administrator
insert into public.admin_allowlist (email, is_active)
values ('sreeharijp7@gmail.com', true)
on conflict (email) do update set is_active = true;

update public.admin_allowlist
set is_active = false
where pg_catalog.lower(email) <> 'sreeharijp7@gmail.com'
  and is_active = true;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, public
as $$
  select
    auth.role() = 'authenticated'
    and auth.uid() is not null
    and exists (
      select 1
      from public.admin_allowlist a
      where pg_catalog.lower(a.email) = pg_catalog.lower(COALESCE(auth.jwt() ->> 'email', ''))
        and a.is_active = true
    );
$$;

alter function public.is_admin() owner to postgres;

do $$
declare
  fn_owner name;
begin
  select r.rolname
  into fn_owner
  from pg_catalog.pg_proc p
  join pg_catalog.pg_namespace n on n.oid = p.pronamespace
  join pg_catalog.pg_roles r on r.oid = p.proowner
  where n.nspname = 'public'
    and p.proname = 'is_admin';

  if fn_owner is distinct from 'postgres' then
    raise exception 'OWNERSHIP VERIFICATION FAILED: public.is_admin() owner is "%", expected "postgres".', fn_owner;
  end if;
end
$$;

revoke all on function public.is_admin() from PUBLIC, anon;
grant execute on function public.is_admin() to authenticated;

-- ----------------------------------------------------------------------------
-- 3. SAFE SCHEMA ADDITIONS & PRIVATE TABLES (NON-DESTRUCTIVE)
-- ----------------------------------------------------------------------------
alter table public.profiles
  add column if not exists designation text default 'MCA Student',
  add column if not exists hero_intro text default 'A digital universe where engineering and creative expression come together.',
  add column if not exists avatar_position text default '50% 50%',
  add column if not exists avatar_zoom numeric default 1,
  add column if not exists public_phone text not null default '',
  add column if not exists show_phone boolean not null default false,
  add column if not exists interests jsonb not null default '[]'::jsonb,
  add column if not exists languages jsonb not null default '[]'::jsonb,
  add column if not exists leetcode_summary jsonb not null default '{}'::jsonb,
  add column if not exists website_settings jsonb not null default '{}'::jsonb;

-- Certificates public metadata table (never stores private file paths or review notes)
alter table public.certificates
  add column if not exists verification_status text not null default 'Pending',
  add column if not exists reviewed_at timestamptz;

do $$
begin
  if not exists (
    select 1
    from pg_catalog.pg_constraint
    where conrelid = 'public.certificates'::regclass
      and conname = 'certificates_verification_status_check'
  ) then
    alter table public.certificates
      add constraint certificates_verification_status_check
      check (verification_status in ('Pending', 'Verified', 'Rejected'));
  end if;
end
$$;

-- Separate private table for certificate uploaded documents & review notes (Admin-only)
create table if not exists public.certificate_documents (
  id uuid primary key default gen_random_uuid(),
  certificate_id uuid not null unique references public.certificates(id) on delete cascade,
  storage_bucket text not null default 'portfolio-private-docs',
  storage_path text not null,
  mime_type text default '',
  size_bytes bigint default 0,
  review_notes text default '',
  created_at timestamptz not null default pg_catalog.now(),
  updated_at timestamptz not null default pg_catalog.now()
);

-- Separate singleton private settings table (Admin-only) + non-destructive backup archive
create table if not exists public.private_settings (
  id uuid primary key default gen_random_uuid(),
  singleton_lock boolean not null default true,
  phone text not null default '',
  updated_at timestamptz not null default pg_catalog.now()
);

alter table public.private_settings
  add column if not exists singleton_lock boolean not null default true;

create table if not exists public.private_settings_legacy_backup (
  id uuid primary key default gen_random_uuid(),
  source_table text not null,
  source_record_id text not null,
  phone_value text not null,
  backed_up_at timestamptz not null default pg_catalog.now(),
  unique (source_table, source_record_id, phone_value)
);

-- Preserve every existing private_settings row and normalize singleton_lock = true
-- BEFORE adding CHECK and UNIQUE constraints (handles 0, 1, or N legacy rows).
do $$
declare
  ps_count int;
  keeper_id uuid;
  best_phone text;
  nonempty_source_cnt int;
  preserved_count int;
begin
  select count(*) into ps_count from public.private_settings;

  if ps_count > 1 then
    -- Archive all existing non-empty phone records so zero data is ever silently lost
    insert into public.private_settings_legacy_backup (source_table, source_record_id, phone_value)
    select 'private_settings', id::text, phone
    from public.private_settings
    where COALESCE(phone, '') <> ''
    on conflict (source_table, source_record_id, phone_value) do nothing;

    select count(*) into nonempty_source_cnt
    from public.private_settings
    where COALESCE(phone, '') <> '';

    select count(*) into preserved_count
    from public.private_settings_legacy_backup
    where source_table = 'private_settings';

    if preserved_count < nonempty_source_cnt then
      raise exception 'DATA PRESERVATION FAILURE: Expected % private_settings phone rows archived, got %.',
        nonempty_source_cnt, preserved_count;
    end if;

    select id into keeper_id
    from public.private_settings
    order by (COALESCE(phone, '') <> '') desc, updated_at desc nulls last, id
    limit 1;

    select COALESCE(phone, '') into best_phone
    from public.private_settings
    where id = keeper_id;

    update public.private_settings
    set phone = best_phone,
        singleton_lock = true
    where id = keeper_id;

    delete from public.private_settings where id <> keeper_id;
  elsif ps_count = 1 then
    -- Single-row legacy case: preserve phone if non-empty and ensure singleton_lock = true
    insert into public.private_settings_legacy_backup (source_table, source_record_id, phone_value)
    select 'private_settings', id::text, phone
    from public.private_settings
    where COALESCE(phone, '') <> ''
    on conflict (source_table, source_record_id, phone_value) do nothing;

    update public.private_settings
    set singleton_lock = true
    where singleton_lock is distinct from true;
  end if;

  -- Final safety check before applying constraints
  update public.private_settings
  set singleton_lock = true
  where singleton_lock is distinct from true;

  if not exists (
    select 1
    from pg_catalog.pg_constraint
    where conrelid = 'public.private_settings'::regclass
      and conname = 'private_settings_singleton_lock_check'
  ) then
    alter table public.private_settings
      add constraint private_settings_singleton_lock_check check (singleton_lock = true);
  end if;

  if not exists (
    select 1
    from pg_catalog.pg_constraint
    where conrelid = 'public.private_settings'::regclass
      and conname = 'private_settings_singleton_lock_key'
  ) then
    alter table public.private_settings
      add constraint private_settings_singleton_lock_key unique (singleton_lock);
  end if;
end
$$;

-- Publications table (Public metadata, Admin-only writes)
create table if not exists public.publications (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  isbn text default '',
  role text default 'Author',
  publisher text default '',
  year text default '',
  url text default '',
  description text default '',
  sort_order integer not null default 0,
  created_at timestamptz not null default pg_catalog.now(),
  updated_at timestamptz not null default pg_catalog.now()
);

-- Public Conferences & Achievements table (NO internal storage paths or private columns)
create table if not exists public.conferences (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null default 'Conference Participation',
  year text not null default '2026',
  description text default '',
  sort_order integer not null default 0,
  created_at timestamptz not null default pg_catalog.now(),
  updated_at timestamptz not null default pg_catalog.now()
);

-- Separate private table for conference supporting documents (Admin-only)
create table if not exists public.conference_documents (
  id uuid primary key default gen_random_uuid(),
  conference_id uuid not null unique references public.conferences(id) on delete cascade,
  title text not null default 'Supporting Document',
  storage_bucket text not null default 'portfolio-private-docs',
  storage_path text not null,
  mime_type text default '',
  size_bytes bigint default 0,
  created_at timestamptz not null default pg_catalog.now(),
  updated_at timestamptz not null default pg_catalog.now()
);

-- Ensure updated_at triggers exist cleanly without duplicates
drop trigger if exists trg_certificate_documents_updated_at on public.certificate_documents;
create trigger trg_certificate_documents_updated_at
  before update on public.certificate_documents
  for each row execute function public.handle_updated_at();

drop trigger if exists trg_private_settings_updated_at on public.private_settings;
create trigger trg_private_settings_updated_at
  before update on public.private_settings
  for each row execute function public.handle_updated_at();

drop trigger if exists trg_publications_updated_at on public.publications;
create trigger trg_publications_updated_at
  before update on public.publications
  for each row execute function public.handle_updated_at();

drop trigger if exists trg_conferences_updated_at on public.conferences;
create trigger trg_conferences_updated_at
  before update on public.conferences
  for each row execute function public.handle_updated_at();

drop trigger if exists trg_conference_documents_updated_at on public.conference_documents;
create trigger trg_conference_documents_updated_at
  before update on public.conference_documents
  for each row execute function public.handle_updated_at();

-- ----------------------------------------------------------------------------
-- 4. NON-DESTRUCTIVE LEGACY PHONE MIGRATION & REAL PHONE PRIVACY ENFORCEMENT
-- ----------------------------------------------------------------------------
-- Legacy sensitive columns on public.profiles (e.g., phone, dob, date_of_birth,
-- address, street_address, private_email) are NEVER cleared or deleted.
-- Direct access to public.profiles is revoked from PUBLIC and anon; public
-- visitors read only the explicitly allowlisted public.public_profiles view.
do $$
declare
  has_legacy_phone boolean;
  source_nonempty int;
  archived_count int;
  primary_phone text;
begin
  select exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'profiles'
      and column_name = 'phone'
  ) into has_legacy_phone;

  if has_legacy_phone then
    -- Archive EVERY distinct non-empty phone from profiles without using MAX() or deleting source data
    execute $q$
      insert into public.private_settings_legacy_backup (source_table, source_record_id, phone_value)
      select 'profiles', id::text, phone
      from public.profiles
      where COALESCE(phone, '') <> ''
      on conflict (source_table, source_record_id, phone_value) do nothing
    $q$;

    execute 'select count(*) from public.profiles where COALESCE(phone, '''') <> ''''' into source_nonempty;
    select count(*) into archived_count
    from public.private_settings_legacy_backup
    where source_table = 'profiles';

    if archived_count < source_nonempty then
      raise exception 'DATA PRESERVATION FAILURE: Expected % legacy profile phone rows archived, got %.', source_nonempty, archived_count;
    end if;

    execute 'select COALESCE(phone, '''') from public.profiles where COALESCE(phone, '''') <> '''' order by updated_at desc nulls last, id limit 1'
      into primary_phone;

    if COALESCE(primary_phone, '') <> '' then
      insert into public.private_settings (singleton_lock, phone)
      values (true, primary_phone)
      on conflict (singleton_lock) do update
        set phone = case
          when COALESCE(public.private_settings.phone, '') = '' then excluded.phone
          else public.private_settings.phone
        end;
    end if;
  end if;

  insert into public.private_settings (singleton_lock, phone)
  values (true, '')
  on conflict (singleton_lock) do nothing;
end
$$;

create or replace function public.sync_profile_public_phone()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  admin_phone text;
begin
  if new.show_phone is true then
    select COALESCE(ps.phone, '')
    into admin_phone
    from public.private_settings ps
    where ps.singleton_lock = true
    limit 1;
    new.public_phone := COALESCE(admin_phone, '');
  else
    new.public_phone := '';
  end if;
  return new;
end;
$$;

create or replace function public.propagate_private_phone_to_profile()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
begin
  update public.profiles
  set public_phone = case
    when show_phone is true then COALESCE(new.phone, '')
    else ''
  end
  where public_phone is distinct from case
    when show_phone is true then COALESCE(new.phone, '')
    else ''
  end;
  return new;
end;
$$;

drop trigger if exists trg_profiles_sync_public_phone on public.profiles;
create trigger trg_profiles_sync_public_phone
  before insert or update of show_phone, public_phone on public.profiles
  for each row execute function public.sync_profile_public_phone();

drop trigger if exists trg_private_settings_sync_phone on public.private_settings;
create trigger trg_private_settings_sync_phone
  after insert or update of phone on public.private_settings
  for each row execute function public.propagate_private_phone_to_profile();

-- Enforce initial public_phone synchronization on existing profiles rows
update public.profiles
set public_phone = case
  when show_phone is true then COALESCE((select phone from public.private_settings where singleton_lock = true limit 1), '')
  else ''
end;

-- ----------------------------------------------------------------------------
-- 5. RESTRICTED & SANITIZED PUBLIC PROFILE VIEW
-- ----------------------------------------------------------------------------
-- Public visitors NEVER query public.profiles directly; they read public.public_profiles.
-- JSONB fields (website_settings, social_links, leetcode_summary) are explicitly
-- whitelisted key-by-key so no arbitrary private keys can ever be exposed.
-- Note: profiles.email is intentionally public for portfolio contact (e.g. sreeharijp7@gmail.com).
create or replace function public.get_public_profiles()
returns table (
  id uuid,
  full_name text,
  park_title text,
  designation text,
  headline text,
  subheadline text,
  hero_intro text,
  bio text,
  location text,
  email text,
  availability text,
  avatar_url text,
  avatar_position text,
  avatar_zoom numeric,
  public_phone text,
  show_phone boolean,
  resume_url text,
  resume_filename text,
  resume_updated_at timestamptz,
  social_links jsonb,
  highlights jsonb,
  interests jsonb,
  languages jsonb,
  leetcode_summary jsonb,
  website_settings jsonb,
  updated_at timestamptz
)
language sql
stable
security definer
set search_path = pg_catalog, public
as $$
  select
    p.id,
    p.full_name,
    p.park_title,
    p.designation,
    p.headline,
    p.subheadline,
    p.hero_intro,
    p.bio,
    p.location,
    p.email,
    p.availability,
    p.avatar_url,
    p.avatar_position,
    p.avatar_zoom,
    case when p.show_phone is true then COALESCE(p.public_phone, '') else '' end as public_phone,
    p.show_phone,
    p.resume_url,
    p.resume_filename,
    p.resume_updated_at,
    jsonb_build_object(
      'github', COALESCE(p.social_links ->> 'github', ''),
      'linkedin', COALESCE(p.social_links ->> 'linkedin', ''),
      'youtube', COALESCE(p.social_links ->> 'youtube', ''),
      'instagram', COALESCE(p.social_links ->> 'instagram', ''),
      'behance', COALESCE(p.social_links ->> 'behance', '')
    ) as social_links,
    p.highlights,
    p.interests,
    p.languages,
    jsonb_build_object(
      'solved_count', COALESCE(p.leetcode_summary ->> 'solved_count', ''),
      'focus_areas', COALESCE(p.leetcode_summary -> 'focus_areas', '[]'::jsonb),
      'profile_url', COALESCE(p.leetcode_summary ->> 'profile_url', '')
    ) as leetcode_summary,
    jsonb_build_object(
      'show_3d_experience', COALESCE((p.website_settings ->> 'show_3d_experience')::boolean, true),
      'show_interests', COALESCE((p.website_settings ->> 'show_interests')::boolean, true),
      'show_languages', COALESCE((p.website_settings ->> 'show_languages')::boolean, true),
      'show_leetcode', COALESCE((p.website_settings ->> 'show_leetcode')::boolean, true),
      'show_publications', COALESCE((p.website_settings ->> 'show_publications')::boolean, true),
      'show_conferences', COALESCE((p.website_settings ->> 'show_conferences')::boolean, true),
      'deck_order', COALESCE(p.website_settings -> 'deck_order', '["tech-lab","creative","achievements","connection"]'::jsonb),
      'deck_labels', COALESCE(p.website_settings -> 'deck_labels', '{}'::jsonb)
    ) as website_settings,
    p.updated_at
  from public.profiles p;
$$;

alter function public.get_public_profiles() owner to postgres;

create or replace view public.public_profiles
  with (security_barrier = true)
as
  select * from public.get_public_profiles();

alter view public.public_profiles owner to postgres;

do $$
declare
  fn_owner name;
  vw_owner name;
begin
  select r.rolname
  into fn_owner
  from pg_catalog.pg_proc p
  join pg_catalog.pg_namespace n on n.oid = p.pronamespace
  join pg_catalog.pg_roles r on r.oid = p.proowner
  where n.nspname = 'public'
    and p.proname = 'get_public_profiles';

  if fn_owner is distinct from 'postgres' then
    raise exception 'OWNERSHIP VERIFICATION FAILED: public.get_public_profiles() owner is "%", expected "postgres".', fn_owner;
  end if;

  select r.rolname
  into vw_owner
  from pg_catalog.pg_class c
  join pg_catalog.pg_namespace n on n.oid = c.relnamespace
  join pg_catalog.pg_roles r on r.oid = c.relowner
  where n.nspname = 'public'
    and c.relname = 'public_profiles';

  if vw_owner is distinct from 'postgres' then
    raise exception 'OWNERSHIP VERIFICATION FAILED: public.public_profiles owner is "%", expected "postgres".', vw_owner;
  end if;
end
$$;

revoke all on function public.get_public_profiles() from PUBLIC;
grant execute on function public.get_public_profiles() to anon, authenticated;

revoke all on table public.public_profiles from PUBLIC, anon, authenticated;
grant select on table public.public_profiles to anon, authenticated;

-- ----------------------------------------------------------------------------
-- 6. AUDIT EXISTING MEDIA ASSETS BEFORE PUBLIC READ POLICY
-- ----------------------------------------------------------------------------
alter table public.media_assets
  add column if not exists is_public boolean not null default true;

update public.media_assets
set is_public = false
where bucket = 'portfolio-private-docs'
   or folder in ('certificates', 'conferences', 'private', 'documents')
   or storage_path ~* '(certificate|private|transcript|passport|aadhaar|pan|dob|confidential)'
   or title ~* '(certificate|private|transcript|confidential)';

-- ----------------------------------------------------------------------------
-- 7. AUDIT & REPLACE ALL EXISTING TABLE RLS POLICIES & EFFECTIVE PRIVILEGES
-- ----------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.education enable row level security;
alter table public.skills enable row level security;
alter table public.projects enable row level security;
alter table public.experiences enable row level security;
alter table public.creative_works enable row level security;
alter table public.certificates enable row level security;
alter table public.certificate_documents enable row level security;
alter table public.media_assets enable row level security;
alter table public.contact_messages enable row level security;
alter table public.private_settings enable row level security;
alter table public.private_settings_legacy_backup enable row level security;
alter table public.publications enable row level security;
alter table public.conferences enable row level security;
alter table public.conference_documents enable row level security;

-- Audit ALL existing policies on targeted public tables BEFORE dropping anything:
--   1) Never drop RESTRICTIVE policies regardless of name; fail closed if any exist
--      on a targeted table so they receive manual review.
--   2) Drop existing policies ONLY when permissive = 'PERMISSIVE' is explicitly verified,
--      eliminating any lingering permissive OR-bypasses cleanly and idempotently.
do $$
declare
  pol record;
begin
  for pol in
    select tablename, policyname, permissive, cmd, roles, qual, with_check
    from pg_catalog.pg_policies
    where schemaname = 'public'
      and tablename in (
        'profiles', 'education', 'skills', 'projects', 'experiences',
        'creative_works', 'certificates', 'certificate_documents',
        'media_assets', 'contact_messages', 'private_settings',
        'private_settings_legacy_backup', 'publications', 'conferences',
        'conference_documents'
      )
  loop
    if pol.permissive = 'RESTRICTIVE' then
      raise exception 'MIGRATION BLOCKED (FAIL-CLOSED): RESTRICTIVE policy "%" on public.% (cmd=%, roles=%, qual=%, with_check=%) found. Review manually without auto-dropping.',
        pol.policyname, pol.tablename, pol.cmd, pol.roles, pol.qual, pol.with_check;
    end if;
  end loop;

  for pol in
    select tablename, policyname, permissive
    from pg_catalog.pg_policies
    where schemaname = 'public'
      and tablename in (
        'profiles', 'education', 'skills', 'projects', 'experiences',
        'creative_works', 'certificates', 'certificate_documents',
        'media_assets', 'contact_messages', 'private_settings',
        'private_settings_legacy_backup', 'publications', 'conferences',
        'conference_documents'
      )
  loop
    if pol.permissive = 'PERMISSIVE' then
      execute format('drop policy if exists %I on public.%I', pol.policyname, pol.tablename);
    else
      raise exception 'MIGRATION BLOCKED (FAIL-CLOSED): Unexpected permissive value "%" for policy "%" on public.%.',
        pol.permissive, pol.policyname, pol.tablename;
    end if;
  end loop;
end
$$;

-- Explicitly revoke PUBLIC, anon, and authenticated defaults on ALL sensitive tables first,
-- then grant strictly the minimum required table privileges.
revoke all on table public.profiles from PUBLIC, anon, authenticated;
revoke all on table public.private_settings from PUBLIC, anon, authenticated;
revoke all on table public.private_settings_legacy_backup from PUBLIC, anon, authenticated;
revoke all on table public.certificate_documents from PUBLIC, anon, authenticated;
revoke all on table public.conference_documents from PUBLIC, anon, authenticated;
revoke all on table public.contact_messages from PUBLIC, anon, authenticated;

-- Minimum privileges for authenticated (strictly gated by public.is_admin() RLS)
grant select, insert, update, delete on table public.profiles to authenticated;
grant select, insert, update, delete on table public.private_settings to authenticated;
grant select, insert, update, delete on table public.private_settings_legacy_backup to authenticated;
grant select, insert, update, delete on table public.certificate_documents to authenticated;
grant select, insert, update, delete on table public.conference_documents to authenticated;
grant select, update, delete on table public.contact_messages to authenticated;
grant insert (name, email, inquiry_type, subject, message, status) on table public.contact_messages to anon, authenticated;

-- Minimum privileges for public portfolio tables:
-- Revoke INSERT, UPDATE, DELETE, TRUNCATE (plus any inherited PUBLIC grants) from PUBLIC, anon, authenticated;
-- Grant SELECT to anon and authenticated;
-- Grant INSERT, UPDATE, DELETE (never TRUNCATE) to authenticated (governed by public.is_admin() RLS).
revoke all on table public.education from PUBLIC, anon, authenticated;
revoke all on table public.skills from PUBLIC, anon, authenticated;
revoke all on table public.projects from PUBLIC, anon, authenticated;
revoke all on table public.experiences from PUBLIC, anon, authenticated;
revoke all on table public.creative_works from PUBLIC, anon, authenticated;
revoke all on table public.certificates from PUBLIC, anon, authenticated;
revoke all on table public.media_assets from PUBLIC, anon, authenticated;
revoke all on table public.publications from PUBLIC, anon, authenticated;
revoke all on table public.conferences from PUBLIC, anon, authenticated;

grant select on table public.education to anon, authenticated;
grant select on table public.skills to anon, authenticated;
grant select on table public.projects to anon, authenticated;
grant select on table public.experiences to anon, authenticated;
grant select on table public.creative_works to anon, authenticated;
grant select on table public.certificates to anon, authenticated;
grant select on table public.media_assets to anon, authenticated;
grant select on table public.publications to anon, authenticated;
grant select on table public.conferences to anon, authenticated;

grant insert, update, delete on table public.education to authenticated;
grant insert, update, delete on table public.skills to authenticated;
grant insert, update, delete on table public.projects to authenticated;
grant insert, update, delete on table public.experiences to authenticated;
grant insert, update, delete on table public.creative_works to authenticated;
grant insert, update, delete on table public.certificates to authenticated;
grant insert, update, delete on table public.media_assets to authenticated;
grant insert, update, delete on table public.publications to authenticated;
grant insert, update, delete on table public.conferences to authenticated;

-- Public Read Policies (Legitimate public portfolio content only; profiles excluded)
create policy "Public read education" on public.education
  for select using (true);

create policy "Public read skills" on public.skills
  for select using (true);

create policy "Public read projects" on public.projects
  for select using (true);

create policy "Public read experiences" on public.experiences
  for select using (true);

create policy "Public read creative_works" on public.creative_works
  for select using (true);

create policy "Public read verified certificates" on public.certificates
  for select using (verification_status = 'Verified');

create policy "Public read public media_assets" on public.media_assets
  for select using (is_public = true);

create policy "Public read publications" on public.publications
  for select using (true);

create policy "Public read conferences" on public.conferences
  for select using (true);

-- Public Contact Submission (Enforces valid bounds & prevents status spoofing)
create policy "Public insert contact_messages" on public.contact_messages
  for insert
  with check (
    status = 'unread'
    and pg_catalog.char_length(pg_catalog.btrim(name)) between 2 and 120
    and pg_catalog.char_length(pg_catalog.btrim(email)) between 5 and 254
    and email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'
    and pg_catalog.char_length(pg_catalog.btrim(subject)) <= 200
    and pg_catalog.char_length(pg_catalog.btrim(message)) between 5 and 4000
  );

-- Strict Administrator-Only Policies (public.is_admin() enforced)
create policy "Admin manage profiles" on public.profiles
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "Admin manage education" on public.education
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "Admin manage skills" on public.skills
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "Admin manage projects" on public.projects
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "Admin manage experiences" on public.experiences
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "Admin manage creative_works" on public.creative_works
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "Admin manage certificates" on public.certificates
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "Admin manage certificate_documents" on public.certificate_documents
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "Admin manage media_assets" on public.media_assets
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "Admin manage contact_messages" on public.contact_messages
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "Admin manage private_settings" on public.private_settings
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "Admin manage private_settings_legacy_backup" on public.private_settings_legacy_backup
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "Admin manage publications" on public.publications
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "Admin manage conferences" on public.conferences
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "Admin manage conference_documents" on public.conference_documents
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- ----------------------------------------------------------------------------
-- 8. STORAGE BUCKETS & STRICT STRUCTURAL STORAGE POLICY AUDIT
-- ----------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('portfolio-media', 'portfolio-media', true)
on conflict (id) do update set public = true;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'portfolio-resumes',
  'portfolio-resumes',
  true,
  10485760,
  array['application/pdf']
)
on conflict (id) do update set
  public = true,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'portfolio-avatars',
  'portfolio-avatars',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update set
  public = true,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'portfolio-private-docs',
  'portfolio-private-docs',
  false,
  10485760,
  array['application/pdf', 'image/jpeg', 'image/png']
)
on conflict (id) do update set
  public = false,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Structural fail-closed audit and cleanup of ALL storage.objects policies:
-- Because PostgreSQL DROP POLICY IF EXISTS does not check permissive vs restrictive,
-- and PERMISSIVE policies combine with OR, we audit existing storage.objects policies
-- BEFORE dropping anything, in strict order:
--   1) RESTRICTIVE policies FIRST: NEVER drop restrictive policies (regardless of name,
--      even if they happen to share one of our canonical or legacy policy names).
--      If a RESTRICTIVE policy references our portfolio buckets or restricts bucket_id
--      globally, fail closed and raise an exception for manual review.
--   2) PERMISSIVE policies ONLY: drop known legacy/canonical portfolio policy names or
--      any PERMISSIVE policy referencing our 4 portfolio buckets (`portfolio-media`,
--      `portfolio-resumes`, `portfolio-avatars`, `portfolio-private-docs`) before
--      recreating the canonical portfolio policies cleanly (idempotency).
--   3) Remaining PERMISSIVE policies MUST satisfy strict command-specific rules:
--      - SELECT / DELETE: `qual` must match a strict single non-portfolio bucket equality
--        (`^\(*\s*bucket_id\s*=\s*''([a-z0-9._-]+)''(?:::text)?\s*\)*$`) with no OR/tautologies.
--      - INSERT: `with_check` must match the same strict single-bucket equality.
--      - UPDATE: `qual` must match strict single-bucket equality, and if `with_check` is
--        non-null it must match the exact same bucket_id.
--      - ALL: BOTH `qual` and `with_check` must be non-null and strictly scoped to the
--        EXACT same single non-portfolio bucket (rejects `USING (bucket_id = 'other') WITH CHECK (true)`
--        and rejects missing `with_check`).
--   4) Any other PERMISSIVE policy triggers an immediate FAIL-CLOSED exception.
do $$
declare
  sp record;
  qual_match text[];
  check_match text[];
  qual_bucket text;
  check_bucket text;
  combined_expr text;
  is_safe_non_portfolio boolean;
begin
  -- Step 1 (Pass 1): Audit ALL RESTRICTIVE policies BEFORE any drop executes
  for sp in
    select policyname, permissive, cmd, roles, qual, with_check
    from pg_catalog.pg_policies
    where schemaname = 'storage'
      and tablename = 'objects'
  loop
    if sp.permissive = 'RESTRICTIVE' then
      combined_expr := COALESCE(sp.qual, '') || ' ' || COALESCE(sp.with_check, '');
      if sp.policyname in (
           'Public read public portfolio buckets',
           'Admin read private docs',
           'Admin upload portfolio objects',
           'Admin update portfolio objects',
           'Admin delete portfolio objects'
         )
         or combined_expr ~* 'portfolio-(media|resumes|avatars|private-docs)'
         or combined_expr ~* 'bucket_id'
      then
        raise exception 'MIGRATION BLOCKED (FAIL-CLOSED): RESTRICTIVE storage.objects policy "%" (cmd=%, roles=%, qual=%, with_check=%) conflicts with intended portfolio policy configuration. Review manually without auto-dropping.',
          sp.policyname, sp.cmd, sp.roles, sp.qual, sp.with_check;
      end if;
    end if;
  end loop;

  -- Step 2 & 3 (Pass 2): Drop ONLY confirmed PERMISSIVE portfolio policies,
  -- and strictly audit any remaining PERMISSIVE policies.
  for sp in
    select policyname, permissive, cmd, roles, qual, with_check
    from pg_catalog.pg_policies
    where schemaname = 'storage'
      and tablename = 'objects'
  loop
    if sp.permissive = 'RESTRICTIVE' then
      continue;
    end if;

    if sp.permissive <> 'PERMISSIVE' then
      raise exception 'MIGRATION BLOCKED (FAIL-CLOSED): Unexpected permissive value "%" for storage.objects policy "%".',
        sp.permissive, sp.policyname;
    end if;

    -- Step 2: Drop ONLY policies explicitly confirmed as PERMISSIVE that are either
    -- known legacy/canonical portfolio policy names or reference our 4 portfolio buckets
    if sp.policyname in (
         'Public read portfolio-media',
         'Admin upload portfolio-media',
         'Admin update portfolio-media',
         'Admin delete portfolio-media',
         'Public read public portfolio buckets',
         'Admin read private docs',
         'Admin upload portfolio objects',
         'Admin update portfolio objects',
         'Admin delete portfolio objects'
       )
       or COALESCE(sp.qual, '') ~* 'portfolio-(media|resumes|avatars|private-docs)'
       or COALESCE(sp.with_check, '') ~* 'portfolio-(media|resumes|avatars|private-docs)'
    then
      execute format('drop policy if exists %I on storage.objects', sp.policyname);
      continue;
    end if;

    -- Step 3: Strict command-specific audit for any remaining PERMISSIVE policy
    combined_expr := COALESCE(sp.qual, '') || ' ' || COALESCE(sp.with_check, '');

    -- Reject any boolean OR, tautologies, or 1=1 up front across both qual and with_check
    if combined_expr ~* '\y(or|true|is\s+not\s+false)\y'
       or combined_expr ~* '1\s*=\s*1'
    then
      raise exception 'MIGRATION BLOCKED (FAIL-CLOSED): Potentially permissive storage.objects policy "%" contains OR/tautology (permissive=%, cmd=%, roles=%, qual=%, with_check=%).',
        sp.policyname, sp.permissive, sp.cmd, sp.roles, sp.qual, sp.with_check;
    end if;

    qual_match := regexp_match(
      COALESCE(sp.qual, ''),
      '^\(*\s*bucket_id\s*=\s*''([a-z0-9._-]+)''(?:::text)?\s*\)*$',
      'i'
    );
    check_match := regexp_match(
      COALESCE(sp.with_check, ''),
      '^\(*\s*bucket_id\s*=\s*''([a-z0-9._-]+)''(?:::text)?\s*\)*$',
      'i'
    );
    qual_bucket := qual_match[1];
    check_bucket := check_match[1];

    is_safe_non_portfolio := case
      when sp.cmd in ('SELECT', 'DELETE') then
        qual_bucket is not null
        and sp.with_check is null
      when sp.cmd = 'INSERT' then
        check_bucket is not null
        and sp.qual is null
      when sp.cmd = 'UPDATE' then
        qual_bucket is not null
        and (sp.with_check is null or check_bucket = qual_bucket)
      when sp.cmd = 'ALL' then
        qual_bucket is not null
        and check_bucket is not null
        and qual_bucket = check_bucket
      else
        false
    end;

    if not is_safe_non_portfolio then
      raise exception 'MIGRATION BLOCKED (FAIL-CLOSED): Unscoped or unrecognized storage.objects policy "%" (permissive=%, cmd=%, roles=%, qual=%, with_check=%). Manually audit, scope strictly by bucket_id, or drop this policy before re-running.',
        sp.policyname, sp.permissive, sp.cmd, sp.roles, sp.qual, sp.with_check;
    end if;
  end loop;
end
$$;

create policy "Public read public portfolio buckets"
  on storage.objects for select
  using (bucket_id in ('portfolio-media', 'portfolio-resumes', 'portfolio-avatars'));

create policy "Admin read private docs"
  on storage.objects for select to authenticated
  using (bucket_id = 'portfolio-private-docs' and public.is_admin());

create policy "Admin upload portfolio objects"
  on storage.objects for insert to authenticated
  with check (
    bucket_id in ('portfolio-media', 'portfolio-resumes', 'portfolio-avatars', 'portfolio-private-docs')
    and public.is_admin()
  );

create policy "Admin update portfolio objects"
  on storage.objects for update to authenticated
  using (
    bucket_id in ('portfolio-media', 'portfolio-resumes', 'portfolio-avatars', 'portfolio-private-docs')
    and public.is_admin()
  )
  with check (
    bucket_id in ('portfolio-media', 'portfolio-resumes', 'portfolio-avatars', 'portfolio-private-docs')
    and public.is_admin()
  );

create policy "Admin delete portfolio objects"
  on storage.objects for delete to authenticated
  using (
    bucket_id in ('portfolio-media', 'portfolio-resumes', 'portfolio-avatars', 'portfolio-private-docs')
    and public.is_admin()
  );
