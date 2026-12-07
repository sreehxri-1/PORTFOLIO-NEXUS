-- ============================================================================
-- SREEHARI J P — NEXUS Migration & RLS Verification Script
-- Run inside a rolled-back transaction in Supabase SQL Editor after executing
-- 20261207_nexus_security_and_spaceship.sql TWICE to verify idempotency & RLS.
-- ============================================================================

-- 1. Verify all policies via pg_policies
select schemaname, tablename, policyname, cmd, roles, qual, with_check
from pg_catalog.pg_policies
where (schemaname = 'public' and tablename in (
  'admin_allowlist', 'profiles', 'education', 'skills', 'projects',
  'experiences', 'creative_works', 'certificates', 'certificate_documents',
  'media_assets', 'contact_messages', 'private_settings', 'publications',
  'conferences', 'conference_documents'
))
or (schemaname = 'storage' and tablename = 'objects')
order by schemaname, tablename, policyname;

-- 2. Verify function privileges for public.is_admin()
select
  has_function_privilege('anon', 'public.is_admin()', 'execute') as anon_can_exec_is_admin,
  has_function_privilege('authenticated', 'public.is_admin()', 'execute') as auth_can_exec_is_admin;

-- 3. Transactional RLS & Phone Privacy Behavioral Tests (auto-rolled back)
begin;
  -- Seed test rows as privileged owner
  insert into public.certificates (title, issuer, issue_date, verification_status)
  values
    ('__test_verified_cert__', 'Test Issuer', '2026', 'Verified'),
    ('__test_pending_cert__', 'Test Issuer', '2026', 'Pending'),
    ('__test_rejected_cert__', 'Test Issuer', '2026', 'Rejected');

  -- Test Phone Privacy Trigger
  update public.private_settings set phone = '+91-9000000000';
  update public.profiles set show_phone = false;
  -- Assert public_phone is empty when show_phone = false
  do $$
  declare p text;
  begin
    select coalesce(max(public_phone), '') into p from public.profiles where show_phone = false;
    if p <> '' then
      raise exception 'Phone leak detected when show_phone=false: %', p;
    end if;
  end $$;

  -- Simulate unauthorized authenticated user (not sreeharijp7@gmail.com)
  set local role authenticated;
  set local request.jwt.claims = '{"role":"authenticated","sub":"11111111-1111-1111-1111-111111111111","email":"attacker@example.com"}';

  do $$
  declare
    cnt int;
  begin
    -- Must NOT see Pending/Rejected certificates
    select count(*) into cnt from public.certificates where verification_status in ('Pending', 'Rejected');
    if cnt > 0 then
      raise exception 'SECURITY FAILURE: unauthorized user read % non-verified certificates', cnt;
    end if;

    -- Must NOT read private_settings
    select count(*) into cnt from public.private_settings;
    if cnt > 0 then
      raise exception 'SECURITY FAILURE: unauthorized user read private_settings';
    end if;

    -- Must NOT read certificate_documents
    select count(*) into cnt from public.certificate_documents;
    if cnt > 0 then
      raise exception 'SECURITY FAILURE: unauthorized user read certificate_documents';
    end if;

    -- Must NOT read conference_documents
    select count(*) into cnt from public.conference_documents;
    if cnt > 0 then
      raise exception 'SECURITY FAILURE: unauthorized user read conference_documents';
    end if;

    -- Must NOT read contact_messages
    select count(*) into cnt from public.contact_messages;
    if cnt > 0 then
      raise exception 'SECURITY FAILURE: unauthorized user read contact_messages';
    end if;

    -- Must NOT mutate profiles
    begin
      update public.profiles set full_name = 'HACKED';
      if found then
        raise exception 'SECURITY FAILURE: unauthorized user updated profiles';
      end if;
    exception when insufficient_privilege then null;
    end;
  end $$;

  reset role;

  -- Simulate anonymous visitor contact spam / status spoofing rejection
  set local role anon;
  do $$
  begin
    begin
      insert into public.contact_messages (name, email, subject, message, status)
      values ('Spammer', 'spam@example.com', 'Test', 'Valid length message', 'read');
      raise exception 'SECURITY FAILURE: anon inserted contact_messages with spoofed status';
    exception when insufficient_privilege then null;
    end;

    insert into public.contact_messages (name, email, subject, message)
    values ('Valid Visitor', 'visitor@example.com', 'Hello', 'Legitimate portfolio inquiry.');
  end $$;
  reset role;

  -- Simulate authorized admin (sreeharijp7@gmail.com)
  set local role authenticated;
  set local request.jwt.claims = '{"role":"authenticated","sub":"22222222-2222-2222-2222-222222222222","email":"sreeharijp7@gmail.com"}';

  do $$
  declare
    cnt int;
  begin
    select count(*) into cnt from public.certificates where title in ('__test_pending_cert__', '__test_rejected_cert__');
    if cnt <> 2 then
      raise exception 'ADMIN FAILURE: authorized admin expected 2 non-verified test certs, got %', cnt;
    end if;
  end $$;

rollback;
