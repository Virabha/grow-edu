# Grotutor — v3 open bugs, worked through

**Updated:** 2026-09-30 — backlog closed; see "Status".
**Source:** Retest v3 slices (`reports/retest-2026-09-30-v3/`) + ID continuity from `CLAUDE-FIX-LIST.md`
**Owner QA:** Authorized Web QA & Security
**Sites:** `https://admin.grotutor.com`, `https://grotutor.com`, `https://api.grotutor.com`

---

## Status

Every v3 item is addressed. Code and tests are on `main` (`25a5c5f`…`a0092c6`).
Backend: 859 unit tests, 67 suites green; all three packages typecheck clean.
**Migration 0060 is applied to production** (no-op there by design — it exists so
the coding-completion fix is retroactive in every environment).

Deployment was verified current before any diagnosis, so these were real code
defects, not stale builds.

**Only browser verification remains** — listed at the end.

---

## What changed, by ID

### P0
| ID | Outcome |
|---|---|
| **R-L-06 / B-014** | **Bunny Storage answers 401 to every HEAD request**, existing object or not. `StorageService.fileExists` used HEAD, so it returned `false` universally and every PDF rendered "no longer available" — including files sitting in the zone intact. A ranged GET is the only verb that discriminates (206 vs 404). Existence is now tri-state: a 401/403/5xx or network fault resolves to `unknown`, is never cached, and reaches the learner as "we could not check this file" rather than a deletion claim. Negatives cache 60s, not 300s, and the reader rejects stale boolean cache entries from the old deploy. This hid for two retest rounds because it looked exactly like the known scaffold-rows-were-never-uploaded issue. |
| **NEW-1** | **Mis-filed.** The single-type renderer is intentional and QA had opened one of the 31 LINK assignments. Real defects found around it: until the brief resolved *or if it failed*, the form fell back to all three tabs, and clicking one pinned that choice ahead of the brief permanently — the one path that could write `text_answer` on a LINK assignment. Answer state also leaked across `assignmentId`, `latestSubmission` was fetched and ignored so repeat submitters got a raw 400, and the DTO accepted cross-type payloads and **silently discarded** them (`type: TEXT` + `linkUrl` → 201, link dropped). |

