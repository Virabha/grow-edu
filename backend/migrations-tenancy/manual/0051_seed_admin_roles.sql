INSERT INTO "admin_roles" (
  "organization_id",
  "role_id",
  "name",
  "description",
  "permissions",
  "is_system",
  "is_deleted"
)
VALUES (
  '00000000-0000-0000-0000-000000000001',
  '10000000-0000-4000-8000-000000000001',
  'Super admin',
  'Unrestricted access to every part of the dashboard, including roles and admin accounts.',
  '["*"]'::jsonb,
  true,
  false
)
ON CONFLICT ON CONSTRAINT "admin_roles_organization_name_unique" DO NOTHING;
--> statement-breakpoint
INSERT INTO "admin_roles" (
  "organization_id",
  "role_id",
  "name",
  "description",
  "permissions",
  "is_system",
  "is_deleted"
)
VALUES (
  '00000000-0000-0000-0000-000000000001',
  '10000000-0000-4000-8000-000000000002',
  'Admin',
  'Day-to-day operations: users, courses, batches, orders, content and notifications. Cannot change roles or add admins.',
  '[
    "users:read",
    "users:write",
    "users:suspend",
    "courses:read",
    "courses:write",
    "courses:publish",
    "batches:read",
    "batches:write",
    "orders:read",
    "orders:write",
    "invoices:read",
    "settings:read",
    "reporting:read",
    "community:read",
    "community:write",
    "community:delete",
    "media:read",
    "media:write",
    "notifications:read",
    "notifications:write",
    "roles:read",
    "admins:read"
  ]'::jsonb,
  false,
  false
)
ON CONFLICT ON CONSTRAINT "admin_roles_organization_name_unique" DO NOTHING;
--> statement-breakpoint
UPDATE "users"
SET "admin_role_id" = (
  SELECT "role_id" FROM "admin_roles"
  WHERE "organization_id" = '00000000-0000-0000-0000-000000000001'
    AND "name" = 'Super admin'
    AND "is_deleted" = false
  LIMIT 1
)
WHERE "role" = 'PLATFORM_ADMIN'
  AND "admin_role_id" IS NULL;
