-- ============================================================================
-- SREEHARI J P — NEXUS Security, Storage & Schema Migration (Idempotent)
-- Safe for existing databases: preserves all tables, records, and files.
-- Do NOT execute without reviewing pg_policies output on your target DB.
-- ============================================================================

create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. VERIFY / CREATE UPDATED_AT TRIGGER FUNCTION SAFELY
-- ----------------------------------------------------------------------------
do $$
begin
  if not exists (
    select 1
    from pg_catalog.pg_proc p
    join pg_catalog.pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname = 'handle_updated_at'
  ) then
    create function public.handle_updated_at()
    returns trigger
    language plpgsql
    set search_path = pg_catalog, public
    as $fn$
    begin
      new.updated_at = pg_catalog.timezone('utc', pg_catalog.now());
      return new;
    end;
    $fn$;
  else
    -- Harden existing function search_path without breaking dependent triggers
    alter function public.handle_updated_at() set search_path = pg_catalog, public;
  end if;
end
$$;

-- ----------------------------------------------------------------------------
-- 2. ADMIN ALLOWLIST & HARDENED SECURITY DEFINER AUTHORIZATION HELPER
-- ----------------------------------------------------------------------------
create table if not exists public.admin_allowlist (
  email text primary key,
  is_active boolean not null default true,
  created_at timestamptz not null default pg_catalog.timezone('utc', pg_catalog.now())
);

alter table public.admin_allowlist enable row level security;

-- Drop any policies on admin_allowlist so it is never readable/writable via API
do $$
declare
  pol record;
begin
  for pol in
    select policyname
    from pg_catalog.pg_policies
    where schemaname = 'public'
      and tablename = 'admin_allowlist'
  loop
    execute format('drop policy if exists %I on public.admin_allowlist', pol.policyname);
  end loop;
end
$$;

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
      where pg_catalog.lower(a.email) = pg_catalog.lower(pg_catalog.coalesce(auth.jwt() ->> 'email', ''))
        and a.is_active = true
    );
$$;

do $$
begin
  alter function public.is_admin() owner to postgres;
exception
  when insufficient_privilege then null;
  when undefined_object then null;
end
$$;

revoke all on function public.is_admin() from public;
revoke all on function public.is_admin() from anon;
grant execute on function public.is_admin() to authenticated;

-- ----------------------------------------------------------------------------
-- 3. SAFE SCHEMA ADDITIONS & PRIVATE TABLES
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
    where conname = 'certificates_verification_status_check'
  ) then
    alter table public.certificates
      add constraint certificates_verification_status_check
      check (verification_status in ('Pending', 'Verified', 'Rejected'));
  end if;
end
$$;

-- Existing verified seed records that have no verification_status set yet default to Pending;
-- preserve existing records without inventing unverified status if already set.

-- Separate private table for certificate uploaded documents & review notes (Admin-only)
create table if not exists public.certificate_documents (
  id uuid primary key default gen_random_uuid(),
  certificate_id uuid not null unique references public.certificates(id) on delete cascade,
  storage_bucket text not null default 'portfolio-private-docs',
  storage_path text not null,
  mime_type text default '',
  size_bytes bigint default 0,
  review_notes text default '',
  created_at timestamptz not null default pg_catalog.timezone('utc', pg_catalog.now()),
  updated_at timestamptz not null default pg_catalog.timezone('utc', pg_catalog.now())
);

-- Separate private settings table for sensitive personal fields (Admin-only)
create table if not exists public.private_settings (
  id uuid primary key default gen_random_uuid(),
  phone text not null default '',
  updated_at timestamptz not null default pg_catalog.timezone('utc', pg_catalog.now())
);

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
  created_at timestamptz not null default pg_catalog.timezone('utc', pg_catalog.now()),
  updated_at timestamptz not null default pg_catalog.timezone('utc', pg_catalog.now())
);

