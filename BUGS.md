# Grotutor LMS — Full bug register (retest 2026-09-29)

Updated: 2026-09-29 ~19:15 IST

**Release verdict: NOT READY**

Evidence root: `/workspace/grotutor-qa/reports/retest-2026-09-29/` and `evidence/retest-2026-09-29/`

---

## Cross-role flows exercised

| Flow | Result |
|------|--------|
| Instructor submit → admin Request changes (feedback) → resubmit → Approve → Publish | PASS (pricing flicker noted) |
| Admin approve payment → learner Hybrid unlocked | PASS |
| CMS badge edit → live site → revert | PASS |
| Parallel sessions (learner+admin tabs; instructor+corporate profiles) | PASS |

---

## Blockers / High

| ID | Area | Title | Status |
|----|------|-------|--------|
| R-L-05 | Learner | Video lesson “Video not found” | Open |
| R-L-06 / B-014 | Learner | Batch PDFs 404 on CDN | Open |
| R-L-07 | Learner | Audio shows “Video not found” | Open |
| R-L-03 | Learner | Coding lesson “Lesson type not supported” | Open |
| R-L-04 | Learner | Assignment lesson “Lesson type not supported” | Open |
| R-L-01 | Learner | TRUE_FALSE key display inverted vs grader | Open |
| R-L-02 | Learner | Mark complete toast but progress often not persisted | Open |
| B-013 | Coding | Execution service not configured (env/path leak) | Open |
| B-016 | Payments | Online gateway not configured (manual QR + admin approve works) | Open |
| B-008 | Admin | Roles list blank — blocks Add admin | Open |
| C-01 | Corporate | Wrong 2FA setup code logs user out (no in-place error) | Open |
| C-02 | Corporate | Company settings Save → 403 Forbidden, silent UI | Open |
| C-03 | Corporate | Corporate user linked to missing company (404s; admin Companies empty) | Open |
| PRICE-1 | Admin/Instr | Pricing Free ↔ Paid ₹0.00 flicker on review/publish | Open |

---

## Medium

| ID | Title | Status |
|----|-------|--------|
| R-L-08..11 | Quiz progress / max-attempts UI / solutions red / blank summary | Open |
| B-018 | Standalone New assignment still silent HTTP 400 (in-course OK) | Partial |
| B-010 | Coding list scoped; direct URL to foreign problem still loads edit UI | Partial |
| R-008 / C-04 | Add user/company/corporate Add Users “coming soon”; Enrollments empty | Open |
| R-019 | Payment Reject enabled with empty Notes | Open |
| R-011 | CMS preview iframe refused (XFO) | Open |
| C-05 | Search LIKE wildcards `%_` not escaped | Open |
| NOTIF-1 | Instructor notification links wrong; badge sticky | Open |
| REVIEW-1 | Admin review shows author Withdraw; Approve no note/confirm | Open |

---

## Fixed since prior pass

| ID | Notes |
|----|-------|
| B-001, B-002, B-004 | pricing / contact / favicon 200 |
| B-006 | categories API 400 gone |
| B-007 | become-teacher CMS 200 |
| B-015 | TRUE_FALSE controls present |
| B-019 | Bunny uploads work (thumbnail .txt still accepted — new issue) |
| B-003 | Learner headers substantially hardened (CSP still absent) |

---

## Low / Info / Gaps

- Raw markdown text lessons; AVG SCORE = best; 50% labelled Passed; quiz Back breaks learn flow
- Hybrid invoice “Total paid” while under review (fixed after approve for that order)
- G-1: no fill-blank / multi-select / short-answer / matching in sample quizzes
- B-005 `/admin` on learner host 404 (likely intentional)
- B-009 Admin `Access-Control-Allow-Origin: *`
- Corporate: pending deny checks for `/admin/dashboard` and `/instructor/dashboard` (session dropped by C-01)
- SECQA published test course is live — unpublish/delete after QA

---

## Role reports

- `learner-playthrough.md`, `learner-hybrid-after-approve.md`
- `instructor-review-submit.md`, `instructor-resubmit-admin-approve.md`
- `admin-review-payments.md`, `learning-path-admin.md`, `publish-secqa.md`
- `corporate-sweep.md`
- `anon-headers.md`

## Corporate authz deny (2026-09-29)
| URL as CORPORATE_ADMIN | Result |
|------------------------|--------|
| /admin/dashboard | PASS — redirect → /corporate/dashboard |
| /instructor/dashboard | PASS — redirect → /corporate/dashboard |
| /admin/users | PASS — redirect → /corporate/dashboard |
| /instructor/courses | PASS — redirect → /corporate/dashboard |

Note: silent redirect (no Access denied message). API deny not tested.
Report: reports/retest-2026-09-29/corporate-authz-deny.md
