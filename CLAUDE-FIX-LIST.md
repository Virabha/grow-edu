# Grotutor — Open bugs for Claude to fix

**Updated:** 2026-09-30 ~15:35 IST  
**Source:** Retest v2 (`reports/retest-2026-09-29-v2/BUGS.md`) + invitations deep-dive  
**Owner QA:** Authorized Web QA & Security  
**Sites:** `https://admin.grotutor.com`, `https://grotutor.com`, `https://api.grotutor.com`  
**Synthetic prefix:** `SECQA-2026-09-29-v2-`

Use this file as the fix backlog. Prefer IDs below in PRs/commits. Do **not** treat historical v1 tables in `reports/BUGS.md` as current.

---

## User-verified fixed (do not re-open unless regress)

| ID | Area | Notes |
|---|---|---|
| **R-L-05** | Learner video | **FIXED (user check 2026-09-30)** — video player working. Prior QA: unavailable / no `<video>`; treat as resolved pending next full retest. |
| NEW-5 | Video report | Only retest if video path still shows fake “Report issue” success with no network call. |

---

## P0 / High — fix first (release blockers)

### 1. R-L-06 / B-014 — PDF resources / viewer unavailable
- **Area:** Learner `/learn`, Resources, CDN assets
- **Symptom:** Reading pack / cheat sheet: no PDF viewer or download; Resources empty; CDN PDF URLs return **404**.
- **Expected:** Enrolled PDF lessons open in-app (or download); Resources lists linked files; CDN URLs resolve.
- **Likely fix:** Verify lesson → resource → Bunny/CDN URL pipeline; fix upload/publish path so PDFs land on CDN; empty Resources UI when API returns files.
- **Evidence:** `evidence/retest-2026-09-29-v2/` (`lp-08`), `learner-learning-path.md`

### 2. NEW-1 — Written assignment always rejected
- **Area:** Learner assignment submit (Written type)
- **Symptom:** Valid written answer → **400** `Link submission requires a linkUrl`. URL submission works and can auto-complete.
- **Root cause (QA):** Written answers are sent as **LINK** submission type without `linkUrl`.
- **Expected:** Written type posts as text/body field; Link type requires URL; Upload uses file.
- **Fix:** Map UI mode → correct payload (`text` / `linkUrl` / file); server validates by type, not always requiring `linkUrl`.
- **Evidence:** `lp-21`, `learner-learning-path.md`

### 3. NEW-2 — Lesson Summary crashes `/learn`
- **Area:** Learner `/learn` Summary panel
- **Symptom:** Opening Summary → white/crash: `TypeError: Cannot read properties of undefined (reading 'length')` (Cloud + Hybrid).
- **Expected:** Summary renders quiz/attempt history; missing data shows empty state, never crashes the page.
- **Fix:** Null-safe arrays before `.length`; guard skip/attempt DTOs.
- **Evidence:** `lp-28`

### 4. B-008 — Admin Roles list blank (blocks New admin)
- **Area:** Admin `/admin/admin-roles`, New admin Role dropdown
- **Symptom:** “No roles yet”; admins Role = “—”; New admin Role combobox empty → cannot create admin.
- **Expected:** Seed/default roles (e.g. Super admin / Admin); Role dropdown populated; Add admin works.
- **Fix:** Ensure roles API returns seeded roles; hydrate New admin options; empty-state CTA if truly empty.
- **Evidence:** admin-sweep 01–03; invitations-deep New admin screenshots

### 5. B-016 — Online payments unconfigured / misleading
- **Area:** Admin payments / Settings / checkout
- **Symptom:** Razorpay **Test Mode**, empty Key ID; no “checkout unavailable” warning; Settings copy says PhonePe while gateway offers Stripe.
- **Expected:** If keys missing: disable online checkout + clear learner/admin warning; align provider labels with configured gateway.
- **Fix:** Config validation; soft-block checkout; fix Settings copy vs live gateway.
- **Evidence:** admin-sweep 04

### 6. INV-1 — “Invite by email” broken end-to-end
- **Area:** Admin Commerce → Manual enrolment
- **Symptom:** UI labels new email **Invite by email**, then `POST /batches/{id}/enrollments` with `{"emails":[…]}` → **400** `{"message":"No valid users to enroll"}`. No invite/user row created. Existing users enroll OK.
- **Root cause:** Invite UI is presentation-only over existing-user enrolment. No `/api/invitations*` (404).
- **Expected:** Unknown valid email → pending invitation (or invite+enrol mode) + email/queue + per-email status; known user → enrol/idempotent.
- **Suggested fix:**
  1. Explicit invitation API **or** documented invite mode on enrollments.
  2. Pending invite by batch + normalized email; return 201/202 with per-email results.
  3. Client + server email validation; structured `already_enrolled` / `invited` / `invalid`.
  4. Default role Learner for this UI.
- **Evidence:** `reports/retest-2026-09-29-v2/invitations-deep.md` (full repro + payloads)

---

## P1 / Medium — fix next

