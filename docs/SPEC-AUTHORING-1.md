# SPEC-AUTHORING-1 — Authoring foundation

**Phase 1 of 4.** Course authoring rebuild: autosave, rich text, and the Basic/More Info steps.

Binding constraints: `ENGINEERING-DECISIONS.md`. Product model: `specs/00-product-model.md`.

Prerequisite for: `SPEC-AUTHORING-2`, `-3`, `-4`.

---

## Problem Statement

An instructor authoring a course today loses work. There is no autosave anywhere in the admin app — every field change waits on an explicit save, and navigating between wizard steps or closing a tab discards whatever was typed. The `use-debounce` hook that exists is wired only to search inputs.

The course they produce is also thin. A batch carries a title, a plain-text description, a thumbnail, dates and a price. It cannot express what a learner will actually get: no learning outcomes, no prerequisites, no target audience, no skills, no FAQ, no promotional video, no difficulty level. A prospective learner comparing this against any mainstream course marketplace sees a listing that looks unfinished, because it is.

The description is a plain `text` column edited in a bare textarea. An instructor cannot produce a heading, a list, a link or an emphasised line. Course descriptions are the single highest-leverage piece of copy on the platform and the tooling makes them worse than an email.

Two lists — Courses and Batches — render the same underlying entity, split only by delivery mode, so an instructor genuinely does not know where a given course lives. Worse, an instructor cannot reach the authoring wizard at all: middleware grants them `/instructor` and `/admin/batches`, but the wizard is at `/admin/courses`. The instructor navigation bar links to `/instructor/courses`, which does not exist. Their primary tool is behind a dead link.

## Solution

Course authoring becomes continuous and safe. Every keystroke is persisted by a debounced write while the course is in a state where editing is meaningful, with an honest indicator of what has and has not been saved. Two people editing the same course is detected rather than silently resolved. A published course cannot be altered by accident.

The wizard asks for what a marketplace listing needs, split across two steps: **Basic Info** for the things that identify and categorise a course, **More Info** for the things that sell and describe it. The description becomes a proper rich text editor, and what the instructor writes is what the learner sees.

The instructor gets a working entry point of their own, showing only courses assigned to them, rendering the exact same wizard the admin uses. One component, two audiences, capabilities decided by role.

## User Stories