-- Public Conferences & Achievements table (NO internal storage paths or private columns)
create table if not exists public.conferences (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null default 'Conference Participation',
  year text not null default '2026',
  description text default '',
  sort_order integer not null default 0,
  created_at timestamptz not null default pg_catalog.timezone('utc', pg_catalog.now()),
  updated_at timestamptz not null default pg_catalog.timezone('utc', pg_catalog.now())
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
  created_at timestamptz not null default pg_catalog.timezone('utc', pg_catalog.now()),
  updated_at timestamptz not null default pg_catalog.timezone('utc', pg_catalog.now())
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
-- 4. REAL PHONE PRIVACY ENFORCEMENT & LEGACY PHONE AUDIT
-- ----------------------------------------------------------------------------
-- Audit any legacy profiles.phone column if present: migrate to private_settings & scrub
do $$
declare
  has_legacy_phone boolean;
  legacy_val text;
begin
  select exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'profiles'
      and column_name = 'phone'
  ) into has_legacy_phone;

  if has_legacy_phone then
    execute 'select coalesce(max(phone), '''') from public.profiles where coalesce(phone, '''') <> ''''' into legacy_val;
    if coalesce(legacy_val, '') <> '' then
      if not exists (select 1 from public.private_settings) then
        insert into public.private_settings (phone) values (legacy_val);
      else
        update public.private_settings
        set phone = legacy_val
        where coalesce(phone, '') = '';
      end if;
    end if;
    -- Scrub any legacy phone column so public profile queries cannot leak it
    execute 'update public.profiles set phone = '''' where coalesce(phone, '''') <> ''''';
  end if;

  if not exists (select 1 from public.private_settings) then
    insert into public.private_settings (phone) values ('');
  end if;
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
    select pg_catalog.coalesce(ps.phone, '')
    into admin_phone
    from public.private_settings ps
    order by ps.updated_at desc
    limit 1;
    new.public_phone := pg_catalog.coalesce(admin_phone, '');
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
    when show_phone is true then pg_catalog.coalesce(new.phone, '')
    else ''
  end
  where public_phone is distinct from case
    when show_phone is true then pg_catalog.coalesce(new.phone, '')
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

-- Enforce initial state on existing profiles rows
update public.profiles
set public_phone = case
  when show_phone is true then coalesce((select phone from public.private_settings order by updated_at desc limit 1), '')
  else ''
end;

-- ----------------------------------------------------------------------------
-- 5. AUDIT EXISTING MEDIA ASSETS BEFORE PUBLIC READ POLICY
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
-- 6. AUDIT & REPLACE ALL EXISTING TABLE RLS POLICIES (ZERO LEFTOVER BYPASSES)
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
alter table public.publications enable row level security;
alter table public.conferences enable row level security;
alter table public.conference_documents enable row level security;

-- Drop EVERY existing policy on portfolio public tables so permissive OR-bypasses cannot linger
do $$
declare
  pol record;
begin
  for pol in
    select tablename, policyname
    from pg_catalog.pg_policies
    where schemaname = 'public'
      and tablename in (
        'profiles', 'education', 'skills', 'projects', 'experiences',
        'creative_works', 'certificates', 'certificate_documents',
        'media_assets', 'contact_messages', 'private_settings',
        'publications', 'conferences', 'conference_documents'
      )
  loop
    execute format('drop policy if exists %I on public.%I', pol.policyname, pol.tablename);
  end loop;
end
$$;

-- Public Read Policies (Legitimate public portfolio content only)
drop policy if exists "Public read profiles" on public.profiles;
create policy "Public read profiles" on public.profiles
  for select using (true);

drop policy if exists "Public read education" on public.education;
create policy "Public read education" on public.education
  for select using (true);

drop policy if exists "Public read skills" on public.skills;
create policy "Public read skills" on public.skills
  for select using (true);

drop policy if exists "Public read projects" on public.projects;
create policy "Public read projects" on public.projects
  for select using (true);

drop policy if exists "Public read experiences" on public.experiences;
create policy "Public read experiences" on public.experiences
  for select using (true);

drop policy if exists "Public read creative_works" on public.creative_works;
create policy "Public read creative_works" on public.creative_works
  for select using (true);

drop policy if exists "Public read verified certificates" on public.certificates;
create policy "Public read verified certificates" on public.certificates
  for select using (verification_status = 'Verified');

drop policy if exists "Public read public media_assets" on public.media_assets;
create policy "Public read public media_assets" on public.media_assets
  for select using (is_public = true);

drop policy if exists "Public read publications" on public.publications;
create policy "Public read publications" on public.publications
  for select using (true);

drop policy if exists "Public read conferences" on public.conferences;
create policy "Public read conferences" on public.conferences
  for select using (true);

