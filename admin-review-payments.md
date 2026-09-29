# Admin retest: course review, payment approval, CMS check (2026-09-29)

Admin: Arun (admin.grotutor.com). The session is still signed in and was left on /admin/dashboard.
Evidence: `/workspace/grotutor-qa/evidence/retest-2026-09-29/admin/` (00–19 PNGs)

## Phase 0: Login
- Clicked **Sign in** on the credentials that were already filled in. Landed on `/admin/dashboard` with the greeting "Hello, Arun." (00)
- Dashboard before any actions: 31 users, 16 batches, 11 enrolments, revenue ₹0.

## Phase 1: Course review (SECQA-2026-09-29-review-probe, by Anita Iyengar)
- Queue `/admin/courses/review`: one card with the "In review" badge, "Sent by Anita Iyengar", "Can review: Any admin", and a **Review it** button. (01)
- The **Assigned to me** tab showed "Nothing is routed to you", which is expected because the card is routed to any admin.
- Detail page `/admin/courses/review/25d909b8-0753-4cda-b5cc-c42bf167a6a7`: a read-only 4-step wizard (Basic info / More info / Curriculum / Publish). The sticky footer has two buttons: **Request changes** and **Approve**. (02, 04)
- There is no bulk selection, so you can't approve or reject with nothing selected. Decisions are made on one course at a time.

**Wrong paths tried:**

| Step | Result |
|---|---|
| Request changes → leave the note empty | Dialog titled "What needs changing?" appears. **Send back for changes** stays disabled. (03) PASS |
| Whitespace-only note | Button stays disabled. PASS |
| Single character "x" | Button becomes enabled. There is no minimum length (see PM suggestions). |
| Cancel | Dialog closes and the status doesn't change. The typed draft "x" is still there when you reopen the dialog (minor). |
| Esc key | Dialog closes. PASS |

**Real action:**
- Clicked **Request changes**, entered the note "SECQA review: please add learning outcomes clarity (list 3-5 concrete outcomes on the More info step) and a short intro lesson summary. Synthetic QA feedback - 2026-09-29.", then clicked **Send back for changes**. (05)
- A "Changes requested" toast appeared and the Review badge changed to **Changes requested**.
- A red box headed "What the reviewer asked for" shows the note. This persists after a reload. (06, 07)
- Request changes and Approve are now disabled, with the message "This course is not waiting for a decision."
- The review queue is now empty ("Nothing is waiting for review").
- **I did not approve.** Once changes are requested, Approve is disabled. Anita needs to click **Send for review** again from the instructor side before an admin can approve. Next step for the parent: instructor Anita reads the feedback and resubmits, then an admin approves.

## Phase 2: Payment dc46cb08 (learner1 / Hybrid System Design Intensive)
- List `/admin/payments`: dc46cb08 ₹14,999 MANUAL_QR **Awaiting review** 9/29, and edcfbed2 ₹5,499 MANUAL_QR **Pending** 9/28. (08)
- Filter checks:

| Filter | Result |
|---|---|
| Status = Completed (before approval) | 0 rows |
| Status = Awaiting review + search "dc46cb08" | 1 row |
| Search "learner1" | 0 rows (search only matches payment or transaction IDs) |

- Detail drawer (09): Payment ID dc46cb08-4041-4d2f-8c0e-fd602f6f9349, UTR ending …5344, payer Rohan Sharma / learner1@example.com, batch Hybrid System Design Intensive, a proof image, and a timeline (Created 10:07:18 AM, Proof uploaded 10:58:57 AM). Buttons: **Reject** / **Approve**.
- Wrong path: **Reject** opens "Reject this payment?" with a required Notes* field. Its **Reject** button is enabled even while Notes is empty. (10) I did not click it, to avoid actually rejecting the payment. I clicked **Cancel** and the status stayed Awaiting review.
- Real action: **Approve** opens "Approve and enrol the learner?" with an optional Notes field. (11) I entered "SECQA 2026-09-29: UTR matches proof; approved for retest." and clicked **Approve**.
- Result:
  - The drawer closed. The Awaiting-review filter now shows 0 rows. (12)
  - Under the Completed filter, dc46cb08 shows **COMPLETED**. Its timeline has "Reviewed 9/29/2026, 12:23:02 PM" and the review notes. (13, 14)