1. As an instructor, I want my typing to be saved automatically, so that I never lose work by navigating away or closing a tab.
2. As an instructor, I want a visible indicator telling me whether my work is saved, so that I can trust the autosave rather than compulsively checking.
3. As an instructor, I want to see explicitly which fields were *not* saved because they are invalid, so that a "saved" badge never lies to me.
4. As an instructor, I want an invalid field to be held back rather than rejected wholesale, so that a typo in the price does not block my description from saving.
5. As an instructor, I want to be warned before closing a tab with unsaved changes, so that I get a chance to fix an invalid field first.
6. As an instructor, I want autosave to keep retrying when my connection drops, so that a brief network blip does not cost me a paragraph.
7. As an instructor, I want to be told when I am offline, so that I understand why saving has paused.
8. As an admin, I want to be told when someone else has edited the course since I loaded it, so that I do not silently overwrite their work.
9. As an admin, I want a choice between reloading and overwriting on a conflict, so that I can decide which version is correct.
10. As an instructor, I want a published course to be read-only by default, so that I cannot accidentally change what enrolled learners are seeing.
11. As an instructor, I want an explicit Edit action on a published course, so that changing it is always a deliberate act.
12. As an admin, I want a course pulled from the catalogue when someone begins editing it, so that learners never see a half-rewritten listing.
13. As an instructor, I want a course under review to be locked, so that I cannot change it out from under the reviewer.
14. As an instructor, I want to write my course description with headings, lists, bold text, links and images, so that it reads like a real course page.
15. As an instructor, I want to paste an image directly into the description, so that I do not have to upload it elsewhere first.
16. As an instructor, I want to paste formatted text from another document and keep its structure, so that I do not have to re-format everything by hand.
17. As a learner, I want the course description to render with its formatting intact, so that I can actually read and scan it.
18. As an instructor, I want to give my course a subtitle, so that the catalogue card communicates more than a bare title.
19. As an instructor, I want to pick a category and subcategory, so that learners browsing by topic can find my course.
20. As an instructor, I want to set a difficulty level, so that learners can tell whether the course is pitched at them.
21. As an instructor, I want to set the language of instruction, so that learners are not surprised.
22. As an instructor, I want to upload a thumbnail, so that my course has a recognisable card in the catalogue.
23. As an instructor, I want to add a short promotional video, so that prospective learners can preview my teaching style before buying.
24. As an instructor, I want the slug generated from my title but editable, so that I get a sensible URL without thinking about it and can still correct it.
25. As an instructor, I want to be told when my chosen slug is already taken, so that I find out before submitting rather than after.
26. As an instructor, I want to list what learners will be able to do after the course, so that the value is concrete rather than vague.
27. As an instructor, I want to reorder those outcomes, so that the most compelling one is first.
28. As an instructor, I want to list prerequisites, so that under-prepared learners self-select out and do not churn.
29. As an instructor, I want to describe who the course is for, so that the right learners recognise themselves.
30. As an instructor, I want to tag the skills the course teaches, so that it surfaces in skill-based search and recommendations.
31. As an instructor, I want to record an estimated duration, so that learners can judge the commitment.
32. As an instructor, I want to answer common questions in a FAQ, so that I field fewer repetitive pre-sales messages.
33. As an instructor, I want to mark the course as self-paced without inventing start and end dates, so that recorded courses stop pretending to be cohorts.
34. As an instructor, I want a single Courses list that includes live, recorded and hybrid, so that I stop guessing which of two lists my course is in.
35. As an admin, I want to filter that list by delivery mode, so that I can still look at just the live cohorts when I want to.
36. As an instructor, I want my own Courses page showing only courses assigned to me, so that I am not scrolling past the whole platform's catalogue.
37. As an instructor, I want to reach the authoring wizard from my own navigation, so that my primary tool is not behind a dead link.
38. As an instructor, I want the same wizard the admin uses, so that instructions and screenshots apply to both of us.
39. As an instructor, I want fields I am not permitted to change shown as read-only rather than hidden, so that I understand the whole shape of the course.
40. As an admin, I want the instructor blocked from pricing and publishing controls, so that commercial decisions stay with me.
41. As an admin, I want an instructor unable to open a course they are not assigned to, so that courses are not visible across the instructor pool.
42. As a developer, I want existing rich content migrated to the new format, so that content authored before this change keeps rendering.
43. As a developer, I want the migration to be idempotent, so that re-running it after a partial failure is safe.
44. As a platform owner, I want the plain-text description preserved alongside the rich one, so that search, meta tags and previews keep working without parsing a document tree.

## Implementation Decisions

### Product model

- **A course is a batch.** No new entity, no parent/child relationship. Delivery mode continues to distinguish live, recorded and hybrid. This preserves the standing invariant that the batch is the one sellable unit.
- **Batch start and end dates become nullable.** They are currently `NOT NULL`, which forces a self-paced course to invent a schedule. Existing rows are unaffected.
- Only `PLATFORM_ADMIN` may create a batch. Instructors author within a batch that already exists and to which they are assigned.
- No new role. "Admin" and "super admin" are both `PLATFORM_ADMIN`, differentiated where necessary by the existing admin RBAC permission rows.

### Schema changes

Added to the batch table:

- `descriptionRich` — JSONB, the rich description document.
- `level` — the difficulty enum value (beginner, intermediate, advanced, all levels).
- `promoVideoId` — Bunny Stream video id for the promotional video.
- `outcomes`, `requirements`, `targetAudience` — JSONB arrays of ordered strings.
- `skills` — JSONB array of strings.
- `faq` — JSONB array of question/answer pairs.
- `estimatedDurationMinutes` — integer.

The existing `description` text column is retained and **always written as a plain-text projection** of `descriptionRich`. It remains the column used for search, meta descriptions, catalogue previews and any consumer that must not parse a document tree.

`UNLISTED` is added to the batch visibility enum in this phase so that Phase 3 can surface it without a second migration.