### P1
| ID | Outcome |
|---|---|
| **NEW-3** | **Not a bug.** QA's WRONG_ANSWER run in production holds the python skeleton byte-identical to `starterTemplateFor("python")`, so Reset served the right stdin/stdout starter and the judge behaved correctly. The skeleton's `solve()` returns `""` — an unimplemented stub prints nothing against an expected `"3"`. The same learner was ACCEPTED 59 seconds later. Migration 0057 only matched starters containing `solve(`, so the class is now closed structurally: `learnerStarterFor()` serves the skeleton whenever the configured starter is blank or signature-only, and `upsertLanguage` rejects a signature-only starter. |
| **NEW-4** | Real but mis-scoped. The row QA doubted is complete; the isolation recheck almost certainly hit one of the other 29 identically titled "Coding warm-up" lessons. The defect underneath: **CODING completion was only ever written by the client** — solve and close the tab before the poll returns ACCEPTED and the lesson is never completed, with nothing to repair it. The judge and front-end run paths now persist completion, and `listFor` self-heals stale coding lessons on read. Migration **0060** makes it retroactive. |
| **NOTIF-1 / RS-2** | Two independent causes. `/instructor/notifications` never existed, so QA's direct navigation was a plain Next 404 (middleware was not involved). The popover could not open either: `modern-sidebar` declared `SidebarContent` inside the component body and rendered it as `<SidebarContent />`, so every re-render produced a new component type and React remounted the whole subtree — destroying the dropdown state and resetting `mounted`, whose fallback branch was an inert button with no `onClick`. That also broke the dropdown for admin and corporate. Instructors now get a real page; mark-all-read persists server-side. Separately, the three doubt writers stored `/instructor/doubts` — which is the **backend API path**, never a frontend route — in a field the UI treats as an app route. |
| **CV2-01** | A third cause the earlier null-handling fix could not reach. `useUpdateCompany` invalidates `["companies"]`, which prefix-matches `useMyCompany`'s `["companies","me"]`, so every save triggers a background refetch of `/companies/me`. `updatedAt` is rewritten on every PUT, so structural sharing cannot preserve object identity and the seeding effect re-ran. The mutation never awaited the invalidation, so the form stayed editable while that refetch was in flight: clear Phone, the late response lands, `reset()` repopulates it, and Save reads the repopulated value. Exactly QA's two observations. Seeding now happens once per `companyId` behind a ref guard. |
| **NEW-6 / R-L-08** | PASS on retest; regression coverage kept. |
| **C-05** | Escaping verified correct — `escapeLikePattern` handles `\ % _` in the right order and emits a genuine one-character `ESCAPE`; empty and whitespace terms return `undefined` and cannot widen scope. No code change needed. Not unblocked with production data. |
| **B-009** | **The wildcard was never in this repo.** Vercel's edge injects it on anything served from the static/prerender layer: `/`, `/login`, `/favicon.ico` carry `X-Nextjs-Prerender` *and* `ACAO: *`, while `/admin/dashboard` 307s from middleware and carries neither. The learner host escapes only because it renders dynamically. Neither `next.config` nor `vercel.json` can *delete* a header, so ACAO is pinned to the admin's own origin — same-origin requests never consult CORS, so it grants nothing. Severity was low: never paired with `Allow-Credentials`, so only public HTML was ever exposed. |
| **B-016 copy** | Worse than misleading copy — the provider dropdown, Test Mode toggle and six credential inputs were **completely inert**. Nothing read that settings group: Razorpay keys come from env, Stripe is not in the gateway enum at all, PhonePe is an enum member with no checkout. Only MANUAL_QR is implemented. The screen now says so, with status derived from the real `qr-settings` endpoint. No gateway was built or enabled (owner's standing decision). |
| **INV-6** | Most of the surface existed; the gaps were behavioural. **Accept was not single-use** — a second POST returned 200 `already_accepted` and echoed email, userId and batch, so the link stayed live and informative forever. A **REVOKED invite was a dead end** (resend 400'd and the panel hid both buttons). The accept page assumed login always returns a token; for any invited role tripping second-factor it returns 200 with none, and the page called `login(undefined, undefined)`, poisoning the auth cookie. Expired invites were invisible unless you knew to change the filter. |

---

## Found while fixing — not on the v3 list

| What | Where |
|---|---|
| **Two tenant leaks.** `CompaniesService.findAll`'s only predicate was a search term, so a corporate admin listing with no search ran a query with **no WHERE clause at all** and paged through every tenant's rows. `findOne` filtered on `companyId` alone and took no actor — an IDOR reading any company plus up to 50 of its admin users. `findAll` handed out the ids `findOne` dereferenced. Both HIGH; both fixed. | `companies/` |
| **Unscoped enterprise writes.** `SsoService.configure` and `BrandingService.configure` wrote an untrimmed `:companyId` into a NOT NULL unique column with no existence check, so `PUT /enterprise/sso/%20` created an orphan row squatting the unique slot. `revokeCredential` filtered on `credentialId` alone. | `enterprise/` |
| **Corporate seat release could revoke an enrolment it never granted.** `release` revoked `batchEnrollments` with no contract scope, while the sub-group delete ten lines below *is* scoped by `contractId`. A column could not fix it: `batch_enrollments` is unique on `(batch_id, user_id)` and `enrolIntoContractBatches` uses `onConflictDoUpdate`, so a second contract's grant overwrites the same row. Owner chose a per-grant ledger. | `corporate/seats.service.ts` |
| **Stale int-specs.** Two assertions pinned behaviour the fixes intentionally changed (accept-twice idempotency, resend-on-revoked 400). | `test/` |

---

## Needs a decision / action

1. **Admin Vercel env.** If the redeploy shows the `.vercel.app` alias in the ACAO header rather than `https://admin.grotutor.com`, set `NEXT_PUBLIC_ADMIN_URL=https://admin.grotutor.com` in the admin project.
2. **Instructor mobile bottom bar is now 7 tabs**, and "Notifications" is a long label at 10px. `flex-1` + `truncate` means it will not break, but shortening to "Alerts" is the cheap fix if it reads badly on a narrow phone.
3. **`enrolIntoContractBatches` overwrites `source` to `CORPORATE_SEAT`**, so a pre-existing `ADMIN_GRANT` enrolment becomes indistinguishable from one corporate created. Handled by the new grant ledger; worth knowing the history is otherwise unrecoverable for rows written before it.

---

## Browser verification pending

Everything below is implemented, typechecked and unit/integration tested, but not driven in a real browser:

- **Learner:** inline `<object type="application/pdf">` actually painting against `groedu.b-cdn.net` (the CDN serves `application/pdf` with no `Content-Disposition`, which is the precondition; iframe and download fallbacks are in place); the three resource states (missing / unverified / available); TEXT assignment end to end against the one real TEXT assignment; the FILE upload leg; the prior-attempt panel.
- **Coding:** accepted submit → hard reload → footer reads "Completed", and the harder case this fix adds — submit then close the tab immediately, reload, still complete. Only python has ever run against the live judge; the other 15 skeletons are unit-tested for shape but never compiled by the executor.
- **Admin:** instructor bell landing on `/instructor/notifications`; badge going to 0 and staying 0 after reload; the mobile nav sheet closing over the destination; the payment-methods screen in both the configured and not-configured branches.
- **Corporate:** the CV2-01 repro end to end (set Phone → Save → clear Phone → Save → refresh), and the admin edit-company sheet re-seeding on reopen.
- **Invitations:** the emailed link round trip (nobody has watched a real message arrive and resolve); the admin All filter and Re-invite on a revoked row; the post-accept auto-login cookie hand-off.
- **Platform:** re-run the CORS curl after the admin redeploys — expect the admin origin, not `*`, on `/`, `/login` and `/favicon.ico`.

---

**Detail pointers:**
- v3 register: `reports/retest-2026-09-30-v3/BUGS.md`
- Release draft: `reports/retest-2026-09-30-v3/RELEASE-READINESS.md`
- Evidence: `evidence/retest-2026-09-30-v3/`
