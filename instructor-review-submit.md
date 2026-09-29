# Instructor retest: course submit for review, uploads, assignments, coding ACL (2026-09-29)

- Env: https://admin.grotutor.com (prod), instructor role
- Logged in as: instructor1@grotutor.com (Anita Iyengar, "Senior Software Engineer · 10+ years teaching")
- Session: still logged in (did not log out)
- Evidence: `/workspace/grotutor-qa/evidence/retest-2026-09-29/instructor/`
- Data: synthetic only. No payments made and no production content deleted. The only thing I deleted was a throwaway curriculum section I had made myself during testing.

## TL;DR
| Item | Result |
|---|---|
| Course submitted for admin review | **PASS**: `SECQA-2026-09-29-review-probe` (id `25d909b8-0753-4cda-b5cc-c42bf167a6a7`) shows **Review = In review** in /instructor/courses (32) |
| B-019 Bunny upload (thumbnail, description attachment, lesson attachment) | **FIXED** (uploads work; CDN returns 200 application/pdf, see raw/instructor-cdn-check.txt). Some UX problems remain, listed below |
| B-018 assignment create | **PARTIAL**: creating from the course curriculum works (13). **Standalone "New assignment" drawer on /instructor/assignments still returns HTTP 400**, even with valid input, and shows no UI error (25) |
| B-010 coding ACL | **PARTIAL**: the list now shows only my own problems (20). Opening another instructor's problem by direct URL `/admin/coding/57f138b3-…/edit` still loads its edit UI (21) |

## Phase 0: Login
The fields were already filled. I clicked **Sign in** and landed on `/instructor/dashboard` (01). No credentials were typed and no screenshots of the password field were taken.

## Phase 1: Course create and submit for review
Button labels, in order:
- Courses → **Create course** → create dialog (an empty title is blocked, 02)
- Editor stepper: **Basic info → More info → Curriculum → Publish**, with **Back / Continue** footer and "Edits save as you type."
- Publish step → Review section → **Send for review** (14) → toast "Sent for review", badge **In review**, banner "This course is locked while it is under review. Withdraw the submission to keep editing." (15)
- While in review: **Withdraw submission** (16). I tested it, then re-sent the course. **Final state: In review.**
- There is no "Publish" button for instructors. Pricing is "Set by an admin."

Wrong paths I tried:
1. Jumped straight to Publish with an incomplete course. The checklist listed 5 missing items and **Send for review** was blocked (04). The checklist links jump to the relevant step (for example "Basic info" goes to the thumbnail).
2. Uploaded a `.txt` as the thumbnail. **It was accepted** and showed a broken preview (05, BUG). Clicking Cancel in the crop dialog kept the broken file. Replace → Apply crop with a valid PNG worked (06, 07) and persisted after reload.
3. Category: after choosing only a top-level category, "Saved just now" appeared, but the category **did not persist** until a subcategory (Academics → ICSE) was also chosen. The checklist also didn't count it correctly (09).
4. Assignment item, empty submit: blocked by validation. Pass marks 150 > max 100 gave the raw toast `passMarks cannot be greater than maxMarks` (12). Fixed to 40/100 and the item was created and linked (13).
5. Section delete showed a proper confirm dialog.

Final content: thumbnail 1280x720 PNG, category Academics/ICSE, description with a PDF attachment, 1 outcome, 1 section containing a Document lesson (PDF) and an Assignment lesson.

## Phase 1 step 8: Retests
### B-019 upload: FIXED (with UX issues)
- Thumbnail, description attachment and lesson attachment all upload (07, 08, 10, 11). The CDN URL returns 200 `application/pdf` (599 bytes).
- UX: the lesson attachment shows the raw storage path (`<uuid>/1790683381989-ud4vdhf.pdf`) instead of the original filename (10).
- Missing type validation: a `.txt` file was accepted as the thumbnail (05).

### B-018 assignment create: PARTIAL
- In-course path (Curriculum → + → Assignment): **works** (13).
- Standalone path (/instructor/assignments → **New assignment** drawer → **Create assignment**): **fails every time with HTTP 400** from `POST https://api.grotutor.com/assignments` (5 console errors). Inputs tried:
  - empty: client-side required validation (23)
  - due date "next friday": raw toast `DueAt must be a valid ISO 8601 date string` (24)
  - valid ISO due date `2026-09-01T18:30:00.000Z`, course SECQA-2026-09-28-course-probe-1, Written answer and File upload, max 10 / pass 5: **silent 400, no toast, drawer stays open** (25)
  - no due date: 400
  - Note: that ISO date is already in the past, but the other attempts also failed. I didn't inspect the request body. Dev should check the drawer payload against the curriculum path (the drawer probably sends an extra or mis-typed field).
