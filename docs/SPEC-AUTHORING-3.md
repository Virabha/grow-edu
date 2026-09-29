# SPEC-AUTHORING-3 — Publishing, review and certificates

**Phase 3 of 4.** Pricing and visibility, certificate attachment, review mode, one approval gate, notifications.

Binding constraints: `ENGINEERING-DECISIONS.md`. Depends on: `SPEC-AUTHORING-1`, `SPEC-AUTHORING-2`.

---

## Problem Statement

Two review systems exist and they compete. A lesson can be individually submitted, approved and rejected through one workflow. A whole course can be submitted, approved, have changes requested and be published through a different one, with its own event log and its own comment thread. Both are live. Neither knows about the other, so a course can be approved while three of its lessons are not, and nobody is told which state is authoritative.

The review itself happens on a bespoke page that predates most of what a course now contains. It cannot show learning outcomes, requirements, FAQ, promotional video, coding exercises, assignments or drip rules, because it was written before any of them existed. An admin approving a course is approving a summary that omits most of it.

The whole loop is silent. An instructor submits a course and nothing tells the admin. An admin requests changes and nothing tells the instructor — the notes sit in a field nobody is notified about. Courses wait in the queue for days because waiting is invisible.

Certificates are a finished subsystem: designs, a template gallery, a preview component, a renderer, and a column on the batch to hold the chosen design. Nothing in the approval flow asks anyone to use it. A course can be published, completed by fifty learners, and only then reveal that no certificate was ever attached.

Pricing is a set of raw fields with no notion of a free course. Visibility offers public or corporate-only and nothing between. Scheduled publishing is implemented server-side and exposed nowhere.

## Solution

Course-level review becomes the single gate. An instructor submits the course as a whole; an admin reviews the whole thing and either approves it or returns it with notes. Per-lesson status becomes a derived consequence of that decision rather than a parallel workflow.

The admin reviews inside **the same wizard the instructor authored in**, in a read-only review mode, with a comment pin on any section or item and a completeness checklist of what is missing. There is no second component to build or keep in sync.

Approval is where the commercial decisions are made and where the certificate is attached, with a live preview rendered from sample learner data. Publishing can happen immediately or at a scheduled time. Every transition notifies the person waiting on it.

## User Stories

