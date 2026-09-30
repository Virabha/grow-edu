# Grotutor — Open bugs for Claude to fix (after retest v3 so far)

**Updated:** 2026-09-30 ~21:15 IST  
**Source:** Retest v3 slices (`reports/retest-2026-09-30-v3/`) + ID continuity from `CLAUDE-FIX-LIST.md`  
**Owner QA:** Authorized Web QA & Security  
**Sites:** `https://admin.grotutor.com`, `https://grotutor.com`, `https://api.grotutor.com`  
**Synthetic prefix:** `SECQA-2026-09-30-v3-`

This file lists **only remaining open** items after v3 slices completed so far. Do **not** re-open items marked Fixed below unless they regress. Retest v3 complete. Verdict NOT READY.

Full register: `reports/retest-2026-09-30-v3/BUGS.md`

---

## Fixed in v3 — do not re-open unless regress

| ID | Area | Notes |
|---|---|---|
| **R-L-05** | Learner video | PASS — player plays |
| **NEW-2** | Summary panel | PASS — panel removed; no crash |
| **B-008** | Admin roles | PASS — roles listed; New admin Role dropdown populated |
| **INV-1** | Invite by email | PASS — Invited + PENDING persists |
| **INV-3** | Email validation | PASS — invalid/empty blocked |
| **B-016** (High reinterpret) | Payment upload-approve | PASS — MANUAL_QR upload → proof visible → approve → unlock. Settings Razorpay Test Mode copy remains Medium/Low caveat only. |
| **NEW-4** | Coding complete | **PARTIAL** — first Accepted looked complete; isolation recheck still showed Mark complete — remains OPEN |
| **NEW-A1 / NEW-A2** | Admin pricing | PASS — 0 and -5 rejected with messages |
| **NEW-I1** | Instructor thumbnail | PASS — persists after save/reload |
| **RS-1** | Zero-edit resubmit | PASS — “Send it back unchanged?” warning |
| **C-01** | Corporate 2FA wrong code | PASS |
| Corporate staff-URL deny | Corporate | PASS — staff URLs → `/corporate/dashboard` |
| **C-04** empty-state | Corporate | PASS — clear empty state + Request contract CTA (Add Users still needs a contract to exercise further) |

---

## P0 / High — fix first (release blockers)

### 1. R-L-06 / B-014 — PDF resources / viewer unavailable
- **Area:** Learner `/learn`, document lessons, Resources
- **v3 symptom:** Resources lists PDFs, but opening shows **“This document is no longer available”** / **“This file is no longer available”**. No viewer, open, or download. DSA Reading pack + Cloud Cheat sheet both fail.
- **Expected:** Enrolled PDF lessons open in-app or download; linked files usable.
- **Likely fix:** Lesson → resource → CDN/storage URL pipeline; restore assets or repair references for published document lessons.
- **Evidence:** `reports/retest-2026-09-30-v3/learner-high-smoke.md`, `evidence/retest-2026-09-30-v3/` (`r-l-06-pdf-broken*.png`)

### 2. NEW-1 — Written assignment mode missing (URL-only)
- **Area:** Learner assignment submit
- **v3 symptom:** UI exposes only **URL submission**. No written-text/multiline mode. Empty URL submit correctly toasts; valid URL submits and persists Completed. Written path cannot be tested because the control is absent.
- **Expected:** Written type available with text/body payload; Link type requires URL; modes map to correct API fields.
- **Fix:** Restore written mode in UI + correct payload mapping (do not send written as LINK without `linkUrl`).
- **Evidence:** `learner-high-smoke.md`, `new-1-empty-submit-toast.png`, `new-1-url-success-persistence.png`

---

## P1 / Medium — still open

| ID | Area | What to fix |
|---|---|---|
| **NOTIF-1 / RS-2** | Instructor notifications | Badge shows unread, but notification center does not open; `/instructor/notifications` 404/redirect; links unverifiable. Use real instructor routes; clear badge on open. |
| **CV2-01** | Corporate settings | Phone/Address cannot be cleared — fields repopulate before Save; PUT must send null/empty to clear. |
| **NEW-6 / R-L-08** | Quiz | Mid-reload persistence **PASS** on retest; keep regression coverage. |
| **C-05** | Corporate search | **Blocked** — no users without contract. Escape LIKE wildcards; retest once users exist. |
| **NEW-3** | Coding starter | Reset-to-starter still mismatches stdin/stdout judge (Wrong Answer); align starter with judge IO. |
| **NEW-4** | Coding complete persistence | After Accepted, lesson later still shows Mark complete — ensure progress Completes and persists across refresh. |
| **B-009** | Admin CORS | `Access-Control-Allow-Origin: *` on admin host — tighten. |
| **B-016 copy** | Payment settings | Razorpay still Active + Test Mode; Stripe fields / PhonePe-UPI copy misleading while MANUAL_QR is the production path — align settings UI/copy with upload-approve. |
| **INV-6** | Invitation lifecycle | Pending invite works; still need accept / set-password / resend / revoke / expiry product surface as designed. |

---

## P2 / Low (continuity — not re-swept unless noted)

Prior Lows from v2 register remain open until exercised: NEW-7..NEW-16, NEW-A3/A6–A14, NEW-I2–I4, RS-4..RS-6, CV2-02..06, INV-2/INV-4/INV-5, B-H8/B-12, R-008, etc. See `reports/retest-2026-09-29-v2/BUGS.md` for detail. Only re-open if they regress on a focused check.

---

## Suggested Claude fix order

1. **R-L-06 / B-014** (PDF/CDN) — learning-path blocker  
2. **NEW-1** (restore written mode + payload) — learner blocker  
3. **NOTIF-1** (real notification routes)  
4. **CV2-01** (clear optional fields)  
5. **NEW-3** (starter ↔ judge IO)  
6. **B-016 settings copy** + **B-009** CORS hardening  
7. Unblock QA for **NEW-6** (attempt reset) and **C-05** (seed contract/users)  
8. **INV-6** lifecycle if product still requires it  

---

## Acceptance notes for QA after fixes

- Wrong path first, then success.  
- PDF: open viewer **or** download; no “no longer available”.  
- Written assignment: mode visible; empty blocked; valid text submits and persists (URL mode may remain).  
- Notifications: open center; links navigate in-app; badge clears appropriately.  
- Corporate: clearing Phone/Address persists after Save + refresh.  
- Do not delete production users; use `SECQA-*` synthetics.  
- Isolation A/B still pending on QA side — coordinate before calling release Ready.

**Detail pointers:**  
- v3 register: `reports/retest-2026-09-30-v3/BUGS.md`  
- Release draft: `reports/retest-2026-09-30-v3/RELEASE-READINESS.md`  
- Evidence: `evidence/retest-2026-09-30-v3/`
