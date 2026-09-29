# Learner playthrough: Live Cloud & Terraform Workshop Batch (retest 2026-09-29)
Learner: Rohan Sharma ("RS"), stayed signed in the whole time, no role switch, no payment.
Evidence: /workspace/grotutor-qa/evidence/retest-2026-09-29/learner/

## Enrollments
- Live Cloud & Terraform Workshop Batch: enrolled (dashboard, then /batches/24f6d80e-...)
- Live Interview Prep — DSA Batch: enrolled (only used to check for more quiz question types)
- Hybrid System Design Intensive: missing from My batches. Orders page shows **payment under review** (pending), so it matches what we expected. (Invoice shows GST 0 and "Total paid" while still under review; see 02.)

## Content coverage (wrong path first, then happy path)
| Item | Result |
|---|---|
| Video (Core concept video) | "Video not found". No player, so play/pause/seek could not be tested. |
| Reading pack PDF | CDN 404 (curl and UI). Lesson just says "open from Resources panel". |
| Audio summary | Shows "Video not found" (wrong media wording, no audio player). |
| Live class | No Join button (class is in the future). Mark complete shows before the class starts. The toast says complete but progress stays the same. |
| Text lesson | Shows raw markdown. Mark complete **persisted** (1/10). This is the only completion that stuck. |
| Checkpoint quiz (Cloud) | Attempt 1 empty = 0/2. Attempt 2 wrong Q1 + True = 1/2 "Passed". Attempt 3 correct = 2/2. The 4th start is blocked by the server ("Maximum attempts reached") but the UI still shows Start. |
| Checkpoint quiz (DSA) | Attempt 1 wrong + False = 0/2 (shows "Your answer False · Correct False" but graded wrong). Attempt 2 correct + True = 2/2 (shows "Correct: False"). |
| Coding warm-up | **"Lesson type not supported"**. No editor, run or submit, so empty, wrong and correct code could not be tested. Mark complete does not persist. |
| Capstone assignment | **"Lesson type not supported"**. No upload or submit. |
| Cheat sheet PDF | CDN 404. Mark complete toast shows, but it did not persist after reload. |
| Notes panel | Works. Good empty state, Save is disabled when empty, save/edit work. |
| Q&A panel | Good empty state, Post is disabled when empty (did not post). |
| Summary panel | Blank. GET /ai/lessons/{id}/summary returns 404 and there is no empty or error state. |

## Quiz question-type matrix
Both enrolled quizzes (Cloud + DSA; dashboard "Open tests: 2") contain ONLY:
- MCQ_SINGLE (radio): controls present; empty, wrong and correct paths all tested.
- TRUE_FALSE: controls present (prior B-015 missing-controls bug is FIXED); wrong and correct tested. The answer key display is wrong (see B-1).
NOT PRESENT in any enrolled quiz, so they could not be exercised: MCQ_MULTI (checkbox), fill-in-the-blank, short answer, numeric, matching, ordering, code question. Logged as coverage gap G-1.


## Bugs (severity)
- B-1 HIGH: The TRUE_FALSE answer key display is wrong. Solutions always say "Correct: False", but the grader scores True as correct. With "Your answer False · Correct False" it still counts as Wrong (DSA attempt 1). Seen in both quizzes. (17, 30, 32)
- B-2 HIGH: Mark complete does not persist for live, coding, document (cheat sheet) and audio lessons. The "Marked as complete" toast shows, but progress stays at 1/10 after reload. Only the text lesson persisted. (11, 24)
- B-3 HIGH: Coding warm-up shows "Lesson type not supported". No editor, run or submit (same as B-013). (22)
- B-4 HIGH: Capstone assignment shows "Lesson type not supported". No way to submit. (23)
- B-5 HIGH: Video lesson says "Video not found". No player. (06)
- B-6 HIGH: Reading pack and Cheat sheet PDFs return 404 on the CDN. (04)
- B-7 MED: Audio lesson shows "Video not found" with no audio player (wrong copy and broken media). (09)
- B-8 MED: Passing the quiz does not mark the Checkpoint quiz lesson done (Practice & Assessment 0/2 after 100%). (21)
- B-9 MED: The server enforces max attempts (3), but the quiz page still shows "Ready to start? / Start attempt". The only feedback is a toast. There is no attempt counter or history. (19)
- B-10 MED: The solutions view highlights the learner's pick in red even when it is correct. The correct option is never shown in green. (18, 31)
- B-11 MED: The Summary panel is blank (AI summary API 404) with no empty or error state. (25)
- B-12 LOW: Text lesson renders raw markdown. (07)
- B-13 LOW: Dashboard "Open tests: 2 available to attempt" still counts the Cloud quiz after max attempts are used up. (28)
- B-14 LOW: The batch stat card says "AVG SCORE 100%", but the attempts were 0%, 50% and 100%. It shows best or latest, not the average. (20)
- B-15 LOW: 1/2 (50%) is labelled "Passed" and the pass mark is never shown. (16)
- B-16 LOW: Quiz "Back to batch" goes to the batch dashboard, not back to the lesson in /learn, so the learning flow breaks. 
- B-17 LOW: Hybrid invoice says "Total paid" while payment is still under review. (02)
- B-18 LOW (a11y/tooling): The accessibility snapshot often lagged behind the DOM (user menu and modals were missing). Worth checking ARIA live regions and menus.

