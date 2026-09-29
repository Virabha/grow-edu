# Instructor resubmit → admin approve retest (2026-09-29)

- Env: https://admin.grotutor.com (prod) + https://grotutor.com
- Course: `SECQA-2026-09-29-review-probe` (id `25d909b8-0753-4cda-b5cc-c42bf167a6a7`, synthetic)
- Sessions: instructor Anita (separate Chrome window, profile `grotutor-profiles/instructor`, driven by desktop clicks), admin Arun (managed Chrome tab 1), learner RS (managed Chrome tab 0). **All three are still signed in. Nothing was logged out.**
- Evidence: `/workspace/grotutor-qa/evidence/retest-2026-09-29/instructor-resubmit/` (01–21)
- Data: synthetic only. No payments made, nothing deleted, course **not published**.

## TL;DR
| Step | Result |
|---|---|
| Instructor sees the Changes requested feedback | **PASS**. The course list Review column shows "Changes requested". The Publish step shows "What the reviewer asked for: SECQA review: please add learning outcomes clarity (list 3-5 concrete outcomes on the More info step) and a short intro lesson summary…" (03, 04) |
| Send is blocked while the course is incomplete | **PASS**. I cleared the only outcome: an inline error appeared and **Send for review was disabled** with "1 thing still needed" (05, 06) |
| Edit + resubmit | **PASS**. Added 3 outcomes (with SECQA notes), which persisted after reload (07, 08). **Send for review** → toast "Sent for review", badge "In review", "Locked while under review" (10, 11) |
| Back in the admin queue | **PASS**. /admin/courses/review lists it as "In review · Sent by Anita Iyengar · Waiting less than an hour" (12). The admin view shows the updated outcomes |
| Admin approve | **PASS**. Toast "Course approved", Review = Approved, "Publish now" CTA offered (16). The queue is now empty. All courses shows **Approved / Not published / Draft** (17) |
| Instructor side after approve | Badge went 1 → 2 with "…has been approved" (18). Courses list shows Review = Approved (20) |
| Learner tab | Still signed in as **RS** (21). The public URL `grotutor.com/courses/secqa-2026-09-29-review-probe` shows "Course not found", so the course is not publicly visible. I did no further learner testing |

**Not done on purpose:** I did not click **Publish now** and did not use **Withdraw**. Publishing would list a "safe to reject" test course in the prod catalogue, and it currently shows pricing as **Paid ₹0.00** (see bug 1). PM/owner should decide whether to publish.

Also: I only fixed the learning outcomes. The "short intro lesson summary" part of the feedback was not addressed (I kept the edit minimal as asked), and admin still approved.

## Flow / labels
Instructor: Courses → **Open** → stepper *Basic info / More info / Curriculum / Publish* → Publish → Review block (badge + checklist + **Send for review** + red "What the reviewer asked for" box).
Admin: Learning → Courses → **Approve courses** (/admin/courses/review), tabs *Everything / Assigned to me* → **Review it** → read-only stepper + sticky footer **Request changes** / **Approve**.

Wrong paths:
1. Instructor, outcome cleared → Send disabled; checklist deep-link "More info" works (06). The **stepper still showed More info ✓** (bug 6).
2. Admin, "Assigned to me" → "Nothing is routed to you" (ok).
3. Admin, Request changes with an empty note → "Send back for changes" disabled (14). Cancelled.
4. Approve has **no optional note field**. It fires immediately with no confirm step, so I could not add the note "SECQA approved after resubmit".

## Bugs
1. **[Med] Pricing Free → Paid ₹0.00 flip (still reproduces, now also on approve).** Before resend the instructor saw Free (09). After Send for review the instructor saw **Paid 0.00 INR** (10). The admin review page at that moment showed **Free** (15). Right after **Approve** the admin page showed **Paid, Price 0.00, INR** (16). Either review actions are writing the price, or the UIs read different fields. Publishing now risks a "Paid ₹0" listing.
2. **[Med] Notification deep links go to the admin route.** Instructor notifications link to `/admin/courses/<id>/edit`. Clicking one as an instructor **redirects to /instructor/dashboard**, not the course (19). It should go to `/instructor/courses/<id>/edit`.
3. **[Low] Clicking a notification doesn't mark it read.** The badge stayed at 2 after clicking (19).
4. **[Low] Editor header badge says "Draft" in every state** (Changes requested, In review, Approved) on both the instructor and admin editors (04, 10, 16). Only the Review block shows the real state.
5. **[Low] Approve has no confirm and no note.** The reviewer can't leave approval comments, and a mis-click approves instantly.
6. **[Low] Stepper shows More info ✓ while it fails validation** (06).
7. **[Low] The admin review page shows a "Withdraw submission" button** in the Publish step (15). That's an author action and is confusing for a reviewer (I didn't click it). The thumbnail Replace/Remove buttons are also enabled while every other field is disabled (snapshot only).
8. **[Low] The admin review page subtitle says "Edits save as you type."** on a read-only view.
9. **[Low] Instructor Courses list is stale.** It showed "In review" after approval until I reloaded or navigated.
10. **[Low] `/admin/courses?search=…` URL param ignored.** The list showed all 34 courses (17).
11. **[Low] Public course 404 returns HTTP 200** ("Course not found" soft-404).
12. **[Low] The request-changes placeholder looks like real text** (dark grey sample sentence) (14).

## PM suggestions
- One lifecycle badge everywhere (Draft → In review → Changes requested → Approved → Published), including the editor header.
- Keep the reviewer feedback visible after resubmit (as history: "Previous feedback / your response"). Let the author tick each point or reply, and show the admin a **diff of what changed since the last review**.
- Resubmit could require a short "What I changed" note, so the admin doesn't re-read the whole course.
- Approve: add an optional note and a confirm step. Offer "Approve & publish" vs "Approve only" explicitly, and show the pricing/visibility summary in the confirm (would catch the ₹0 paid issue).
- Queue card: show "Resubmission #2" and the time since the first submission.
- Notifications: role-aware deep links, mark read on click, and a "View feedback" action that lands on the Publish step.
- Show a "Not visible to learners until published" hint on Approved-but-unpublished courses for both instructor and admin.

## Screenshot index
01-instructor-dashboard-badge1 · 02-notification-changes-requested · 03-courses-list-changes-requested · 04-publish-reviewer-feedback-visible · 05-wrongpath-outcome-cleared-inline-error · 06-wrongpath-send-blocked-incomplete-stepper-still-checked · 07-edit-3-outcomes-saved · 08-outcomes-persisted-after-reload · 09-before-resend-free-pricing · 10-resent-toast-in-review-pricing-flipped-paid0 · 11-instructor-courses-in-review · 12-admin-review-queue-back · 13-admin-review-detail-moreinfo · 14-wrongpath-request-changes-empty-disabled · 15-admin-publish-step-free-withdraw-visible · 16-admin-approved-toast-publish-now-pricing-flipped · 17-admin-all-courses-approved-not-published · 18-instructor-notification-approved-links-admin-route · 19-BUG-notification-click-lands-dashboard-badge-still-2 · 20-instructor-courses-approved · 21-learner-tab-still-RS
