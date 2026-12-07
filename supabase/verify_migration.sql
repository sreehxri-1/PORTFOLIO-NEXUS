-- ============================================================================
-- SREEHARI J P — NEXUS Migration, Idempotency & RLS Verification Suite
--
-- Repeatable Local / Staging Migration Test Procedure:
--   1. Start a fresh local Supabase stack (`supabase start`) or staging branch
--      and apply baseline `supabase/schema.sql` + `supabase/seed.sql`.
--   2. Execute `supabase/migrations/20261207_nexus_security_and_spaceship.sql`
--      (Run 1) and verify zero errors.
--   3. Execute `supabase/migrations/20261207_nexus_security_and_spaceship.sql`
--      a second time (Run 2) to verify full idempotency.
--   4. Execute THIS verification script (`supabase/verify_migration.sql`).
--   5. Separately verify Supabase Storage HTTP API endpoints (signed URL
--      generation/expiry, public vs private bucket 403/400 responses, MIME &
--      size enforcement) using the Supabase JS client or curl, because SQL-only
--      tests on `storage.objects` validate PostgreSQL RLS and do NOT replace
--      real Storage API / gateway checks.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. IDEMPOTENCY, POLICIES & EFFECTIVE PRIVILEGE MATRIX
-- ----------------------------------------------------------------------------
-- 1a. Inspect all policies via pg_policies
select schemaname, tablename, policyname, permissive, cmd, roles, qual, with_check
from pg_catalog.pg_policies
where (schemaname = 'public' and tablename in (
  'admin_allowlist', 'profiles', 'education', 'skills', 'projects',
  'experiences', 'creative_works', 'certificates', 'certificate_documents',
  'media_assets', 'contact_messages', 'private_settings',
  'private_settings_legacy_backup', 'publications', 'conferences',
  'conference_documents'
))
or (schemaname = 'storage' and tablename = 'objects')
order by schemaname, tablename, policyname;

-- 1b. Effective privilege audit across PUBLIC (via pg_class.relacl / aclexplode),
--     anon, and authenticated on ALL sensitive and public portfolio targets
select
  n.nspname || '.' || c.relname as target,
  c.relacl is not null as has_explicit_acl,
  exists (
    select 1 from aclexplode(COALESCE(c.relacl, '{}'::aclitem[])) a where a.grantee = 0
  ) as public_has_any_acl_grant,
  has_table_privilege('anon', n.nspname || '.' || c.relname, 'SELECT') as anon_select,
  has_table_privilege('anon', n.nspname || '.' || c.relname, 'INSERT') as anon_insert,
  has_table_privilege('anon', n.nspname || '.' || c.relname, 'UPDATE') as anon_update,
  has_table_privilege('anon', n.nspname || '.' || c.relname, 'DELETE') as anon_delete,
  has_table_privilege('authenticated', n.nspname || '.' || c.relname, 'SELECT') as auth_select,
  has_table_privilege('authenticated', n.nspname || '.' || c.relname, 'INSERT') as auth_insert,
  has_table_privilege('authenticated', n.nspname || '.' || c.relname, 'UPDATE') as auth_update,
  has_table_privilege('authenticated', n.nspname || '.' || c.relname, 'DELETE') as auth_delete,
  has_table_privilege('authenticated', n.nspname || '.' || c.relname, 'TRUNCATE') as auth_truncate
from pg_catalog.pg_class c
join pg_catalog.pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public'
  and c.relname in (
    'admin_allowlist',
    'profiles',
    'public_profiles',
    'private_settings',
    'private_settings_legacy_backup',
    'certificate_documents',
    'conference_documents',
    'contact_messages',
    'education',
    'skills',
    'projects',
    'experiences',
    'creative_works',
    'certificates',
    'media_assets',
    'publications',
    'conferences'
  )
order by c.relname;

-- 1b-fn. Function ACL & Ownership inspection via pg_proc.proacl + aclexplode
select
  n.nspname || '.' || p.proname as fn_name,
  r.rolname as owner_role,
  p.prosecdef as is_security_definer,
  p.proacl is not null as has_explicit_proacl,
  exists (
    select 1 from aclexplode(COALESCE(p.proacl, '{}'::aclitem[])) a where a.grantee = 0
  ) as public_has_exec_grant,
  has_function_privilege('anon', n.nspname || '.' || p.proname || '()', 'EXECUTE') as anon_can_exec,
  has_function_privilege('authenticated', n.nspname || '.' || p.proname || '()', 'EXECUTE') as auth_can_exec