## PM suggestions (priority, why)
- P0: Hide or label unsupported lesson types (coding, assignment) before learners open them. Better still, ship the code runner and assignment upload. These are core outcomes of a workshop, and a dead end hurts trust.
- P0: Fix the TF answer key and show a clear green "correct answer" next to a red "your answer". Wrong feedback teaches the wrong thing.
- P0: Only show the "Marked as complete" toast after the server confirms it saved, and update the sidebar checkmark straight away. A false success toast is worse than none.
- P0: Handle missing media (video, PDF, audio) with a proper error state: "This file is unavailable, we have notified your instructor", plus a Report issue button and a way to skip to the next lesson.
- P1: Quiz landing page: show the attempts used out of 3, your best score, the pass mark, and a history list. Disable Start with the reason when attempts are used up. Add a "Retake" button on the result page when attempts remain.
- P1: Sync quiz completion into /learn progress, and make "Back" from a quiz return to the lesson it was launched from.
- P1: Consider hiding solutions until the last attempt is used (or making it configurable). Showing answers after attempt 1 makes attempts 2 and 3 meaningless.
- P1: Live class lesson: before start, show a countdown and "Add to calendar", and hide or disable Mark complete. At start time, show a big "Join" CTA on the lesson and on the batch "Today" card (right now it only has a "Hosted meeting" chip).
- P1: Show friendly question-type names ("Single choice", "True / False") instead of the raw enums MCQ_SINGLE and TRUE_FALSE.
- P1: Add more quiz types (multi-select, fill-in-the-blank, short answer, matching) and put at least one sample of each in the scaffold quizzes so QA and learners get real coverage.
- P2: Summary panel: add an empty state ("Summary not generated yet") or hide the tab when there is no summary.
- P2: Render markdown in text lessons, and replace the "Scaffold lesson — replace with full content tomorrow" placeholder copy before learners see it.
- P2: Rename the "AVG SCORE" card to "Best score" or compute a real average, and add a tooltip.
- P2: Leaderboard shows the full name. Offer an initials-only or opt-out privacy setting.
- P2: Orders: show "Awaiting verification" instead of "Total paid" until payment is approved, with an expected review time and a support link.
- Keep: Notes and Q&A empty states, disabled Save/Post on empty input, resume-at-last-lesson, the prev/next header, and the curriculum section counters are all good.

## Screenshots
- 01-user-menu.png
- 02-hybrid-invoice-under-review-gst0-total-paid.png
- 03-batch-resources-tab.webp
- 04-reading-pack-cdn-404.webp
- 05-batch-today-live-class-no-join.webp
- 06-video-not-found.webp
- 07-text-lesson-raw-markdown.webp
- 08-mark-complete-progress-1of10.webp
- 09-audio-says-video-not-found.webp
- 10-live-class-lesson-mark-complete-before-start.webp
- 11-live-class-toast-complete-but-progress-unchanged.webp
- 12-quiz-true-false-controls-present.webp
- 13-quiz-empty-submit-0of2.webp
- 14-quiz-solutions-leak-no-retake-button.webp
- 15-quiz-attempt2-wrong-selected.webp
- 16-quiz-attempt2-1of2-passed.webp
- 17-quiz-q2-true-graded-correct-but-key-says-false.webp
- 18-quiz-attempt3-2of2-correct-option-shown-red.webp
- 19-quiz-max-attempts-toast-but-start-button-still-shown.webp
- 20-batch-after-quiz-avg-score-100.webp
- 21-learn-resume-quiz-passed-but-0of2-done.webp
- 22-coding-warmup-lesson-type-not-supported.webp
- 23-assignment-lesson-type-not-supported.webp
- 24-cheatsheet-marked-complete-toast-progress-still-1of10.webp
- 25-summary-panel-blank-api-404.webp
- 26-notes-saved-good.webp
- 27-qa-empty-state-good.webp
- 28-dashboard-open-tests-2-incl-maxed-quiz.webp
- 29-dsa-quiz-same-2-types-raw-enum-labels.webp
- 30-dsa-quiz-TF-your-false-correct-false-graded-wrong.webp
- 31-dsa-quiz-attempt2-2of2-passed.webp
- 32-dsa-quiz-TF-your-true-correct-false-graded-right-leaderboard.webp
