INSERT INTO "services" (
  "organization_id",
  "service_id",
  "title",
  "slug",
  "description",
  "display_order",
  "is_active"
)
SELECT
  '00000000-0000-0000-0000-000000000001',
  gen_random_uuid(),
  'Become an instructor',
  'become-teacher',
  'We are looking for teachers who can hold a cohort''s attention for two hours and leave them able to solve the problem themselves.',
  5,
  true
WHERE NOT EXISTS (
  SELECT 1 FROM "services"
  WHERE "organization_id" = '00000000-0000-0000-0000-000000000001'
    AND "slug" = 'become-teacher'
);