- The assignments list shows **Due = "Invalid Date"** for the assignment created from the curriculum (22, 26).

### B-010 coding ACL: PARTIAL
- /instructor → Coding questions (routes to `/admin/coding`): the list now shows only my own problems (20).
- Direct URL to another instructor's problem `/admin/coding/57f138b3-7432-436b-8e81-353d5752419c/edit` still renders the edit UI (21). The UI-level ACL is incomplete. Whether a save would go through server-side was **not tested** (I didn't want to modify someone else's content). Error text also exposes internal infra/env details.

## Phase 2: UI sweep
| Page | Notes |
|---|---|
| Dashboard (01, 19) | **BUG**: "Total students 0" while a batch card shows "11 students" |
| Courses (17, 18, 32) | Search + "Any delivery" filter work. A no-match search shows a misleading empty state (reads like "no courses yet" rather than "no results for X") (18). The separate **Status = DRAFT** and **Review = In review** columns are confusing |
| Classes (30) | "No live batches assigned", which conflicts with the dashboard's 11-student batch (probably a recorded batch; the copy should explain this) |
| Coding questions (20, 21) | See B-010 |
| Assignments (22–26) | Search + "All types" filter present. "Invalid Date" in Due column. Footer uses monospace "1 assignments" (pluralisation bug). Standalone create gives 400 |
| Profile (31) | Tabs: Profile / Integrations / Security. Email is read-only. No avatar set, bio empty |

## Bugs (new or confirmed)
1. **[High] B-018 still open** for the standalone assignment drawer: silent HTTP 400 with no user-facing error (25).
2. **[High] B-010 partial**: another instructor's coding problem edit UI still loads via direct URL (21).
3. **[Med] Pricing flips Free → Paid ₹0.00** after Send for review / Withdraw (14 vs 15, 16).
4. **[Med] Non-image (.txt) accepted as the course thumbnail** (05).
5. **[Med] Category doesn't persist without a subcategory**, even though it shows "Saved just now" (09).
6. **[Med] Assignment Due shows "Invalid Date"** (22, 26).
7. **[Med] Dashboard total students (0) vs batch (11)** don't match (19).
8. **[Low] Raw field names/validator text in toasts**: `passMarks cannot be greater than maxMarks`, `DueAt must be a valid ISO 8601 date string` (12, 24).
9. **[Low] Lesson attachment shows the storage path** instead of the filename (10).
10. **[Low] Withdraw submission has no confirmation** (16).
11. **[Low] "1 assignments"** pluralisation (26). The Publish checklist showed stale validation messages after fields were filled.

## PM suggestions
- Due date: use a date-time picker (not free text) and block past dates with a friendly message.
- Show server validation errors inline next to the field, in human wording ("Pass mark can't exceed maximum marks").
- Category: make the subcategory clearly required (asterisk, disabled Save), or allow a top-level-only category.
- Thumbnail: accept only image MIME types, and show size/aspect guidance (1280x720) before upload.
- Show the original filename for attachments, with size and a download icon.
- Merge Status + Review into one lifecycle badge (Draft → In review → Changes requested → Published).
- Add a confirm step and a reason field to Withdraw, and show "submitted on / by" in the review block.
- Keep pricing read-only and stable for instructors. Never change it as a side effect of review actions.
- Courses empty search state: "No courses match 'X'" plus a Clear search button.
- Dashboard: define "Total students" (unique enrolled across batches) and keep it consistent with batch cards. Classes page: explain why recorded batches aren't listed.
- Coding questions nav points to `/admin/coding`. Give instructors their own `/instructor/coding` route with server-side ownership checks.

## Screenshot index
01-dashboard · 02-create-empty-title · 03-editor-basic-info · 04-publish-checklist-5-missing · 05-BUG-txt-thumbnail · 06-crop · 07-thumbnail-ok · 08-B019-desc-attachment · 09-category-not-counted · 10-B019-doc-lesson-rawpath · 10a-item-types · 11-B019-lesson-attachment · 12-pass-gt-max-raw-error · 13-B018-in-course-created · 14-send-for-review · 15-in-review-pricing-flipped · 16-withdrawn-no-confirm · 17-courses-in-review · 18-search-empty-state · 19-dashboard-students · 20-B010-list-scoped · 21-B010-direct-url · 22-invalid-date · 23-new-assignment-empty · 24-due-date-iso-error · 25-B018-standalone-400 · 26-assignments-list · 30-classes-empty · 31-profile · 32-final-courses-list-in-review