from pg_catalog.pg_proc p
join pg_catalog.pg_namespace n on n.oid = p.pronamespace
join pg_catalog.pg_roles r on r.oid = p.proowner
where n.nspname = 'public'
  and p.proname in ('is_admin', 'get_public_profiles')
order by p.proname;

-- 1c. Assert zero duplicate triggers, trusted owners, singleton integrity,
--     and strict PUBLIC / anon / authenticated ACL boundaries
do $$
declare
  dup_triggers int;
  allowlist_policies int;
  private_settings_rows int;
  sensitive_tbl text;
  tbl_relacl aclitem[];
  public_acl_cnt int;
  is_admin_proacl aclitem[];
  is_admin_owner name;
  pub_prof_fn_owner name;
  pub_prof_fn_proacl aclitem[];
  pub_prof_vw_owner name;
  public_tbl text;
begin
  select count(*) into dup_triggers
  from (
    select tgrelid, tgname, count(*) c
    from pg_catalog.pg_trigger
    where not tgisinternal
    group by tgrelid, tgname
    having count(*) > 1
  ) d;
  if dup_triggers > 0 then
    raise exception 'IDEMPOTENCY FAILURE: Found % duplicate triggers', dup_triggers;
  end if;

  select count(*) into allowlist_policies
  from pg_catalog.pg_policies
  where schemaname = 'public' and tablename = 'admin_allowlist';
  if allowlist_policies <> 0 then
    raise exception 'SECURITY FAILURE: admin_allowlist must have 0 API policies, found %', allowlist_policies;
  end if;

  -- Verify trusted owners for SECURITY DEFINER functions and public view
  select r.rolname, p.proacl into is_admin_owner, is_admin_proacl
  from pg_catalog.pg_proc p
  join pg_catalog.pg_namespace n on n.oid = p.pronamespace
  join pg_catalog.pg_roles r on r.oid = p.proowner
  where n.nspname = 'public' and p.proname = 'is_admin';

  if is_admin_owner is distinct from 'postgres' then
    raise exception 'OWNERSHIP FAILURE: public.is_admin() owner is "%", expected "postgres"', is_admin_owner;
  end if;

  -- For functions, proacl IS NULL grants EXECUTE to PUBLIC by default!
  if is_admin_proacl is null then
    raise exception 'ACL FAILURE: public.is_admin() has default NULL proacl (PUBLIC can execute)';
  end if;

  select count(*) into public_acl_cnt
  from aclexplode(is_admin_proacl)
  where grantee = 0;
  if public_acl_cnt > 0 then
    raise exception 'ACL FAILURE: PUBLIC (grantee=0) still has grant on public.is_admin()';
  end if;

  if has_function_privilege('anon', 'public.is_admin()', 'EXECUTE') then
    raise exception 'PRIVILEGE FAILURE: anon can execute public.is_admin()';
  end if;

  select r.rolname, p.proacl into pub_prof_fn_owner, pub_prof_fn_proacl
  from pg_catalog.pg_proc p
  join pg_catalog.pg_namespace n on n.oid = p.pronamespace
  join pg_catalog.pg_roles r on r.oid = p.proowner
  where n.nspname = 'public' and p.proname = 'get_public_profiles';
  if pub_prof_fn_owner is distinct from 'postgres' then
    raise exception 'OWNERSHIP FAILURE: public.get_public_profiles() owner is "%", expected "postgres"', pub_prof_fn_owner;
  end if;
  if pub_prof_fn_proacl is null then
    raise exception 'ACL FAILURE: public.get_public_profiles() has default NULL proacl (PUBLIC can execute)';
  end if;
  select count(*) into public_acl_cnt
  from aclexplode(pub_prof_fn_proacl)
  where grantee = 0;
  if public_acl_cnt > 0 then
    raise exception 'ACL FAILURE: PUBLIC (grantee=0) still has EXECUTE grant on public.get_public_profiles()';
  end if;

  select r.rolname into pub_prof_vw_owner
  from pg_catalog.pg_class c
  join pg_catalog.pg_namespace n on n.oid = c.relnamespace
  join pg_catalog.pg_roles r on r.oid = c.relowner
  where n.nspname = 'public' and c.relname = 'public_profiles';
  if pub_prof_vw_owner is distinct from 'postgres' then
    raise exception 'OWNERSHIP FAILURE: public.public_profiles owner is "%", expected "postgres"', pub_prof_vw_owner;
  end if;

  -- Verify PUBLIC (grantee = 0 in pg_class.relacl) and anon have NO unexpected grants on sensitive tables
  foreach sensitive_tbl in array array[
    'admin_allowlist',
    'profiles',
    'private_settings',
    'private_settings_legacy_backup',
    'certificate_documents',
    'conference_documents',
    'contact_messages'
  ]
  loop
    select c.relacl into tbl_relacl
    from pg_catalog.pg_class c
    join pg_catalog.pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relname = sensitive_tbl;

    if tbl_relacl is not null then
      select count(*) into public_acl_cnt
      from aclexplode(tbl_relacl)
      where grantee = 0;
      if public_acl_cnt > 0 then
        raise exception 'ACL FAILURE: PUBLIC (grantee=0) retains ACL entry on public.%', sensitive_tbl;
      end if;
    end if;

    if has_table_privilege('anon', 'public.' || sensitive_tbl, 'SELECT')
       or has_table_privilege('anon', 'public.' || sensitive_tbl, 'UPDATE')
       or has_table_privilege('anon', 'public.' || sensitive_tbl, 'DELETE')
    then
      raise exception 'PRIVILEGE FAILURE: anon retains unexpected privilege on public.%', sensitive_tbl;
    end if;
  end loop;

  -- Explicitly assert authenticated cannot directly access admin_allowlist
  if has_table_privilege('authenticated', 'public.admin_allowlist', 'SELECT')
     or has_table_privilege('authenticated', 'public.admin_allowlist', 'INSERT')
     or has_table_privilege('authenticated', 'public.admin_allowlist', 'UPDATE')
     or has_table_privilege('authenticated', 'public.admin_allowlist', 'DELETE')
  then
    raise exception 'PRIVILEGE FAILURE: authenticated must NOT have direct privileges on public.admin_allowlist';
  end if;

  if not has_table_privilege('anon', 'public.public_profiles', 'SELECT')
     or not has_table_privilege('authenticated', 'public.public_profiles', 'SELECT')
  then
    raise exception 'VIEW GRANT FAILURE: anon and authenticated must have SELECT on public.public_profiles';
  end if;

  -- Verify explicit privilege matrix on the 9 public portfolio tables:
  -- PUBLIC has 0 ACL grants, anon has SELECT-only, authenticated has SELECT/INSERT/UPDATE/DELETE and NO TRUNCATE
  foreach public_tbl in array array[
    'education',
    'skills',
    'projects',
    'experiences',
    'creative_works',
    'certificates',
    'media_assets',
    'publications',
    'conferences'
  ]
  loop
    select c.relacl into tbl_relacl
    from pg_catalog.pg_class c
    join pg_catalog.pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relname = public_tbl;

    if tbl_relacl is null then
      raise exception 'ACL FAILURE: public.% has NULL relacl', public_tbl;
    end if;

    select count(*) into public_acl_cnt from aclexplode(tbl_relacl) where grantee = 0;
    if public_acl_cnt > 0 then
      raise exception 'ACL FAILURE: PUBLIC (grantee=0) retains ACL entry on public.%', public_tbl;
    end if;

    if not has_table_privilege('anon', 'public.' || public_tbl, 'SELECT')
       or has_table_privilege('anon', 'public.' || public_tbl, 'INSERT')
       or has_table_privilege('anon', 'public.' || public_tbl, 'UPDATE')
       or has_table_privilege('anon', 'public.' || public_tbl, 'DELETE')
       or has_table_privilege('anon', 'public.' || public_tbl, 'TRUNCATE')
    then
      raise exception 'PRIVILEGE FAILURE: anon privilege mismatch on public.%', public_tbl;
    end if;

    if not has_table_privilege('authenticated', 'public.' || public_tbl, 'SELECT')
       or not has_table_privilege('authenticated', 'public.' || public_tbl, 'INSERT')
       or not has_table_privilege('authenticated', 'public.' || public_tbl, 'UPDATE')
       or not has_table_privilege('authenticated', 'public.' || public_tbl, 'DELETE')
       or has_table_privilege('authenticated', 'public.' || public_tbl, 'TRUNCATE')
    then
      raise exception 'PRIVILEGE FAILURE: authenticated privilege mismatch on public.% (must have CRUD, no TRUNCATE)', public_tbl;
    end if;
  end loop;

  select count(*) into private_settings_rows from public.private_settings;
  if private_settings_rows <> 1 then
    raise exception 'INTEGRITY FAILURE: private_settings must contain exactly 1 singleton row, found %', private_settings_rows;
  end if;