1. As an instructor, I want to submit my whole course for review in one action, so that I am not tracking which individual lessons I have submitted.
2. As an instructor, I want to be told what is missing before I can submit, so that I fix it rather than being rejected for it.
3. As an instructor, I want the missing items linked to where I fix them, so that I am not hunting across four steps.
4. As an instructor, I want my course locked while it is under review, so that I do not change it out from under the reviewer.
5. As an instructor, I want to withdraw a submission, so that I can fix something I spotted after submitting.
6. As an admin, I want a queue of courses awaiting review, so that nothing waits unnoticed.
7. As an admin, I want to see how long each course has been waiting, so that I can work oldest-first.
8. As an admin, I want to review a course in the same wizard the instructor used, so that I see exactly what they built.
9. As an admin, I want every field read-only during review, so that I cannot accidentally edit instead of comment.
10. As an admin, I want to leave a comment on a specific field, section or item, so that my feedback is unambiguous.
11. As an admin, I want a completeness checklist, so that I do not have to remember what a publishable course requires.
12. As an admin, I want to play the videos and open the documents during review, so that I am reviewing content rather than metadata.
13. As an admin, I want to see the quiz questions and their correct answers, so that I can check the assessment is sound.
14. As an admin, I want to see coding problems with their test cases, so that I can check the exercise works.
15. As an admin, I want to approve a course, so that it becomes publishable.
16. As an admin, I want to request changes with notes, so that the instructor knows what to fix.
17. As an admin, I want my previous comments visible on re-review, so that I can check they were addressed.
18. As an admin, I want to resolve a comment once addressed, so that the thread reflects what is still outstanding.
19. As an instructor, I want to see the review notes and comments on my course, so that I know exactly what to change.
20. As an instructor, I want my course editable again after changes are requested, so that I can act on the feedback.
21. As an instructor, I want to resubmit after making changes, so that the loop closes.
22. As an admin, I want lessons to become ready when I approve the course, so that I am not approving forty things individually.
23. As an admin, I want to set the price, so that commercial decisions stay with me.
24. As an admin, I want to mark a course free, so that I can run introductory and marketing courses.
25. As an admin, I want a compare-at price, so that a discount is visible to learners.
26. As an admin, I want to choose the currency, so that pricing works outside one market.
27. As an instructor, I want pricing shown read-only, so that I understand the commercial position without being able to change it.
28. As an admin, I want to make a course public, so that it appears in the catalogue.
29. As an admin, I want to restrict a course to corporate accounts, so that bespoke content is not publicly listed.
30. As an admin, I want an unlisted option, so that I can share a course by direct link without listing it.
31. As an admin, I want a course I create to default to free, so that I am not forced to price something before I have decided.
32. As an admin, I want to declare whether a course awards a certificate, so that short courses are not forced to issue one.
33. As an admin, I want to pick a certificate template from those already built, so that I am not designing one during approval.
34. As an admin, I want to preview the chosen certificate with sample learner data, so that I can see what a learner will actually receive.
35. As an admin, I want approval blocked when a course claims a certificate but has no template, so that nobody discovers this after learners complete.
36. As an admin, I want to change the template later, so that a rebrand does not require republishing.
37. As an instructor, I want to see which certificate my course awards, so that I can tell learners.
38. As an admin, I want to assign one or more instructors to a course, so that co-taught courses are represented properly.
39. As an admin, I want to set an instructor's role on the course, so that lead and assisting instructors are distinguished.
40. As an admin, I want to remove an instructor, so that I can correct an assignment.
41. As an admin, I want to publish immediately, so that a finished course goes live without ceremony.
42. As an admin, I want to schedule publication, so that a launch happens at a planned time without me being present.
43. As an admin, I want to cancel a scheduled publication, so that a delay does not become a launch.
44. As an admin, I want to unpublish a course, so that I can pull something that turns out to be wrong.
45. As an admin, I want to be notified when a course is submitted, so that the queue does not depend on me checking it.
46. As an instructor, I want to be notified when my course is approved, so that I know it is done.
47. As an instructor, I want to be notified when changes are requested, and to receive the notes, so that I can act without logging in to discover it.
48. As an instructor, I want these notifications by email as well as in-app, so that I find out while I am not using the admin app.
49. As an admin, I want the review queue badge to show how many courses are waiting, so that the count is visible without navigating.
50. As a learner, I want a published course to show its outcomes, requirements, audience and FAQ, so that I can decide whether to enrol.
51. As a learner, I want to see whether a course awards a certificate before enrolling, so that it can factor into my decision.

## Implementation Decisions

### One review gate

- **Course-level review is the only gate.** An instructor submits the course; an admin approves it or returns it with notes. The existing course review routes — submit, withdraw, decision, publish — remain the interface.
- **Per-lesson status becomes derived.** Approving the course transitions its lessons to ready. The per-lesson approval routes are retired from the authoring path. They are not deleted blindly: any consumer of the per-lesson queue is found first, and the instructor submissions view is repointed at course-level state.
- Review state remains draft, pending review, changes requested, approved. The existing review event log records every transition, and the existing comment table — which already anchors to a section or an item — carries review comments.
- Submission is gated by the **strict publish schema** introduced conceptually in Phase 1: required fields present, at least one outcome, at least one section with at least one item, a thumbnail, a category, and every item complete for its type. Failure returns a structured list of what is missing rather than a single message, so the interface can link each entry to where it is fixed.

### Review mode

- The admin reviews in the **same wizard component**, parameterised by capability, in a read-only review mode. This is the single-component requirement applied to review, and it is why no separate review page is built.
- Review mode renders every field and every item type read-only, with media playable and documents openable, quiz answers and coding test cases visible, a comment affordance on each field, section and item, and a persistent completeness checklist.
- Decision controls are fixed to the foot of the wizard so they are reachable from any step.
- The existing bespoke review page is superseded and removed once review mode covers it.

### Pricing, visibility, certificates, instructors

- **Pricing** — price, compare-at price, currency, and a free toggle that sets price to zero and the payment gateway to the free path. Admin-only, read-only for instructors.
- **Visibility** — public, corporate-only, and **unlisted**, whose enum value was added in Phase 1. Unlisted excludes a course from catalogue listings and search while leaving it retrievable by direct slug.
- A batch created by an admin **defaults to free** until a price is entered.
- **Certificates** — a boolean on the batch declares whether the course awards one. When true, a template must be selected before approval succeeds; the decision route rejects approval otherwise with a reason naming the missing template. The existing design id column, gallery and preview components are reused; the preview renders through the existing certificate renderer with sample learner data.
- **Instructor assignment** lives in the Publish step, admin-only, using the existing batch instructor routes and their existing role values.
- **Scheduled publishing** reuses the existing publish-at route. A scheduled publication is a job driven by name through the job queue, consistent with the standing rule that background work is never triggered by resolving a service.

