# Grotutor — Open bugs for Claude to fix

**Updated:** 2026-09-30 — backlog worked through; see "Status" below.
**Source:** Retest v2 (`reports/retest-2026-09-29-v2/BUGS.md`) + invitations deep-dive
**Owner QA:** Authorized Web QA & Security
**Sites:** `https://admin.grotutor.com`, `https://grotutor.com`, `https://api.grotutor.com`
**Synthetic prefix:** `SECQA-2026-09-29-v2-`

---

## Status

Everything below was implemented except where marked. Code, migrations and tests
are on `main` (`76262d3`…`7273a6f`). Migrations **0051, 0052, 0054, 0057 are applied
to production**. Backend: 697 unit tests, 57 suites green; all three packages
typecheck clean.

**Out of scope by owner decision:**
- **B-016** and its copy follow-up (online payments / gateway configuration) — ignore.
- **NEW-2** — the Summary panel was **removed**, not repaired.
- **B-005** (`/admin` 404 on the learner host) — intentional.

**Only browser verification remains** for the items listed under
"Browser verification pending" at the end. Nothing else is outstanding.

---

## What changed, by ID

### P0
| ID | Outcome |
|---|---|
| **R-L-06 / B-014** | DOCUMENT lessons render a real PDF viewer with a download fallback; storage keys resolve through a new `/files/storage/resolve` route; Resources lists lesson files and batch materials with a real empty state. The CDN URL builder was **never** the bug — `getUrlWithAvailability` and `fileMissing` already existed; the lesson response just never resolved the key. Missing files now show an unavailable state, not a blank panel. |
| **NEW-1** | Root cause was a missing discriminator: the server validated against the instructor's configured `submissionType` while the UI let the learner pick any of three tabs, so a written answer on a LINK assignment demanded a `linkUrl`. Submissions now carry an explicit type, validated per type; the UI renders only the accepted type from a new `/assignments/:id/brief`. |
| **NEW-2** | **Panel removed** per owner instruction — component, toolbar tab, panel id and side-panel branch all deleted. |
| **B-008** | Two bugs, not one. `admin_roles` was never seeded **and** the roles screen could not seed it by hand — it POSTed `isSystem`/`memberCount`, which are not on the DTO, so `forbidNonWhitelisted` 400'd every create and edit. The same class of bug broke editing any admin (`email` replayed into a narrower PATCH). Migration `0051` seeds Super admin + Admin and backfills the 4 existing admins. Verified on production: 2 roles, 0 admins without a role. |
| **B-016** | **Out of scope** (owner). |
| **INV-1** | New `invitations` module: issue / list / resend / revoke / inspect / accept. Single-use token stored as a sha256 hash, never returned. Partial unique index on `(batch_id, email) WHERE PENDING` makes re-invites idempotent. Every dead token returns one generic 404 so nothing leaks. Invite mail goes through `JOB_QUEUE`. `POST /batches/:id/enrollments` now returns a per-email result array; a 400 means only that the request named nobody. |

