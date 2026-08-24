import 'dotenv/config';
import postgres from 'postgres';

const STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS "jibri_workers" (
    "organization_id" text DEFAULT '00000000-0000-0000-0000-000000000001' NOT NULL,
    "worker_id" text PRIMARY KEY NOT NULL,
    "batch_session_id" text NOT NULL,
    "batch_id" text NOT NULL,
    "room_name" text NOT NULL,
    "status" text DEFAULT 'PENDING' NOT NULL,
    "provider_server_id" text,
    "ip_address" text,
    "bootstrap_token_hash" text NOT NULL,
    "bootstrap_used_at" timestamp,
    "bunny_video_id" text,
    "first_participant_at" timestamp,
    "recording_started_at" timestamp,
    "uploaded_at" timestamp,
    "destroyed_at" timestamp,
    "idle_deadline_at" timestamp NOT NULL,
    "reap_at" timestamp NOT NULL,
    "attempts" integer DEFAULT 0 NOT NULL,
    "last_error" text,
    "created_at" timestamp DEFAULT now() NOT NULL,
    "updated_at" timestamp DEFAULT now() NOT NULL,
    CONSTRAINT "jibri_workers_session_unique" UNIQUE("batch_session_id")
  )`,
  `CREATE TABLE IF NOT EXISTS "batch_recording_consents" (
    "organization_id" text DEFAULT '00000000-0000-0000-0000-000000000001' NOT NULL,
    "consent_id" text PRIMARY KEY NOT NULL,
    "batch_id" text NOT NULL,
    "user_id" text NOT NULL,
    "acknowledged_at" timestamp DEFAULT now() NOT NULL,
    "created_at" timestamp DEFAULT now() NOT NULL,
    CONSTRAINT "batch_recording_consents_batch_user_unique" UNIQUE("batch_id","user_id")
  )`,
  `ALTER TABLE "batches" ADD COLUMN IF NOT EXISTS "self_hosted_meetings" boolean DEFAULT false NOT NULL`,
  `ALTER TABLE "batches" ADD COLUMN IF NOT EXISTS "course_family_id" text`,
  `ALTER TABLE "batch_sessions" ADD COLUMN IF NOT EXISTS "recording_skipped_reason" text`,
  `CREATE INDEX IF NOT EXISTS "jibri_workers_status_idx" ON "jibri_workers" ("status")`,
  `CREATE INDEX IF NOT EXISTS "jibri_workers_reap_idx" ON "jibri_workers" ("status","reap_at")`,
  `CREATE INDEX IF NOT EXISTS "batch_recording_consents_user_idx" ON "batch_recording_consents" ("user_id")`,
  `CREATE INDEX IF NOT EXISTS "batches_course_family_idx" ON "batches" ("course_family_id")`,
];

const url = process.env.DATABASE_URL;
if (!url) {
  console.error('DATABASE_URL is not set');
  process.exit(1);
}

const sql = postgres(url, { ssl: 'require', max: 1 });

try {
  for (const statement of STATEMENTS) {
    const label = statement.trim().split('\n')[0].slice(0, 80);
    await sql.unsafe(statement);
    console.log('ok  ' + label);
  }

  const [{ count: workers }] = await sql`
    select count(*)::int as count from information_schema.tables
    where table_schema = 'public' and table_name = 'jibri_workers'`;
  const [{ count: columns }] = await sql`
    select count(*)::int as count from information_schema.columns
    where table_schema = 'public'
      and (table_name, column_name) in (
        ('batches', 'self_hosted_meetings'),
        ('batches', 'course_family_id'),
        ('batch_sessions', 'recording_skipped_reason'))`;

  console.log(`\njibri_workers present: ${workers === 1}`);
  console.log(`new columns present: ${columns}/3`);
} finally {
  await sql.end();
}