-- Public Contact Submission (Enforces valid bounds & prevents status spoofing)
drop policy if exists "Public insert contact_messages" on public.contact_messages;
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
drop policy if exists "Admin manage profiles" on public.profiles;
create policy "Admin manage profiles" on public.profiles
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Admin manage education" on public.education;
create policy "Admin manage education" on public.education
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Admin manage skills" on public.skills;
create policy "Admin manage skills" on public.skills
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Admin manage projects" on public.projects;
create policy "Admin manage projects" on public.projects
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Admin manage experiences" on public.experiences;
create policy "Admin manage experiences" on public.experiences
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Admin manage creative_works" on public.creative_works;
create policy "Admin manage creative_works" on public.creative_works
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Admin manage certificates" on public.certificates;
create policy "Admin manage certificates" on public.certificates
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Admin manage certificate_documents" on public.certificate_documents;
create policy "Admin manage certificate_documents" on public.certificate_documents
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Admin manage media_assets" on public.media_assets;
create policy "Admin manage media_assets" on public.media_assets
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Admin manage contact_messages" on public.contact_messages;
create policy "Admin manage contact_messages" on public.contact_messages
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Admin manage private_settings" on public.private_settings;
create policy "Admin manage private_settings" on public.private_settings
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Admin manage publications" on public.publications;
create policy "Admin manage publications" on public.publications
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Admin manage conferences" on public.conferences;
create policy "Admin manage conferences" on public.conferences
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Admin manage conference_documents" on public.conference_documents;
create policy "Admin manage conference_documents" on public.conference_documents
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- ----------------------------------------------------------------------------
-- 7. STORAGE BUCKETS & AUDITED STORAGE OBJECT POLICIES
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

-- Drop known legacy storage policies AND any policy referencing our portfolio buckets
drop policy if exists "Public read portfolio-media" on storage.objects;
drop policy if exists "Admin upload portfolio-media" on storage.objects;
drop policy if exists "Admin update portfolio-media" on storage.objects;
drop policy if exists "Admin delete portfolio-media" on storage.objects;

do $$
declare
  sp record;
begin
  for sp in
    select policyname, qual, with_check
    from pg_catalog.pg_policies
    where schemaname = 'storage'
      and tablename = 'objects'
  loop
    if coalesce(sp.qual, '') ~* 'portfolio-(media|resumes|avatars|private-docs)'
       or coalesce(sp.with_check, '') ~* 'portfolio-(media|resumes|avatars|private-docs)'
       or sp.policyname in (
         'Public read public portfolio buckets',
         'Admin read private docs',
         'Admin upload portfolio objects',
         'Admin update portfolio objects',
         'Admin delete portfolio objects'
       )
    then
      execute format('drop policy if exists %I on storage.objects', sp.policyname);
    elsif trim(coalesce(sp.qual, '')) = 'true'
       or trim(coalesce(sp.with_check, '')) = 'true'
    then
      raise notice 'AUDIT WARNING: Unscoped permissive storage.objects policy detected: % (qual=%, with_check=%). Review and scope by bucket_id.',
        sp.policyname, sp.qual, sp.with_check;
    end if;
  end loop;
end
$$;

drop policy if exists "Public read public portfolio buckets" on storage.objects;
create policy "Public read public portfolio buckets"
  on storage.objects for select
  using (bucket_id in ('portfolio-media', 'portfolio-resumes', 'portfolio-avatars'));

drop policy if exists "Admin read private docs" on storage.objects;
create policy "Admin read private docs"
  on storage.objects for select to authenticated
  using (bucket_id = 'portfolio-private-docs' and public.is_admin());

drop policy if exists "Admin upload portfolio objects" on storage.objects;
create policy "Admin upload portfolio objects"
  on storage.objects for insert to authenticated
  with check (
    bucket_id in ('portfolio-media', 'portfolio-resumes', 'portfolio-avatars', 'portfolio-private-docs')
    and public.is_admin()
  );

drop policy if exists "Admin update portfolio objects" on storage.objects;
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

drop policy if exists "Admin delete portfolio objects" on storage.objects;
create policy "Admin delete portfolio objects"
  on storage.objects for delete to authenticated
  using (
    bucket_id in ('portfolio-media', 'portfolio-resumes', 'portfolio-avatars', 'portfolio-private-docs')
    and public.is_admin()
  );