| ID | Area | What to fix |
|---|---|---|
| **NEW-3** | Coding | Starter template `solve(a,b)` mismatches stdin/stdout judge — align starter with judge IO. |
| **NEW-4** | Coding | Accepted Submit does not complete coding lesson; no Mark complete — auto-complete or enable Mark complete after Accepted. |
| **NEW-6 / R-L-08** | Quiz | Mid-attempt reload resumes timer but **loses selected answers**; landing hides in-progress — persist answers client+server. |
| **NEW-A1** | Admin pricing | Clear Price / enter `0` silently flips Paid → Free and hides Price — keep Paid + validation or confirm Free switch. |
| **NEW-A2** | Admin pricing | Negative price `-5` no inline error — block with visible validation. |
| **NEW-A4** | Course lifecycle | History says published while public URL 404; unpublish not audited — fix status sync + audit. |
| **NEW-A5** | Settings | Platform Commission accepts `150%` — min/max clamp + disable invalid Save. |
| **NEW-I1** | Instructor thumbnail | “All changes saved” but lost on reload unless Continue — persist on save, not only Continue. |
| **NOTIF-1 / RS-2** | Instructor notifications | Href is `course-edit:<uuid>` (external-protocol prompt); badge sticky until Mark all read — use real `/instructor/...` routes; clear badge on open/resubmit. |
| **RS-1** | Review workflow | After Changes requested, instructor can resubmit with **zero edits** — require substantive change or warn. |
| **RS-3** | Editor autosave | Lesson-drawer autosave hits rate limit; silent loss on last character — debounce, retry, surface error. |
| **CV2-01** | Corporate settings | Optional Phone/Address cannot be cleared (empty omitted from PUT) — send null/empty to clear. |
| **INV-3** | New admin | Email `type="text"` no format validation — validate client+server (blocked end-to-end until B-008). |
| **INV-6** | Product gap | No invitation lifecycle (list, pending, resend, revoke, accept/set-password). Build with INV-1. |
| **C-04** | Corporate | 0 contracts → Add Users disabled — seed/docs; empty-state CTA for contracts. |
| **C-05** | Corporate search | Wildcard `%_` search sends no request when users empty — escape LIKE; exercise once users exist. |
| **PRICE-1** | Admin pricing | Original Free↔Paid ₹0 flicker largely gone; keep NEW-A1/A2 fixed. |
| **REVIEW-1 / NEW-A11** | Course review | Approved page still exposes Publish now / Schedule oddly — tighten post-approve actions. |

---

## P2 / Low (selected — batch if time)

| ID | Notes |
|---|---|
| NEW-7..NEW-16 | Invalid lesson spinner; `\u2026` placeholders; raw DTO errors; empty Run; Runtime vs Syntax label; Submissions separator; duplicate “No attempts remaining”; mark-complete on missing PDF; audio duration mismatch; quiz submit without unanswered confirm |
| NEW-A3, A6–A14 | Compare-at &lt; Price; preview refresh; untrimmed search; pluralisation; Google Meet deep link; reviewer author actions; B-016 copy; a11y Badge names; New role toast covers button |
| NEW-I2–I4 | Silent `.txt` rejection; misleading empty states; validation errors don’t clear on type |
| RS-4..RS-6 | Feedback only on Publish; contradictory checklist copy; stale badge after resubmit |
| CV2-02..06 | Bare 404; generic tab title; dashboard CTA vs gated state; nil `organizationId`; Security tab not in URL |
| INV-2, INV-4, INV-5 | Existing email offered as ADD NEW; disabled Add user tooltip unreachable; Corporate Add Users no tooltip |
| **B-009** | Admin `Access-Control-Allow-Origin: *` — tighten CORS |
| B-005 | `/admin` on learner host 404 (likely intentional) |
| B-H8 / B-12 | Batch hub no link to `/learn`; “Scaffold lesson…” copy |
| R-008 | Admin Add user still stub/disabled |

---

## Already fixed in v2 (regression-check only)

R-L-01 TF key, R-L-03 coding UI, B-013 coding exec, R-L-04 assignment UI (URL path), R-L-07 audio, R-L-02 mark-complete (docs/quiz; coding = NEW-4), R-L-09/10/11 quiz chrome, R-019 payment reject notes, R-011 CMS preview, CMS badge smoke, B-019 thumbnail reject `.txt`, B-018 assignments, B-010 coding ownership, instructor submit checklist, C-01/C-02/C-03, corporate staff-URL deny **4/4**, anon B-001/002/004/006/007 (+ learner CSP).

---

## Suggested Claude fix order

1. **NEW-1** (payload type) — small, high learner impact  
2. **NEW-2** (null-safe Summary) — crash  
3. **R-L-06 / B-014** (PDF/CDN) — learning path blocker  
4. **B-008** (roles seed) — unlocks New admin / INV-3  
5. **INV-1 + INV-6** (real invitations) — product gap  
6. **B-016** (gateway config UX)  
7. Mediums: **NEW-4**, **NEW-6**, **NOTIF-1**, **RS-1**, **RS-3**, **CV2-01**, **NEW-A1/A2**, **NEW-I1**  
8. Lows + **B-009** CORS as hardening  

---

## Acceptance notes for QA retest after fixes

- Wrong path first, then success (empty, invalid email, duplicate enrol, written vs URL assignment, Summary with empty history).  
- PDF: open viewer + Resources non-empty + CDN 200.  
- Invite: new email → pending invite row (Users or Invitations) + no 400; existing email enrol/idempotent.  
- Roles: New admin Role dropdown has ≥1 option; create admin succeeds.  
- Video: smoke player (user already confirmed working).  
- Do not delete production users; use `SECQA-*` synthetics.

**Detail pointers:**  
- Full register: `reports/retest-2026-09-29-v2/BUGS.md`  
- Invite API deep-dive: `reports/retest-2026-09-29-v2/invitations-deep.md`  
- Evidence: `evidence/retest-2026-09-29-v2/`