Consistent with the standing schema rules: no foreign keys, text ids, and an explicit index on any new column that will be filtered or joined. Migrations are numbered sequentially in the manual migrations directory and guarded with `IF NOT EXISTS`. The `organizationId` column is added to any new table for consistency with the other ~186 tables, as preparation only; it enforces nothing.

### Autosave

- The client issues a debounced `PATCH` to the existing batch update route, 800ms, trailing edge, **at most one request in flight**. Edits made while a request is in flight are coalesced into the next one.
- The payload contains **only dirty fields**, never the whole form.
- **Optimistic concurrency** uses the row's `updatedAt` as the version token. The client sends the value it loaded; the server compares before writing and responds `409` on mismatch without writing. The client then offers reload or overwrite, where overwrite re-sends with the server's current token.
- **Two validation schemas.** A permissive draft schema governs autosave and asserts only that a value is of the right shape to store. A strict publish schema governs submission for review and is defined in Phase 3. A field failing the draft schema is **excluded from the payload and reported to the user**, not silently dropped and not blocking its siblings.
- **Autosave is gated by review state.** It is active in `DRAFT` and `CHANGES_REQUESTED`. In `PENDING_REVIEW` and `APPROVED` the form is read-only. Leaving the read-only state is an explicit action that transitions the batch to `CHANGES_REQUESTED`, which also removes it from the catalogue.
- Transient network failures retry with backoff. Loss of connectivity surfaces a distinct state rather than an error. Navigation away with pending or held-back changes prompts.
- Reordering operations are **not debounced** — they commit immediately, because a delayed reorder reads as a bug.

The state the indicator reports, established during design:

```
idle | saving | saved(at) | retrying(attempt) | offline
  | held-back(fields[]) | conflict | read-only
```

`held-back` and `saved` can be true at once; the indicator must show both rather than collapsing to "saved".

### Rich text

- **Plate** is the editor, on four surfaces overall. This phase delivers the **course description** only; the lesson, quiz and coding surfaces land in Phase 2.
- Documents are stored as **JSONB**. Nothing stores serialised HTML, and nothing renders untrusted HTML.
- The existing shared content block format — a discriminated union of text, maths, code and image blocks, used by both coding problems and rich lesson content, extended there with table and inline-question blocks — is **replaced platform-wide**. A one-time, idempotent, reversible migration maps text to paragraph, code block to code block preserving language, image to image, maths to an equation node, table to a table node, and the inline-question block to a **custom inline element** so that inline questions inside rich lessons keep functioning.
- Images and other editor media upload through the **existing storage module to Bunny Storage** and are served from the Bunny CDN host. Video continues to use Bunny Stream. The standing invariant holds: video never passes through the API and is delivered as a signed iframe embed, so the promotional video is a Bunny Stream id and not a file the application serves.
- The learner application receives a **read-only renderer** in this phase, shipped in the same change as the editor so that no window exists in which a rich description renders as raw data. The renderer maps nodes to markup and does not include the editor.
- Plate's typings are loose in places. The standing ban on `any`, `as unknown as`, `@ts-ignore`, undescribed `@ts-expect-error` and non-null assertions applies without exception; where Plate's types are insufficient, the correct response is a locally declared narrowing type, not an escape hatch.

### Authorisation and navigation

- A single capability model derives what the current actor may do with a given batch, and both the admin and instructor surfaces consume it. There is **one wizard component**, parameterised by capability, not two.
- Instructor scope is enforced **server-side** by assignment, not by hiding controls. Consistent with the standing rule, a course an instructor is not assigned to returns **404, not 403**.
- Every new or modified route carries an explicit authorisation stance. The authorisation surface test fails the build on any stance-less route; this is a build gate, not a convention.
- Middleware grants `INSTRUCTOR` access to the instructor courses area. `/admin/courses` remains admin-only.
- The Batches list merges into the Courses list with a delivery-mode filter. The batch form dialog is superseded by the wizard.

### Wizard

- The wizard shell and its step components are rewritten. The separate Videos step is **removed**: video upload belongs inside the item editor, conditional on item type, which Phase 2 delivers.
- Retained without rewrite: the Bunny TUS video uploader, the certificate template gallery and preview, and the coding problem section components.
- Steps in this phase: **Basic Info** and **More Info**. Curriculum and Publish are stubbed to their existing behaviour and replaced in Phases 2 and 3.