### P1
| ID | Outcome |
|---|---|
| **NEW-3** | Worse than filed: the judge writes each case's input to **stdin** and diffs **stdout**, and there is no function-calling harness anywhere — the shipped `solve(a, b)` starter was unpassable by construction. Added stdin/stdout skeletons for all 16 executable languages, served from one place to learner editor and admin form. Migration `0057` blanked 31 legacy rows (0 learner drafts deleted). |
| **NEW-4** | Backend was already correct — `codingRuns` persists `kind='JUDGE_SUBMISSION'` + `verdict='ACCEPTED'` and `completion.ts` completes CODING on `problemSolved`. The only gap was a missing re-evaluation trigger. `CodingContent` now fires `onSolved` once per accepted submission, and `lesson-viewer` renders coding inside a footer shell so a Mark complete button exists at all. |
| **NEW-6 / R-L-08** | `batch_quiz_attempts.answers` already existed and was simply never written until submit — no migration needed. Answers now save as picked (debounced + `localStorage` mirror, server wins when newer), `submitAttempt` merges saved answers so a partial payload can't discard them, and the landing screen offers Resume with a live countdown. |
| **NEW-A1 / A2 / A3 / PRICE-1** | Pricing lives in `step-publish.tsx`, not the dead `step-pricing.tsx`. Radio bound to local state so `0`/empty no longer flips Paid→Free; negatives and `compareAt <= price` blocked inline, in readiness, and now on the DTO. |
| **NEW-A4** | Proven on production data: a batch with a `PUBLISHED` review event and matching `course.publish` audit row sat at `published_at NULL, status DRAFT` with **no `UNPUBLISHED` event and no unpublish audit row**. `reopenForEditing()` was the invisible unpublish — now transactional, records `UNPUBLISHED`, writes a `course.reopen-for-editing` audit entry. Also removed **two publish back doors**: `create()` and `update()` stamped `published_at` straight from `dto.status`, bypassing approval, events and audit. |
| **NEW-A5** | Bounds on all 30 numeric settings, server-enforced, plus inline errors and a disabled Save in the shared settings form. |
| **NEW-I1** | Thumbnail uploads on pick and writes the returned key into the draft immediately, so it survives reload without Continue. |
| **NOTIF-1 / RS-2** | Hrefs were bare `course-edit:<uuid>` schemes, firing the browser's external-protocol prompt. Normalised to real app paths on write and re-checked on render; migration `0054` rewrote the 3 existing rows. Badge clears on open, optimistically. |
| **RS-1** | Enforced server-side: resubmit after CHANGES_REQUESTED compares the newest review event against `max(updatedAt)` across batch, subjects and lessons. `confirmNoChanges` overrides and is recorded in history and audit. |
| **RS-3** | Autosave debounces, retries 429 with backoff, and **flushes on blur, close and unmount** — the dropped buffer was the lost last character. The indicator can no longer claim saved while pending or failed. |
| **CV2-01** | Two independent causes stacked: the client dropped blank fields as `undefined` (and `JSON.stringify` deletes those keys), *and* `@IsOptional()` skips `null` while Drizzle filters `undefined` out of `.set()`. Absent now means leave alone; present-null means clear. Affected `email`, `phone`, `address`. |
| **INV-3** | `type="email"`, client + server validation, normalised. Also added an `email` field type and range/`createOnly` support to the shared admin form, which fixes this bug class across every admin CRUD screen. |
| **INV-6** | Built with INV-1; admin invitations panel with resend/revoke, learner accept page at `/invitations/accept`. |
| **C-04 / C-05 / INV-5** | Zero-contract dead end replaced with a real empty state and a reachable disabled-button reason; corporate search runs server-side, fires on an empty list, and escapes `\ % _` with an explicit `ESCAPE`. |
| **REVIEW-1 / NEW-A11** | Post-approval actions collapsed to one primary driven by real capability; author actions hidden in review mode. |

### P2
All addressed: **NEW-7, NEW-8, NEW-9, NEW-10, NEW-11, NEW-12, NEW-13, NEW-14, NEW-15, NEW-16**; **NEW-A6, A7, A8, A9, A10, A12, A13**; **NEW-I2, I3, I4**; **RS-4, RS-5, RS-6**; **CV2-02..06**; **INV-2, INV-4**; **B-009** (CORS); **B-H8, B-12**; **R-008**.

Notes worth keeping:
- **NEW-13** was misfiled as a coding bug; it is two code paths in the quiz page both emitting `"No attempts remaining"` (`lib/attempts.ts:20` and `:50`).
- **NEW-5** — the "Report issue" button made **no network call** and claimed the instructor had been notified. No honest backend path existed, so the false claim was removed and replaced with an "Ask your instructor" action wired to the real Q&A panel.
- **NEW-A9** — the Meet link was a bare meeting code (`abc-defg-hij`) used as an href; `composio.service.ts` now prefers `hangoutLink` and expands a bare code.
- **B-009** — no wildcard exists in this repo; `main.ts` already passed an origin array. The observed `Access-Control-Allow-Origin: *` is an older deployed build or the proxy. Confirm after deploy.

---

## Found while fixing — not on the original list