- Dashboard after approval: enrolments 11 → **12**, revenue ₹0 → **₹15.0K**, "1 transactions". (19)
- **edcfbed2 was not touched** and is still Pending.

## Phase 3: CMS check (Landing page → Hero → Showcase slides)
- Original Slide 1 Badge: **"Industry ready professional learning"**. It was visible on grotutor.com. (15, 16)
- Other current values:
  - Slide 2 badge: "Engineering entrance preparation"
  - Slide 3 badge: "Medical entrance training"
  - Hero "Headline" field: "testing" (looks like leftover test data. The live hero uses the slides, so it isn't visible there.)
- Reversible edit:
  1. Changed the badge to "SECQA Industry ready professional learning" and clicked **Save slides**. The toast said "Hero slides saved". (17)
  2. Opened grotutor.com in a second tab. The badge "SECQA Industry ready professional learning" appeared on slide 1. (18)
  3. Reverted the badge to exactly "Industry ready professional learning" and clicked **Save slides** again.
  4. After reloading the admin page, the field holds the original text. The live site DOM also shows the original text without "SECQA".
  5. The second tab didn't affect the admin session. I closed it afterwards.

## Bugs
1. **[Med] Pricing flips in the UI after Request changes.** Before the action, Pricing showed Free (checked). Right after "Send back for changes", it showed **Paid with Price 0.00 / INR** (06). A reload shows Free again (07). This looks like stale or default form state after the mutation. If the author edits while that state is showing, the course could be saved as "Paid ₹0".
2. **[Med] Author-only controls show in the admin review view.** The Publish step shows **Withdraw submission** while the course is in review (04), and **Send for review** after changes are requested (07). Both buttons are enabled for the admin reviewer. I didn't click them. Either the admin can act on the author's behalf, or the buttons will fail. Either way it's confusing, and it could let an admin resubmit and approve their own feedback loop.
3. **[Low-Med] Status mismatch.** The wizard header badge says **Draft**, while the Review section and queue say "In review" or "Changes requested".
4. **[Low] Misleading copy.** The header says "Edits save as you type." but every field is disabled for the reviewer. The thumbnail **Replace/Remove** buttons also look enabled on the read-only page.
5. **[Med] Payment reject: the Reject button is enabled with empty required Notes.** I couldn't confirm whether the server blocks it because I deliberately didn't submit. The client should disable the button until Notes has text, as the course feedback dialog does.
6. **[Low] Payments empty state is wrong when filters are on.** It shows "No payments yet – Transactions appear here once learners purchase courses" even when the result is only filtered out.
7. **[Low] Pluralisation.** "1 payments" in the payments footer, and "1 transactions" on the dashboard revenue trend.
8. **[Low] CMS preview iframe is broken.** It shows "grotutor.com refused to connect". The console reports X-Frame-Options: sameorigin on grotutor.com, so the live preview never renders (15).
9. **[Low] Live homepage shows a raw section title "Promo banners"** above the banner carousel (16), which looks like placeholder CMS text. Hero "Headline" = "testing" is also leftover test data.
10. **[Info] No success toast was seen after payment approval.** The drawer just closed, so the only confirmation is that the row disappears from the filtered list. (It may have been too brief to catch.)

## PM suggestions
- Course feedback: set a minimum length (for example 20 characters). Consider checklist chips (Outcomes, Curriculum, Media, Pricing) plus inline, per-section comments. Clear the draft on Cancel, or label it clearly as a saved draft.
- Allow **Approve with comments** (non-blocking feedback). Right now the only feedback path blocks approval and makes the author resubmit.
- Hide author actions (Withdraw / Send for review) from the reviewer view, or label them "Act on behalf of author" with an audit trail.
- Show review history (who requested changes, when, and each round) on the course and in the queue. Add filters such as "Changes requested / awaiting author".
- Payments list: add Learner and Course columns and let search match email or name. Put filters in the URL so views can be shared. Show "Reviewed by <admin>" in the timeline. Show a success toast with an Undo or "View enrolment" link after approve.
- Payment reject: disable Reject until Notes is filled. Offer preset reasons (UTR mismatch, amount mismatch, unreadable proof).
- CMS: allow framing grotutor.com from admin.grotutor.com (CSP frame-ancestors) so the preview works. Also add a draft/publish step so edits aren't live the moment you save.
