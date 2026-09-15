-- Apply tenant RLS to the product schema.
--
-- 0001/0003 only call apply_tenant_rls('organization_members'). That table is
-- part of the separate tenancy drizzle schema and is absent here, so migrate
-- left every product table unprotected (relrowsecurity = false).
--
-- This database stores organization_id as text (UUID strings). Compare as text
-- so the policy type-checks. organizations / users stay unscoped per 0001.

CREATE OR REPLACE FUNCTION apply_tenant_rls(target regclass)
RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  EXECUTE format('ALTER TABLE %s ENABLE ROW LEVEL SECURITY', target);
  EXECUTE format('ALTER TABLE %s FORCE ROW LEVEL SECURITY', target);
  EXECUTE format('DROP POLICY IF EXISTS tenant_isolation ON %s', target);
  -- Product schema uses text organization_id. When app.current_org is unset,
  -- fall back to the app's DEFAULT_ORGANIZATION_ID so single-tenant traffic
  -- still works before withOrgContext lands. Never opens to "all rows".
  EXECUTE format($f$
    CREATE POLICY tenant_isolation ON %s
      USING (
        organization_id = coalesce(
          nullif(current_setting('app.current_org', true), ''),
          '00000000-0000-0000-0000-000000000001'
        )
      )
      WITH CHECK (
        organization_id = coalesce(
          nullif(current_setting('app.current_org', true), ''),
          '00000000-0000-0000-0000-000000000001'
        )
      )
  $f$, target);
  EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON %s TO groedu_app', target);
END
$$;

COMMENT ON FUNCTION apply_tenant_rls(regclass) IS
  'Call once for every tenant-owned table. A table with an organization_id but '
  'no policy is a silent cross-tenant leak; see specs/00-architecture.md.';

-- Enable RLS on every public table that carries organization_id, except the
-- organizations row itself (a tenant key, not tenant-scoped data).
DO $$
DECLARE
  r record;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'groedu_app') THEN
    RAISE EXCEPTION 'groedu_app role missing — apply 0001_tenancy_rls.sql first';
  END IF;

  FOR r IN
    SELECT c.oid::regclass AS target
      FROM pg_class c
      JOIN pg_namespace ns ON ns.oid = c.relnamespace
      JOIN pg_attribute a ON a.attrelid = c.oid AND a.attname = 'organization_id' AND NOT a.attisdropped
     WHERE ns.nspname = 'public'
       AND c.relkind = 'r'
       AND c.relname <> 'organizations'
     ORDER BY c.relname
  LOOP
    PERFORM apply_tenant_rls(r.target);
  END LOOP;
END
$$;

-- Non-tenant tables still need to be reachable when the app SET ROLEs to groedu_app.
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO groedu_app;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO groedu_app;
GRANT USAGE ON SCHEMA public TO groedu_app;

-- Ensure the privileged migrator/connection role can SET ROLE groedu_app (0002).
DO $$
BEGIN
  EXECUTE format('GRANT groedu_app TO %I', current_user);
EXCEPTION
  WHEN duplicate_object THEN NULL;
END
$$;