| What | Where |
|---|---|
| **Two corporate scope leaks.** `ContractsService.list` did `filters.companyId ? eq(...) : undefined`, so an empty string made the predicate vanish and it **returned every company's contracts**. `ApiCredentialGuard` took the scope straight from `credential.companyId`, which is `NOT NULL` but satisfied by `''`, so `/enterprise/v1/students` returned `[]` as though the org had no learners. Both now fail loudly. | `corporate/`, `enterprise/` |
| **Learner practice catalogue was empty for everyone.** `GET /coding/problems` scoped non-admins to `createdBy`, so no learner ever saw a published problem on `/coding`. An existing integration test had been asserting this correctly and failing. | `coding/bank/problem.service.ts` |
| **Orphan enrolments.** `userIds` were not verified against `users`; with no foreign keys a bogus id silently created an orphan row. | `batches/enrolment/` |
| **Stale test contradicted an owner decision.** `coding-lesson.int-spec.ts` asserted coding lessons ignore client-claimed completion, but `completion.ts` short-circuits on `markedComplete` for every type by the owner's permissive-completion decision. Test rewritten to pin the intended behaviour. | `test/coding-lesson.int-spec.ts` |
| **Dead files deleted.** `step-pricing.tsx` and `step-details.tsx` (nothing imported them; the *pricing* one was where the bug list pointed), plus two unreferenced duplicate company API clients. | `frontend/admin` |

---

## Needs your decision

1. **CORS is now a hard deployment gate.** `CORS_ORIGINS` containing `*` **fails validation and the backend will not start**; in production an empty resolved allow-list also throws. The Railway env must list `https://admin.grotutor.com` and the learner origin explicitly. `ADMIN_URL` is a new optional var that joins the allow-list.
2. **`backend/.env.example` is gitignored** (`backend/.gitignore:19` → `.env.*`) and untracked, so the `ADMIN_URL` / CORS notes added to it cannot reach a fresh clone.
3. **8 abandoned `test_*` schemas on the production database**, left by integration runs that did not clean up (jest holds an open handle from `GoogleDriveRecordingWatcherService`). `public` is correct. Not dropped without your say-so.
4. **`collapsed-product.int-spec.ts` does not stub `EMAIL_PROVIDER`** and hits live ZeptoMail, logging `429 Credit exhausted`. Pre-existing; harmless to assertions.

---

## Browser verification pending

Everything below is implemented, typechecked and unit/integration tested, but not driven in a real browser:

- **Learner:** PDF inline render (depends on the Bunny pull zone's `Content-Disposition`/content type — falls back to a download prompt); Resources grouping and `fileMissing` rows; assignment single-type UI and submit round trip; audio duration strings; `/learn?lesson=<garbage>` not-found state; three-tab toolbar; quiz answer save/reload restore and the Resume countdown; unanswered-confirm dialog focus trap; timer-expiry auto-submit skipping the dialog; "Continue learning" landing on the right lesson; the `/invitations/accept` flow end to end.
- **Coding:** Mark complete appearing and flipping after an accepted submit against a live judge; new amber notice contrast in dark mode; admin "Insert stdin/stdout skeleton" button.
- **Admin:** roles list and New-admin flow now that `0051` is applied, including the temporary-password toast; toast no longer covering Create/Save; price and compare-at inline errors plus the Free confirm; thumbnail surviving reload; lesson-drawer flush on blur/close and the 429 banner; whether `?v=<updatedAt>` is enough to refresh the learner preview; invitations panel and resend/revoke; per-email result rows.
- **Corporate:** not-found chrome; per-route titles; disabled Add Users reason on hover **and** keyboard; zero-contract empty state; `?tab=security` surviving reload; dashboard CTA swap; clearing Phone/Address through a real save.
- **Platform:** real cross-origin preflight from `https://admin.grotutor.com`, plus `curl -i -H 'Origin: https://evil.example' https://api.grotutor.com/health` to confirm whether the wildcard came from the proxy; notification link landing on `/instructor/courses/<id>/edit?step=publish`; screen-reader announcement of the new `sr-only` text.

---

**Detail pointers:**
- Full register: `reports/retest-2026-09-29-v2/BUGS.md`
- Invite API deep-dive: `reports/retest-2026-09-29-v2/invitations-deep.md`
- Evidence: `evidence/retest-2026-09-29-v2/`
