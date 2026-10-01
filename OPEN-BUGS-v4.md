# Grotutor — Open bugs only (v4 retest)

**Updated:** 2026-10-01 (UTC+5:30)  
**Verdict:** NOT READY  
**Sites:** admin.grotutor.com, grotutor.com, api.grotutor.com  

This file lists **only unresolved items that need a fix**. Cleared bugs are omitted.

---

## P0 / High

### 1. R-L-06 / B-014 — PDF / document lessons unavailable for learners
- **Area:** Learner `/learn`, document lessons, Resources
- **Symptom:** Enrolled Hybrid, DSA, and Cloud PDF lessons open to **“This document/file is no longer available.”** Resources tabs often show **No resources yet**.
- **Expected:** Enrolled PDF lessons open in-app or download; linked assets usable.
- **Note:** Admin can upload/replace PDFs on a reopened probe curriculum; **learner consumption** of existing published batch PDFs still fails.
- **Evidence:** `reports/retest-2026-10-01-v4/learner-highs.md`, `evidence/retest-2026-10-01-v4/learner-a/pdf-*.png`

### 2. SEC-1 — Unauthenticated `GET /batches` catalogue exposure
- **Area:** `https://api.grotutor.com/batches`
- **Symptom:** Unauthenticated `GET` returns **200** with **16** batches including `batchId`, prices, descriptions (~30KB). Unchanged from v3.
- **Expected:** Require auth, or intentional public catalogue with documented minimized fields + regression tests.
- **Evidence:** `reports/retest-2026-10-01-v4/api-idor-probes.md`, `evidence/retest-2026-10-01-v4/api/`

---

## P1 / Medium

### 3. NEW-MIME-1 — Staff document upload accepts non-PDF
- **Area:** Admin curriculum document / PDF lesson replace
- **Symptom:** Uploading `.txt` (wrong MIME) is **accepted and persisted** as a document path.
- **Expected:** Reject non-PDF (allowlist MIME / extension) with a clear error.
- **Evidence:** `reports/retest-2026-10-01-v4/staff-pdf-edges.md`, `evidence/retest-2026-10-01-v4/admin/staff-pdf-wrong-mime-accepted-gap-v5.png`

### 4. INV-6 (partial) — No invite URL / copy-link
- **Area:** Admin invitations / manual enrolment
- **Symptom:** Resend / Revoke / expiry work, but there is **no invite URL or Copy-link** control for claim handoff.
- **Expected:** Staff can copy a claim link (or equivalent handoff) when product needs email-less invite acceptance.
- **Evidence:** `reports/retest-2026-10-01-v4/remaining-edges.md`

---

## Suggested fix order

1. R-L-06 — learner PDF / CDN / storage pipeline  
2. SEC-1 — `/batches` authz / minimization  
3. NEW-MIME-1 — MIME allowlist on document upload  
4. INV-6 — copy-link if product needs email-less claim  