## Testing Decisions

**A good test here asserts only what a client can observe** — the status code and body of an HTTP response, and the observable consequences of having made the request. It never names a service method, a query shape or a module. This is the standing rule and its justification applies directly: this phase rewrites the wizard and its persistence path, so a test coupled to internals would be rewritten alongside the code it exists to guard.

**One seam: HTTP, against a booted application and a real ephemeral Postgres schema.** No frontend test infrastructure is introduced. There is deliberately no browser-automation seam, and client behaviour is verified by its server-observable consequences — that a debounced edit resulted in a persisted value, that a stale write was refused, that a held-back field was not written.

Existing prior art to follow: the course review workflow, course approval end-to-end, approval queue, catalogue and free preview integration specs. The harness conventions are binding — time via the injected clock rather than the system clock, jobs driven by name through the queue rather than by resolving a service, external providers stubbed at the network boundary, one isolated schema per run, and `--runInBand`.

New coverage:

- **Autosave and concurrency** — a partial update writes only the fields sent; a write carrying a stale version token is refused with `409` and leaves the row untouched; a subsequent write carrying the current token succeeds.
- **Review-state gating** — updates are accepted in draft and changes-requested; refused in pending-review and approved; the explicit edit transition moves an approved course to changes-requested and removes it from catalogue results.
- **Authoring fields** — every new field round-trips through create, update and fetch, including empty arrays and cleared values, and ordered list fields preserve their order.
- **Description projection** — writing a rich description updates the plain-text column, and the plain-text column is what catalogue and search responses expose.
- **Nullable dates** — a batch can be created and published with no start or end date, and existing dated batches are unaffected.
- **Instructor scope** — an assigned instructor may read and update; an unassigned instructor receives 404 on read and update; an instructor is refused on admin-only fields.
- **Content migration** — a fixture of legacy blocks covering every variant, including the inline-question block, converts to the new format; running the migration twice produces the same result as running it once.

Because scoring is tested through submission and result retrieval rather than by calling a scoring function, and no scoring changes in this phase, no scoring coverage is added here. It arrives in Phase 2 with the new question types.

## Out of Scope

- The curriculum tree, item editing and all nine item types — `SPEC-AUTHORING-2`.
- Quiz question types, coding problem attachment, drip rules and per-item resources — `SPEC-AUTHORING-2`.
- Pricing, visibility, certificates, scheduled publishing, review mode and notifications — `SPEC-AUTHORING-3`.
- Live sessions, meeting providers, recording and the doubt loop — `SPEC-AUTHORING-4`.
- Splitting course from batch as separate entities. Explicitly rejected: it would rewrite enrolment, payments, the cart and the lesson player.
- A `SUPER_ADMIN` role. Explicitly rejected in favour of existing admin RBAC.
- A shadow draft table with a separate publish copy. Explicitly rejected: it requires every read path to choose a version.
- Real-time collaborative editing. Explicitly rejected as disproportionate infrastructure for a two-editor scenario.
- Serialising rich content to HTML at any layer, for storage or for transport.
- SEO metadata fields. Deferred; revisit if course pages are expected to rank independently.
- Frontend test infrastructure of any kind.

## Further Notes

- The lesson player route in the learner app resolves a **batch** slug. This is leftover naming from an earlier consolidation and is not a bug; do not "fix" it.
- The per-lesson approval workflow still exists and still functions. This phase does not touch it. Phase 3 makes course-level review the single gate and reduces per-lesson status to a derived value; until then, both remain live.
- The dev schema sync script can only add columns as nullable, so it drifts from `NOT NULL` declarations. Re-check the information schema against the baseline after syncing, particularly for the new non-null columns in this phase.
- Query client is TanStack Query v4, not v5; its cache invalidation signature differs from current documentation.
- Making start and end dates nullable is a widening change and safe for existing rows, but any consumer that assumes a non-null date must be found before the migration ships, including the timetable, catalogue ordering and any scheduled job that reads batch dates.
