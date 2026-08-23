CREATE UNIQUE INDEX IF NOT EXISTS instructor_profiles_organization_user_unique ON instructor_profiles (organization_id, user_id);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS instructor_meeting_credentials_organization_user_unique ON instructor_meeting_credentials (organization_id, user_id);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS categories_organization_slug_unique ON categories (organization_id, slug);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS payments_organization_invoice_no_unique ON payments (organization_id, invoice_no);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS payments_organization_idempotency_key_unique ON payments (organization_id, idempotency_key);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS batches_organization_slug_unique ON batches (organization_id, slug);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS batch_sessions_series_occurrence_unique ON batch_sessions (series_id, occurrence_index);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS batch_quiz_attempts_quiz_user_attempt_unique ON batch_quiz_attempts (quiz_id, user_id, attempt_no);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS batch_certificates_verification_code_unique ON batch_certificates (verification_code);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS batch_certificates_organization_certificate_number_unique ON batch_certificates (organization_id, certificate_number);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS services_organization_slug_unique ON services (organization_id, slug);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS site_settings_organization_key_unique ON site_settings (organization_id, key);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS video_encoding_jobs_lesson_rendition_unique ON video_encoding_jobs (lesson_id, rendition_kind);
