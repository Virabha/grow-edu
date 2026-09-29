# Grotutor — Release readiness (retest 2026-09-29)

**Verdict: NOT READY** for a production learning-path release.

## Executive summary
Cross-role workflows (instructor review loop, payment approve → enroll, CMS → live site, publish) largely work. The **core learner experience is still broken** for video, PDF, audio, coding, and assignment lesson types on scaffold batches. Quiz grading UI misleads on true/false. Corporate console is largely unfinished and has High severity session/settings bugs.

## Must-fix before calling learning ready
1. Media CDN / players (video, audio, PDFs)
2. Coding + assignment lesson renderers (and execution service)
3. TRUE_FALSE answer-key display vs grader
4. Progress “Mark complete” persistence
5. Pricing state machine (Free vs Paid ₹0.00)
6. Corporate company linkage + settings Save 403 + 2FA wrong-code logout
7. Admin roles list (Add admin blocked)

## Nice-to-have before polish release
- Full quiz question-type bank in samples
- Payment Reject notes validation; search by email
- Notification deep links; Approve with comment
- Hide “coming soon” CTAs or ship the features
- CSP headers; tighten admin ACAO

## What already looks solid
- Notes / Q&A panels, resume-at-last-lesson, prev/next
- Instructor Send for review checklist gating
- Manual payment approve → enrollment unlock
- CMS live reflection of landing badge
- Parallel multi-role browser sessions for QA

## Cleanup after this QA
- Unpublish or delete `SECQA-2026-09-29-review-probe` (now Live / Free)
- Leave other SECQA drafts as needed for regression
