-- ============================================================================
-- SREEHARI LAND — PostgreSQL / Supabase Database Schema
-- Run this script in the Supabase SQL Editor to initialize tables,
-- triggers, Row Level Security (RLS) policies, and Storage buckets.
-- ============================================================================

create extension if not exists "pgcrypto";

-- Helper trigger function for updated_at timestamps
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- 1. PROFILE INFORMATION
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key default gen_random_uuid(),
  full_name text not null default 'Sreehari',
  park_title text not null default 'SREEHARI LAND',
  headline text not null default 'Software Architect, 3D Web Designer & Creative Polymath',
  subheadline text not null default 'Step inside an interactive carnival of engineering precision, cinema, sound, and visual craft.',
  bio text not null default '',
  location text default 'India',
  email text default '',
  availability text default 'Open for Software Engineering & Creative Tech Roles',
  avatar_url text default '',
  resume_url text default '',
  resume_filename text default 'Sreehari_Resume.pdf',
  resume_updated_at timestamptz default timezone('utc', now()),
  social_links jsonb not null default '{"github":"","linkedin":"","youtube":"","instagram":"","behance":""}'::jsonb,
  highlights jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.handle_updated_at();

-- ----------------------------------------------------------------------------
-- 2. EDUCATION
-- ----------------------------------------------------------------------------
create table if not exists public.education (
  id uuid primary key default gen_random_uuid(),
  institution text not null,
  degree text not null,
  field_of_study text default '',
  start_year text not null,
  end_year text not null,
  grade text default '',
  location text default '',
  highlights jsonb not null default '[]'::jsonb,
  sort_order integer not null default 0,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

drop trigger if exists trg_education_updated_at on public.education;
create trigger trg_education_updated_at
  before update on public.education
  for each row execute function public.handle_updated_at();

-- ----------------------------------------------------------------------------
-- 3. TECHNICAL SKILLS
-- ----------------------------------------------------------------------------
create table if not exists public.skills (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text not null default 'Frontend',
  proficiency integer not null default 85 check (proficiency >= 1 and proficiency <= 100),
  years_experience text default '',
  featured boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

drop trigger if exists trg_skills_updated_at on public.skills;
create trigger trg_skills_updated_at
  before update on public.skills
  for each row execute function public.handle_updated_at();

-- ----------------------------------------------------------------------------
-- 4. PROJECTS & CASE STUDIES
-- ----------------------------------------------------------------------------
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  tagline text not null default '',
  category text not null default 'Full-Stack Web',
  attraction_name text default 'Grand Coaster',
  summary text not null default '',
  problem_statement text default '',
  architecture_notes text default '',
  outcome_metrics text default '',
  tech_stack jsonb not null default '[]'::jsonb,
  thumbnail_url text default '',
  gallery_urls jsonb not null default '[]'::jsonb,
  live_url text default '',
  repo_url text default '',
  featured boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

drop trigger if exists trg_projects_updated_at on public.projects;
create trigger trg_projects_updated_at
  before update on public.projects
  for each row execute function public.handle_updated_at();

-- ----------------------------------------------------------------------------
-- 5. INTERNSHIP & EXPERIENCE
-- ----------------------------------------------------------------------------
create table if not exists public.experiences (
  id uuid primary key default gen_random_uuid(),
  role text not null,
  company text not null,
  employment_type text not null default 'Internship',
  location text default 'Remote',
  start_date text not null,
  end_date text not null default 'Present',
  is_current boolean not null default false,
  summary text not null default '',
  achievements jsonb not null default '[]'::jsonb,
  tech_used jsonb not null default '[]'::jsonb,
  sort_order integer not null default 0,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

drop trigger if exists trg_experiences_updated_at on public.experiences;
create trigger trg_experiences_updated_at
  before update on public.experiences
  for each row execute function public.handle_updated_at();

-- ----------------------------------------------------------------------------
-- 6. CREATIVE WORKS (Music, Filmmaking/Video Editing, Graphic Design)
-- ----------------------------------------------------------------------------
create table if not exists public.creative_works (
  id uuid primary key default gen_random_uuid(),
  discipline text not null check (discipline in ('music', 'film', 'design')),
  title text not null,
  subtitle text default '',
  role text default '',
  year text default '',
  duration_or_format text default '',
  description text not null default '',
  media_url text default '',
  thumbnail_url text default '',
  external_url text default '',
  tools_or_tags jsonb not null default '[]'::jsonb,
  featured boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

drop trigger if exists trg_creative_works_updated_at on public.creative_works;
create trigger trg_creative_works_updated_at
  before update on public.creative_works
  for each row execute function public.handle_updated_at();

-- ----------------------------------------------------------------------------
-- 7. CERTIFICATES & ACHIEVEMENTS
-- ----------------------------------------------------------------------------
create table if not exists public.certificates (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  issuer text not null,
  issue_date text not null,
  category text not null default 'Certification',
  credential_id text default '',
  credential_url text default '',
  badge_url text default '',
  description text default '',
  sort_order integer not null default 0,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

drop trigger if exists trg_certificates_updated_at on public.certificates;
create trigger trg_certificates_updated_at
  before update on public.certificates
  for each row execute function public.handle_updated_at();

-- ----------------------------------------------------------------------------
-- 8. MEDIA ASSETS REGISTRY
-- ----------------------------------------------------------------------------
create table if not exists public.media_assets (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  bucket text not null default 'portfolio-media',
  storage_path text not null,
  public_url text not null,
  media_type text not null default 'image',
  folder text not null default 'general',
  size_bytes bigint default 0,
  created_at timestamptz not null default timezone('utc', now())
);

-- ----------------------------------------------------------------------------
-- 9. CONTACT MESSAGES
-- ----------------------------------------------------------------------------
create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  inquiry_type text not null default 'General',
  subject text not null default '',
  message text not null,
  status text not null default 'unread' check (status in ('unread', 'read', 'archived')),
  created_at timestamptz not null default timezone('utc', now())
);

-- ============================================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================================
alter table public.profiles enable row level security;
alter table public.education enable row level security;
alter table public.skills enable row level security;
alter table public.projects enable row level security;
alter table public.experiences enable row level security;
alter table public.creative_works enable row level security;
alter table public.certificates enable row level security;
alter table public.media_assets enable row level security;
alter table public.contact_messages enable row level security;

-- Public Read Policies for Portfolio Content
create policy "Public read profiles" on public.profiles for select using (true);
create policy "Public read education" on public.education for select using (true);
create policy "Public read skills" on public.skills for select using (true);
create policy "Public read projects" on public.projects for select using (true);
create policy "Public read experiences" on public.experiences for select using (true);
create policy "Public read creative_works" on public.creative_works for select using (true);
create policy "Public read certificates" on public.certificates for select using (true);
create policy "Public read media_assets" on public.media_assets for select using (true);

-- Authenticated Admin Full CRUD Policies
create policy "Admin manage profiles" on public.profiles for all to authenticated using (true) with check (true);
create policy "Admin manage education" on public.education for all to authenticated using (true) with check (true);
create policy "Admin manage skills" on public.skills for all to authenticated using (true) with check (true);
create policy "Admin manage projects" on public.projects for all to authenticated using (true) with check (true);
create policy "Admin manage experiences" on public.experiences for all to authenticated using (true) with check (true);
create policy "Admin manage creative_works" on public.creative_works for all to authenticated using (true) with check (true);
create policy "Admin manage certificates" on public.certificates for all to authenticated using (true) with check (true);
create policy "Admin manage media_assets" on public.media_assets for all to authenticated using (true) with check (true);

-- Contact Messages: Public can insert, Authenticated Admin can read/update/delete
create policy "Public insert contact_messages" on public.contact_messages for insert with check (true);
create policy "Admin manage contact_messages" on public.contact_messages for all to authenticated using (true) with check (true);

-- ============================================================================
-- SUPABASE STORAGE BUCKETS & POLICIES
-- ============================================================================
insert into storage.buckets (id, name, public)
values ('portfolio-media', 'portfolio-media', true)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public)
values ('portfolio-resumes', 'portfolio-resumes', true)
on conflict (id) do nothing;

create policy "Public read portfolio-media"
  on storage.objects for select
  using (bucket_id in ('portfolio-media', 'portfolio-resumes'));

create policy "Admin upload portfolio-media"
  on storage.objects for insert to authenticated
  with check (bucket_id in ('portfolio-media', 'portfolio-resumes'));

create policy "Admin update portfolio-media"
  on storage.objects for update to authenticated
  using (bucket_id in ('portfolio-media', 'portfolio-resumes'));

create policy "Admin delete portfolio-media"
  on storage.objects for delete to authenticated
  using (bucket_id in ('portfolio-media', 'portfolio-resumes'));