### Notifications

Three values are added to the notification type enum: course submitted, course approved, course changes requested. Submitted notifies platform admins; the other two notify the assigned instructors and carry the reviewer's notes. Delivery is in-app and email through the existing notification and email modules. Doubt notifications already exist and are unchanged here.

### Constraints carried from the ADR

- Every new or modified route carries an explicit authorisation stance; the authorisation surface test fails the build otherwise.
- A course an actor may not see returns **404, not 403** — including the review queue, which must not reveal the existence of courses outside the actor's scope.
- Time is injected. Scheduled publication is driven by the injected clock in tests, never the system clock.
- No foreign keys; text ids; explicit indexes on new filterable columns.
- No comments in new code; the ban on `any`, `as unknown as`, `@ts-ignore`, undescribed `@ts-expect-error` and non-null assertions applies.

## Testing Decisions

**A good test asserts externally observable behaviour only** — status codes, response bodies and their consequences. It does not name services, methods or queries. This phase changes state machines and removes a competing workflow, which is exactly the situation where internally-coupled tests get rewritten alongside the code they were meant to guard.

**One seam: HTTP, against a booted application and a real ephemeral Postgres schema.** No frontend test infrastructure; client behaviour is verified by its server-observable consequences.

Prior art to extend rather than duplicate: the course review workflow, course approval end-to-end, approval queue, admin permissions and catalogue integration specs. Notification delivery follows the existing pattern of stubbing the provider at the network boundary and asserting on what was handed to it.

New and revised coverage:

- **Submission gating** — an incomplete course is refused with a structured list naming each missing requirement; a complete one is accepted and moves to pending review.
- **State machine** — every legal transition succeeds and every illegal one is refused: submitting an already-pending course, approving a draft, publishing an unapproved course, editing a pending-review course, withdrawing after approval.
- **Derived lesson status** — approving a course transitions its lessons to ready in one operation, including lessons added after submission.
- **Comments** — comments anchor to a field, a section and an item; they survive resubmission; resolving and reopening behave; an instructor can read them and cannot author admin comments.
- **Certificate gate** — approval is refused when the course claims a certificate and has no template, with a reason; approval succeeds once a template is set; approval succeeds when the course claims no certificate; the template can be changed after publication without changing review state.
- **Pricing and visibility** — the free toggle produces a zero price and the free gateway; an unlisted course is absent from catalogue listings and search but retrievable by slug; a corporate-only course is invisible to a public learner; an instructor is refused on pricing and visibility fields.
- **Scheduled publishing** — a course scheduled for a future time is not in the catalogue before that time and is after, driven by the injected clock and by running the job by name through the queue; cancelling prevents publication.
- **Notifications** — submission notifies admins; approval and changes-requested notify assigned instructors and carry the notes; nobody outside the course is notified.
- **Authorisation** — the review queue excludes out-of-scope courses entirely rather than returning 403; an instructor cannot approve, publish, price or assign; no route is stance-less.

## Out of Scope

- Live sessions, meeting providers, recording and the doubt loop — `SPEC-AUTHORING-4`.
- Multi-step or multi-reviewer approval chains. One admin decision is final.
- Reviewer assignment and workload balancing. The batch reviewer table exists and is untouched.
- Coupon codes, scheduled price changes, regional pricing and revenue share. These are payments features, not authoring.
- Certificate template design. Templates are selected here, never authored.
- Automatic certificate issuance on completion. That path exists and is unchanged.
- Versioning or diffing a course between review rounds.
- Bulk approval of multiple courses.
- Frontend test infrastructure of any kind.

## Further Notes

- Retiring the per-lesson approval path is the highest-risk change in this phase, because it is live and something may depend on it. Find every consumer — the admin approval queue, the instructor submissions view, any scheduled job, and any notification — before removing the routes. Leaving both systems running is worse than either.
- The completeness checklist and the submission gate must be driven by **one** definition of publishable. Two definitions will drift, and the failure mode is a checklist that says the course is ready while the server refuses it.
- The certificate preview renders through the existing PDF renderer. Rendering a preview must not issue or persist a certificate.
- Notification enum values are additive and safe, but any exhaustive handling of notification types must be extended.
- Standing invariant, relevant when approving AI-assisted content: AI never commits a mark, a certificate or a passed milestone. A human commits. Approval is that human act.