end
$$;

-- ----------------------------------------------------------------------------
-- 2. TRANSACTIONAL RLS, VIEW SANITIZATION, PHONE PRIVACY & STORAGE TESTS
--    (Executed inside BEGIN ... ROLLBACK so zero test data persists)
-- ----------------------------------------------------------------------------
begin;
  -- Seed non-empty sentinel test rows with explicit IDs so existing rows never mask failures
  insert into public.profiles (
    id, full_name, park_title, email, show_phone,
    social_links, website_settings
  )
  values (
    'dddddddd-dddd-dddd-dddd-ddddddddddd1',
    '__test_profile_sentinel__',
    'SREEHARI J P // NEXUS',
    'sreeharijp7@gmail.com',
    false,
    '{"github":"https://github.com/test","secret_api_token":"__LEAK_TOKEN__"}'::jsonb,
    '{"show_3d_experience":true,"internal_secret_note":"__LEAK_SECRET__"}'::jsonb
  );

  insert into public.education (id, institution, degree, start_year, end_year)
  values ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeee1', '__test_edu__', '__test_degree__', '2024', '2026');

  insert into public.skills (id, name, category, proficiency)
  values ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeee2', '__test_skill__', 'Frontend', 85);

  insert into public.projects (id, title, slug, summary)
  values ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeee3', '__test_project__', '__test-project-sentinel__', 'Sentinel project');

  insert into public.experiences (id, role, company, start_date)
  values ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeee4', '__test_role__', '__test_company__', '2026');

  insert into public.creative_works (id, discipline, title, description)
  values ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeee5', 'music', '__test_work__', 'Sentinel creative work');

  insert into public.publications (id, title)
  values ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeee6', '__test_publication__');

  insert into public.certificates (id, title, issuer, issue_date, verification_status)
  values
    ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1', '__test_verified_cert__', 'Test Issuer', '2026', 'Verified'),
    ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa2', '__test_pending_cert__', 'Test Issuer', '2026', 'Pending'),
    ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa3', '__test_rejected_cert__', 'Test Issuer', '2026', 'Rejected');

  insert into public.certificate_documents (certificate_id, storage_bucket, storage_path, mime_type, review_notes)
  values
    ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa2', 'portfolio-private-docs', 'certificates/__test_pending.pdf', 'application/pdf', '__PRIVATE_REVIEW_NOTE__');

  insert into public.conferences (id, title, category, year, description)
  values ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb1', '__test_cocoon_2026__', 'Conference Participation', '2026', 'Test entry');

  insert into public.conference_documents (conference_id, title, storage_bucket, storage_path, mime_type)
  values ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb1', 'Participation Proof', 'portfolio-private-docs', 'conferences/__test_cocoon.pdf', 'application/pdf');

  insert into public.media_assets (id, title, bucket, storage_path, public_url, media_type, folder, is_public)
  values
    ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeee7', '__test_public_media__', 'portfolio-media', 'projects/__test_pub.png', 'https://example.invalid/pub.png', 'image', 'projects', true),
    ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeee8', '__test_private_media__', 'portfolio-media', 'certificates/__test_priv.png', 'https://example.invalid/priv.png', 'image', 'certificates', false);

  insert into public.contact_messages (name, email, inquiry_type, subject, message, status)
  values ('__test_sender__', 'sender@example.com', 'General', 'Sentinel', 'Seeded message for RLS verification.', 'unread');

  insert into storage.objects (id, bucket_id, name)
  values
    ('cccccccc-cccc-cccc-cccc-ccccccccccc1', 'portfolio-media', 'projects/__test_storage_public.png'),
    ('cccccccc-cccc-cccc-cccc-ccccccccccc2', 'portfolio-private-docs', 'certificates/__test_storage_private.pdf');

  -- 2a. Test Phone Privacy Trigger on the specific sentinel profile
  update public.private_settings set phone = '+91-9000000000' where singleton_lock = true;

  update public.profiles set show_phone = false where id = 'dddddddd-dddd-dddd-dddd-ddddddddddd1';
  do $$
  declare p text;
  begin
    select public_phone into p from public.public_profiles where id = 'dddddddd-dddd-dddd-dddd-ddddddddddd1';
    if COALESCE(p, '') <> '' then
      raise exception 'PHONE PRIVACY FAILURE: public_phone non-empty when show_phone=false: %', p;
    end if;
  end $$;

  update public.profiles set show_phone = true where id = 'dddddddd-dddd-dddd-dddd-ddddddddddd1';
  do $$
  declare p text;
  begin
    select public_phone into p from public.public_profiles where id = 'dddddddd-dddd-dddd-dddd-ddddddddddd1';
    if p <> '+91-9000000000' then
      raise exception 'PHONE SYNC FAILURE: expected +91-9000000000 when show_phone=true, got "%"', p;
    end if;
  end $$;

  update public.profiles set show_phone = false where id = 'dddddddd-dddd-dddd-dddd-ddddddddddd1';
  do $$
  declare p text;
  begin
    select public_phone into p from public.public_profiles where id = 'dddddddd-dddd-dddd-dddd-ddddddddddd1';
    if COALESCE(p, '') <> '' then
      raise exception 'PHONE PRIVACY FAILURE: public_phone did not clear when show_phone returned to false';
    end if;
  end $$;

  -- 2b. Test Unauthorized Authenticated User (attacker@example.com)
  --     Distinguishes Privilege Denial vs RLS Filtering vs Authorized Access
  set local role authenticated;
  set local request.jwt.claims = '{"role":"authenticated","sub":"11111111-1111-1111-1111-111111111111","email":"attacker@example.com"}';

  do $$
  declare
    cnt int;
    view_row public.public_profiles%rowtype;
  begin
    -- [RLS FILTERING] Unauthorized authenticated user sees 0 rows in admin-only tables
    select count(*) into cnt from public.profiles where id = 'dddddddd-dddd-dddd-dddd-ddddddddddd1';
    if cnt > 0 then raise exception 'RLS FAILURE: unauthorized user read public.profiles'; end if;

    select count(*) into cnt from public.private_settings;
    if cnt > 0 then raise exception 'RLS FAILURE: unauthorized user read private_settings'; end if;

    select count(*) into cnt from public.private_settings_legacy_backup;
    if cnt > 0 then raise exception 'RLS FAILURE: unauthorized user read private_settings_legacy_backup'; end if;

    select count(*) into cnt from public.certificate_documents;
    if cnt > 0 then raise exception 'RLS FAILURE: unauthorized user read certificate_documents'; end if;

    select count(*) into cnt from public.conference_documents;
    if cnt > 0 then raise exception 'RLS FAILURE: unauthorized user read conference_documents'; end if;

    select count(*) into cnt from public.contact_messages;
    if cnt > 0 then raise exception 'RLS FAILURE: unauthorized user read contact_messages'; end if;

    select count(*) into cnt from public.certificates where id in ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa2', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa3');
    if cnt > 0 then raise exception 'RLS FAILURE: unauthorized user read Pending/Rejected certificates'; end if;

    select count(*) into cnt from public.media_assets where title = '__test_private_media__';
    if cnt > 0 then raise exception 'RLS FAILURE: unauthorized user read private media_assets'; end if;

    -- [VIEW SANITIZATION] public_profiles exposes sentinel row WITHOUT leaking secret JSON keys
    select * into view_row from public.public_profiles where id = 'dddddddd-dddd-dddd-dddd-ddddddddddd1';
    if view_row.id is null then
      raise exception 'PUBLIC VIEW FAILURE: sentinel row not found in public_profiles';
    end if;
    if view_row.website_settings ? 'internal_secret_note' or view_row.social_links ? 'secret_api_token' then
      raise exception 'SANITIZATION FAILURE: sensitive JSON keys leaked through public_profiles!';
    end if;

    -- [PRIVILEGE DENIAL] admin_allowlist must raise 42501 insufficient_privilege
    begin
      select count(*) into cnt from public.admin_allowlist;
      raise exception 'PRIVILEGE FAILURE: unauthorized user accessed admin_allowlist';
    exception when insufficient_privilege then null;
    end;

    -- [RLS WRITE DENIAL] Unauthorized authenticated user HAS SQL INSERT/UPDATE/DELETE
    -- privileges on all 9 public portfolio tables (verified in Section 1c), so every
    -- rejection below proves RLS enforcement rather than missing SQL grants.

    -- 1. education
    begin
      insert into public.education (institution, degree, start_year, end_year) values ('__hack__', '__hack__', '2025', '2026');
      raise exception 'RLS FAILURE: unauthorized user inserted into education';
    exception when insufficient_privilege then null;
    end;
    begin
      update public.education set degree = '__hacked__' where id = 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeee1';
      if found then raise exception 'RLS FAILURE: unauthorized user updated education'; end if;
    exception when insufficient_privilege then null;
    end;
    begin
      delete from public.education where id = 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeee1';
      if found then raise exception 'RLS FAILURE: unauthorized user deleted education'; end if;
    exception when insufficient_privilege then null;
    end;

    -- 2. skills
    begin
      insert into public.skills (name, category, proficiency) values ('__hack__', 'Frontend', 50);
      raise exception 'RLS FAILURE: unauthorized user inserted into skills';
    exception when insufficient_privilege then null;
    end;
    begin
      update public.skills set proficiency = 1 where id = 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeee2';
      if found then raise exception 'RLS FAILURE: unauthorized user updated skills'; end if;
    exception when insufficient_privilege then null;
    end;
    begin
      delete from public.skills where id = 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeee2';
      if found then raise exception 'RLS FAILURE: unauthorized user deleted skills'; end if;
    exception when insufficient_privilege then null;
    end;

    -- 3. projects
    begin
      insert into public.projects (title, slug, summary) values ('__hack__', '__hack__', 'hack');
      raise exception 'RLS FAILURE: unauthorized user inserted into projects';
    exception when insufficient_privilege then null;
    end;
    begin
      update public.projects set title = '__hacked__' where id = 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeee3';
      if found then raise exception 'RLS FAILURE: unauthorized user updated projects'; end if;
    exception when insufficient_privilege then null;
    end;
    begin
      delete from public.projects where id = 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeee3';
      if found then raise exception 'RLS FAILURE: unauthorized user deleted projects'; end if;
    exception when insufficient_privilege then null;
    end;

    -- 4. experiences
    begin
      insert into public.experiences (role, company, start_date) values ('__hack__', '__hack__', '2026');
      raise exception 'RLS FAILURE: unauthorized user inserted into experiences';
    exception when insufficient_privilege then null;
    end;
    begin
      update public.experiences set role = '__hacked__' where id = 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeee4';
      if found then raise exception 'RLS FAILURE: unauthorized user updated experiences'; end if;
    exception when insufficient_privilege then null;
    end;
    begin
      delete from public.experiences where id = 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeee4';
      if found then raise exception 'RLS FAILURE: unauthorized user deleted experiences'; end if;
    exception when insufficient_privilege then null;
    end;

    -- 5. creative_works
    begin
      insert into public.creative_works (discipline, title, description) values ('music', '__hack__', 'hack');
      raise exception 'RLS FAILURE: unauthorized user inserted into creative_works';
    exception when insufficient_privilege then null;
    end;
    begin
      update public.creative_works set title = '__hacked__' where id = 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeee5';
      if found then raise exception 'RLS FAILURE: unauthorized user updated creative_works'; end if;
    exception when insufficient_privilege then null;
    end;
    begin
      delete from public.creative_works where id = 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeee5';
      if found then raise exception 'RLS FAILURE: unauthorized user deleted creative_works'; end if;
    exception when insufficient_privilege then null;
    end;

    -- 6. certificates
    begin
      insert into public.certificates (title, issuer, issue_date, verification_status) values ('__hack__', '__hack__', '2026', 'Verified');
      raise exception 'RLS FAILURE: unauthorized user inserted into certificates';
    exception when insufficient_privilege then null;
    end;
    begin
      update public.certificates set title = '__hacked__' where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1';
      if found then raise exception 'RLS FAILURE: unauthorized user updated certificates'; end if;
    exception when insufficient_privilege then null;
    end;
    begin
      delete from public.certificates where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1';
      if found then raise exception 'RLS FAILURE: unauthorized user deleted certificates'; end if;
    exception when insufficient_privilege then null;
    end;

    -- 7. media_assets
    begin
      insert into public.media_assets (title, bucket, storage_path, public_url) values ('__hack__', 'portfolio-media', '__hack__', 'https://example.invalid/hack.png');
      raise exception 'RLS FAILURE: unauthorized user inserted into media_assets';
    exception when insufficient_privilege then null;
    end;
    begin
      update public.media_assets set title = '__hacked__' where id = 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeee7';
      if found then raise exception 'RLS FAILURE: unauthorized user updated media_assets'; end if;
    exception when insufficient_privilege then null;
    end;
    begin
      delete from public.media_assets where id = 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeee7';
      if found then raise exception 'RLS FAILURE: unauthorized user deleted media_assets'; end if;
    exception when insufficient_privilege then null;
    end;

    -- 8. publications
    begin
      insert into public.publications (title) values ('__hack__');
      raise exception 'RLS FAILURE: unauthorized user inserted into publications';
    exception when insufficient_privilege then null;
    end;
    begin
      update public.publications set title = '__hacked__' where id = 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeee6';
      if found then raise exception 'RLS FAILURE: unauthorized user updated publications'; end if;
    exception when insufficient_privilege then null;
    end;
    begin
      delete from public.publications where id = 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeee6';
      if found then raise exception 'RLS FAILURE: unauthorized user deleted publications'; end if;
    exception when insufficient_privilege then null;
    end;

    -- 9. conferences
    begin
      insert into public.conferences (title) values ('__hack__');
      raise exception 'RLS FAILURE: unauthorized user inserted into conferences';
    exception when insufficient_privilege then null;
    end;
    begin
      update public.conferences set title = '__hacked__' where id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb1';
      if found then raise exception 'RLS FAILURE: unauthorized user updated conferences'; end if;
    exception when insufficient_privilege then null;
    end;
    begin
      delete from public.conferences where id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb1';
      if found then raise exception 'RLS FAILURE: unauthorized user deleted conferences'; end if;
    exception when insufficient_privilege then null;
    end;

    select count(*) into cnt from storage.objects where id = 'cccccccc-cccc-cccc-cccc-ccccccccccc2';
    if cnt > 0 then raise exception 'STORAGE RLS FAILURE: unauthorized user read portfolio-private-docs object'; end if;

    begin
      insert into storage.objects (id, bucket_id, name) values (gen_random_uuid(), 'portfolio-media', '__hack__.png');
      raise exception 'STORAGE RLS FAILURE: unauthorized user uploaded to storage.objects';
    exception when insufficient_privilege then null;
    end;

    begin
      update storage.objects set name = '__hack_rename__' where id = 'cccccccc-cccc-cccc-cccc-ccccccccccc1';
      if found then raise exception 'STORAGE RLS FAILURE: unauthorized user updated storage.objects'; end if;
    exception when insufficient_privilege then null;
    end;

    begin
      delete from storage.objects where id = 'cccccccc-cccc-cccc-cccc-ccccccccccc1';
      if found then raise exception 'STORAGE RLS FAILURE: unauthorized user deleted storage.objects'; end if;
    exception when insufficient_privilege then null;
    end;
  end $$;

  reset role;

  -- 2c. Test Anonymous Visitor (anon) — Privilege Denial vs Public Access
  set local role anon;
  do $$
  declare
    cnt int;
    view_row public.public_profiles%rowtype;
  begin
    -- [SUCCESSFUL ACCESS] Reads sanitized public_profiles, Verified cert, public media, public conference
    select * into view_row from public.public_profiles where id = 'dddddddd-dddd-dddd-dddd-ddddddddddd1';
    if view_row.id is null then raise exception 'PUBLIC VIEW FAILURE: anon could not read sentinel public_profiles'; end if;
    if view_row.website_settings ? 'internal_secret_note' or view_row.social_links ? 'secret_api_token' then
      raise exception 'SANITIZATION FAILURE: sensitive JSON keys leaked to anon in public_profiles';
    end if;

    select count(*) into cnt from public.certificates where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1';
    if cnt <> 1 then raise exception 'PUBLIC RLS FAILURE: anon expected 1 verified cert, got %', cnt; end if;

    select count(*) into cnt from public.conferences where id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb1';
    if cnt <> 1 then raise exception 'PUBLIC RLS FAILURE: anon expected 1 conference, got %', cnt; end if;

    -- [PRIVILEGE DENIAL] anon must get 42501 on direct profiles & private tables
    begin
      select count(*) into cnt from public.profiles;
      raise exception 'PRIVILEGE FAILURE: anon read direct public.profiles';
    exception when insufficient_privilege then null;
    end;

    begin
      select count(*) into cnt from public.private_settings;
      raise exception 'PRIVILEGE FAILURE: anon read private_settings';
    exception when insufficient_privilege then null;
    end;

    begin
      select count(*) into cnt from public.certificate_documents;
      raise exception 'PRIVILEGE FAILURE: anon read certificate_documents';
    exception when insufficient_privilege then null;
    end;

    begin
      select count(*) into cnt from public.conference_documents;
      raise exception 'PRIVILEGE FAILURE: anon read conference_documents';
    exception when insufficient_privilege then null;
    end;

    -- [STORAGE RLS] anon cannot read private storage objects or upload/delete
    select count(*) into cnt from storage.objects where id = 'cccccccc-cccc-cccc-cccc-ccccccccccc2';
    if cnt > 0 then raise exception 'STORAGE RLS FAILURE: anon read portfolio-private-docs object'; end if;

    -- [CONTACT RLS] status spoofing fails; valid unread insert succeeds
    begin
      insert into public.contact_messages (name, email, subject, message, status)
      values ('Spammer', 'spam@example.com', 'Test', 'Valid length message', 'read');
      raise exception 'RLS FAILURE: anon inserted contact_messages with spoofed status';
    exception when insufficient_privilege then null;
    end;

    insert into public.contact_messages (name, email, subject, message)
    values ('Valid Visitor', 'visitor@example.com', 'Hello', 'Legitimate portfolio inquiry.');
  end $$;
  reset role;

  -- 2d. Test Authorized Administrator (sreeharijp7@gmail.com)
  set local role authenticated;
  set local request.jwt.claims = '{"role":"authenticated","sub":"22222222-2222-2222-2222-222222222222","email":"sreeharijp7@gmail.com"}';

  do $$
  declare
    cnt int;
    new_obj_id uuid := gen_random_uuid();
    t_edu uuid := gen_random_uuid();
    t_sk uuid := gen_random_uuid();
    t_proj uuid := gen_random_uuid();
    t_exp uuid := gen_random_uuid();
    t_cw uuid := gen_random_uuid();
    t_cert uuid := gen_random_uuid();
    t_med uuid := gen_random_uuid();
    t_pub uuid := gen_random_uuid();
    t_conf uuid := gen_random_uuid();
  begin
    select count(*) into cnt from public.profiles where id = 'dddddddd-dddd-dddd-dddd-ddddddddddd1';
    if cnt <> 1 then raise exception 'ADMIN FAILURE: admin could not read public.profiles'; end if;

    select count(*) into cnt from public.certificates where id in ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa2', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa3');
    if cnt <> 2 then raise exception 'ADMIN FAILURE: expected 2 non-verified certs, got %', cnt; end if;

    select count(*) into cnt from public.certificate_documents where certificate_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa2';
    if cnt <> 1 then raise exception 'ADMIN FAILURE: admin could not read certificate_documents'; end if;

    select count(*) into cnt from public.conference_documents where conference_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb1';
    if cnt <> 1 then raise exception 'ADMIN FAILURE: admin could not read conference_documents'; end if;

    select count(*) into cnt from public.private_settings where singleton_lock = true;
    if cnt <> 1 then raise exception 'ADMIN FAILURE: admin could not read private_settings'; end if;

    select count(*) into cnt from public.contact_messages where name = '__test_sender__';
    if cnt <> 1 then raise exception 'ADMIN FAILURE: admin could not read contact_messages'; end if;

    -- Admin storage read, insert, update, delete on private docs bucket
    select count(*) into cnt from storage.objects where id = 'cccccccc-cccc-cccc-cccc-ccccccccccc2';
    if cnt <> 1 then raise exception 'ADMIN STORAGE FAILURE: admin could not read private doc object'; end if;

    insert into storage.objects (id, bucket_id, name)
    values (new_obj_id, 'portfolio-private-docs', 'certificates/__admin_upload_test.pdf');

    update storage.objects set name = 'certificates/__admin_renamed_test.pdf' where id = new_obj_id;
    delete from storage.objects where id = new_obj_id;

    -- Authorized Admin CRUD across all 9 public portfolio tables
    insert into public.education (id, institution, degree, start_year, end_year) values (t_edu, '__adm__', '__adm__', '2024', '2026');
    update public.education set degree = '__adm2__' where id = t_edu;
    delete from public.education where id = t_edu;

    insert into public.skills (id, name, category, proficiency) values (t_sk, '__adm__', 'Frontend', 80);
    update public.skills set proficiency = 90 where id = t_sk;
    delete from public.skills where id = t_sk;

    insert into public.projects (id, title, slug, summary) values (t_proj, '__adm__', '__adm-slug__', '__adm__');
    update public.projects set title = '__adm2__' where id = t_proj;
    delete from public.projects where id = t_proj;

    insert into public.experiences (id, role, company, start_date) values (t_exp, '__adm__', '__adm__', '2026');
    update public.experiences set role = '__adm2__' where id = t_exp;
    delete from public.experiences where id = t_exp;

    insert into public.creative_works (id, discipline, title, description) values (t_cw, 'music', '__adm__', '__adm__');
    update public.creative_works set title = '__adm2__' where id = t_cw;
    delete from public.creative_works where id = t_cw;

    insert into public.certificates (id, title, issuer, issue_date, verification_status) values (t_cert, '__adm__', '__adm__', '2026', 'Pending');
    update public.certificates set verification_status = 'Verified' where id = t_cert;
    delete from public.certificates where id = t_cert;

    insert into public.media_assets (id, title, bucket, storage_path, public_url) values (t_med, '__adm__', 'portfolio-media', '__adm__', 'https://example.invalid/adm.png');
    update public.media_assets set title = '__adm2__' where id = t_med;
    delete from public.media_assets where id = t_med;

    insert into public.publications (id, title) values (t_pub, '__adm__');
    update public.publications set title = '__adm2__' where id = t_pub;
    delete from public.publications where id = t_pub;

    insert into public.conferences (id, title) values (t_conf, '__adm__');
    update public.conferences set title = '__adm2__' where id = t_conf;
    delete from public.conferences where id = t_conf;

    -- Even authorized admin must NOT directly read admin_allowlist via SQL/PostgREST
    begin
      select count(*) into cnt from public.admin_allowlist;
      raise exception 'PRIVILEGE FAILURE: authenticated admin directly read public.admin_allowlist';
    exception when insufficient_privilege then null;
    end;
  end $$;

rollback;
