# Engineering Decisions

**Standing constraints on how this codebase is built and tested.**

These are not a record of completed work — they are rules that still bind. They were originally stated across the six phase specs (`SPEC-PHASE-1.md` … `SPEC-PHASE-6.md`), which were verified delivered and deleted on 2026-08-23. The durable parts live here; the phased plan they came from is `AUDIT.md` §7.

Consolidated 2026-08-23.

---

## 1. The test seam

**One seam: HTTP, against a booted application and a real ephemeral Postgres.**

A test asserts on **externally observable behaviour only** — the status code and response body a client actually receives, and the observable consequences of the request. It must not reference service method names, internal query shapes, or module structure.

The reasoning, from Phase 1: that phase collapsed two implementations into one, rewriting nearly every service, signature and query. *A test coupled to internals gets rewritten alongside the code it was supposed to guard, and therefore guards nothing.* That argument did not expire with Phase 1 — it is why this seam is still the only one.

Consequences that are easy to get wrong:

- **Never** `app.get(SomeService)` in a test. Drive background work by job name through `JOB_QUEUE`.
- **Time is injected.** Use the `CLOCK` token and `TestClock`; never the system clock.
- **Jobs run inline.** `InlineJobQueue.enqueue` executes handlers synchronously.
- **External providers are stubbed at the network boundary**, not by replacing the service that calls them — `createTestApp(database, clock, [{ token, value }])`.
- Each run gets its own `test_<pid>_<random>` schema. **Tests must never mutate `public`.** When they do, the damage looks like orphaned rows — see the memory on NOT NULL drift.
- Integration tests need `--runInBand`. The database is shared; "suite failed to run" with zero failed assertions is contention, not a bug.

### Scoring is tested through the seam

Added in Phase 3, still binding: **scoring is tested through submission and result retrieval, never by calling a scoring function.** Scoring is the most intricate logic in the product and the most tempting to unit-test directly. Testing it at the seam is what allowed observed-difficulty calibration and adaptive selection to arrive later without rewriting the tests that prove scoring correct.

### There is deliberately no browser-automation seam

Stated in Phase 4 and still binding. Client-side behaviour is verified by its **server-observable consequences** — that a resume position persisted, that a bookmark exists at the recorded timestamp, that a push subscription registered against the right device.

Where behaviour has no server-observable consequence, **it is not automatically tested, and that limitation is accepted** rather than solved by introducing a browser-automation seam whose maintenance cost would exceed its value.

Do not add Playwright/Cypress to "close" such a gap. Where an invariant is structural rather than behavioural, use a static guard instead — see §4.

---

## 2. Authorisation

Every route carries an explicit stance: `@Public()`, `@Roles(...)`, `@Authenticated()`, `@SelfOrAdmin()`, or `@BatchAccess(...)`.

`test/authorization-surface.int-spec.ts` **fails the build on any stance-less route.** This is a build gate, not a convention.

Guard chain order: ThrottlerGuard → JwtAuthGuard → AuthenticatedGuard → RolesGuard → SelfOrAdminGuard → BatchAccessGuard.

**"Not yours" returns 404, not 403** — indistinguishable from "does not exist". This is deliberate: a 403 confirms the record exists. It applies to batch content, corporate scoping, parent scoping and portfolio items alike. When adding a resource, match it.

**The batch catalogue is public on purpose (SEC-1).** Anonymous `GET /batches` feeds the marketing site's catalogue so it stays `@Public()`, but prices are hidden from logged-out callers (anonymous projection omits price, compareAtPrice, currency). Authenticated learners retain the full public projection including prices on catalogue cards; the detail endpoint (`GET /batches/:slug`) always includes pricing for all callers. The anonymous and learner list paths use separate cache keys (`list:anon:…` and `list:learner:…`) so they never bleed into each other. Anonymous callers are further limited to: slug, title, shortDescription, targetExam, language, thumbnail, startDate, endDate, deliveryMode, status, categoryId, level, and teachers as name, photo and role only — no `batchId`, no staff identifiers or emails, no review/visibility state, no unpublished, inactive or non-PUBLIC-visibility batches. Pages are capped at 24. `batch-catalogue.service.spec.ts` pins this field list; adding a field to the anonymous response means changing that test deliberately.

---

## 3. Schema

- **Zero foreign keys, by design.** Relationships are text ids only. This makes indexes on those columns more important, not less — the database will never create one implicitly.
- Text primary keys via `.$defaultFn(() => crypto.randomUUID())`.
- `organizationId()` is present on ~186 tables as **preparation only**. Phase 1 added the column while the database was empty so multi-tenancy stays possible without migrating live college data. **No isolation is enforced by it.** Do not assume it filters anything.
- The baseline (`drizzle-baseline/0000_baseline.sql`) is generated wholesale by `npm run db:baseline`. Manual migrations live in `migrations-tenancy/manual/`, numbered sequentially, and should use `IF NOT EXISTS` guards.
- `scripts/sync-dev-schema.mjs` can only add columns **nullable**, so it silently drifts from the schema's `NOT NULL` declarations. Re-check after every sync.

---

## 4. Static guards

Where a requirement is structural rather than behavioural, it is enforced by a static scan in the unit suite rather than left to review. Existing guards:

- `src/ai/marking-boundary.spec.ts` — no model-touching module may commit marks, criterion scores, a passed milestone, or a certificate. AI proposes; a human commits.
- `src/platform/pwa-boundary.spec.ts` — the learner app stays installable, the admin app must never become installable, and no video may be cached for offline playback by any path.

A guard must be **probe-tested**: deliberately break the thing it guards and confirm it fails. A guard that passes vacuously is worse than none, because it reads as coverage.

---

## 5. Language and style

- **No comments in new code.** Standing instruction from the repo owner.
- Banned: `any`, `as unknown as`, `@ts-ignore`, `@ts-expect-error` without a description, and non-null assertions (`!`).
- `eq(col, null)` compiles to `= NULL`, matches nothing, and never errors. Use `isNull()`.
- `@IsOptional()` in class-validator skips `null` as well as `undefined` — guard for `null` explicitly.
- `class-transformer`'s `enableImplicitConversion` mangles objects inside `unknown[]` DTO fields.
- postgres.js returns `date` columns as JS `Date` though Drizzle types them `string` — use `src/common/day.ts`.

---

## 6. Product invariants worth restating

- **One sellable unit: the batch.** A recorded-only product is a batch with no scheduled sessions. The `/courses/[slug]/learn` route in the learner app resolves a *batch* slug — leftover naming from the Phase 2 collapse.
- **Video never passes through the API.** It is a signed Bunny Stream **iframe embed**, not HLS, so no player library can attach to it; drive it with the player.js postMessage protocol. Signed direct delivery is the property that keeps media off the application, and it is the easiest thing to break while "upgrading" the player.
- **AI never commits a mark.** Enforced by the guard in §4 and by behavioural tests.
- **Automated answers are always labelled as automated**, and citations must resolve to content the reader can actually open.
- Plagiarism and integrity signals are **surfaced for review, never acted on automatically**, and never shown to the student.
