# SPEC-AUTHORING-2 — Curriculum

**Phase 2 of 4.** Section-wise curriculum authoring: nine item types, quiz builder, coding attachment, drip rules.

Binding constraints: `ENGINEERING-DECISIONS.md`. Depends on: `SPEC-AUTHORING-1`.

---

## Problem Statement

The curriculum step is a single large component that treats every lesson roughly the same. An instructor building a real course cannot express what they actually teach with it.

Coding exercises are unreachable. The lesson type enum in the database includes a coding type, and a complete coding system exists — problems, per-language starter code and reference solutions, test cases, editorials, and a dedicated execution service — but the type is missing from the frontend's own union, so no instructor can ever select it. An entire subsystem is built, deployed and invisible.

Quizzes offer three question types: single-answer multiple choice, multi-answer multiple choice, and numerical. There is no true/false, no short answer, no fill-in-the-blank. Question stems and explanations are plain text, so a question cannot contain a code sample, a formula or a diagram — which rules out most technical assessment.

Video upload lives in its own wizard step, divorced from the lesson it belongs to. An instructor adds a lesson in one step and then hunts for it in another to attach the video. Nothing asks for the fields a given type actually needs: selecting a document type does not prompt for a document, and selecting a live session does not prompt for a link.

Assignments exist as a backend module with no route into the curriculum. Downloadable resources exist as a table with no per-item surface. Drip rules — unlock on a date, or a number of days after each learner enrols — are fully implemented server-side and exposed in no interface at all. Three finished features are dark.

## Solution

The curriculum becomes a two-panel workspace. On the left, sections and their items as a reorderable tree that stays visible at all times. On the right, an editor for the selected item that asks only for what that item type needs — a video upload for a video, a file for a document, a question builder for a quiz, a problem picker for a coding exercise, a provider and schedule for a live session.

Adding an item asks for its type first, and the form follows from that choice. Every item, whatever its type, carries a title, an optional rich description, an optional free-preview flag, optional downloadable attachments, and optional drip rules.

Quizzes gain three further question types, all automatically gradeable, and question stems and explanations become rich text. Coding exercises attach from the existing problem bank, with a full authoring surface available inline for creating a new one without leaving the course.

## User Stories

1. As an instructor, I want to organise my course into named sections, so that learners can see its structure at a glance.
2. As an instructor, I want to reorder sections by dragging, so that restructuring does not mean deleting and recreating.
3. As an instructor, I want to reorder items within a section, so that I can fix sequencing as the course takes shape.
4. As an instructor, I want to move an item between sections, so that reorganising does not lose the item's content.
5. As an instructor, I want reordering to save immediately, so that I am not left wondering whether a drag registered.
6. As an instructor, I want to collapse sections I am not working on, so that a large course stays navigable.
7. As an instructor, I want the curriculum tree to stay visible while I edit an item, so that I never lose my place.
8. As an instructor, I want to choose an item's type when I add it, so that the form asks me only for what that type needs.
9. As an instructor, I want to see at a glance which type each item is, so that I can scan the curriculum's shape.
10. As an instructor, I want to see which items are incomplete, so that I know what remains before I can submit.
11. As an instructor, I want to duplicate an item, so that building a series of similar exercises is not repetitive.
12. As an instructor, I want to delete an item with confirmation, so that I do not destroy work with a misclick.
13. As an instructor, I want to upload a video to a video item directly, so that I am not hunting through a separate step.
14. As an instructor, I want to see upload and encoding progress, so that I know whether to wait or carry on.
15. As an instructor, I want to keep editing other fields while a video encodes, so that a slow upload does not block me.
16. As an instructor, I want to be told when encoding fails, so that I can re-upload rather than discovering it after publication.
17. As an instructor, I want to write an article item in rich text, so that written lessons are as well-presented as the course description.
18. As an instructor, I want to embed code samples in an article, so that programming content is readable.
19. As an instructor, I want to place a question inside an article, so that learners check their understanding as they read.
20. As an instructor, I want to upload a PDF or slide deck as a document item, so that reference material sits in the right place in the sequence.
21. As an instructor, I want to upload audio, so that I can offer podcast-style or listening content.
22. As an instructor, I want to attach downloadable files to any item, so that learners get slides, datasets and starter files alongside the content.
23. As an instructor, I want to mark specific items as free preview, so that prospective learners can sample the course before buying.
24. As a prospective learner, I want to watch the free preview items without enrolling, so that I can judge quality before paying.
25. As an instructor, I want to set an item to unlock on a fixed date, so that a cohort moves through the material together.
26. As an instructor, I want to set an item to unlock a number of days after each learner enrols, so that a self-paced course still paces itself.
27. As a learner, I want locked items shown with their unlock time rather than hidden, so that I know what is coming.
28. As an instructor, I want to build a quiz item with multiple questions, so that assessment lives in the curriculum rather than a separate tool.
29. As an instructor, I want single-answer multiple choice questions, so that I can test recall unambiguously.
30. As an instructor, I want multi-answer multiple choice questions, so that I can test more nuanced understanding.
31. As an instructor, I want to decide whether multi-answer questions award partial credit, so that grading matches my intent.
32. As an instructor, I want true/false questions, so that I can write quick checks without inventing distractors.
33. As an instructor, I want numerical questions with a tolerance, so that a calculated answer is not marked wrong for rounding.
34. As an instructor, I want short-answer questions matched exactly or by pattern, so that I can accept several phrasings of a correct answer.
35. As an instructor, I want fill-in-the-blank questions with several gaps, so that I can test terminology in context.
36. As an instructor, I want rich text in question stems, so that I can include code, formulae and images in what I ask.
37. As an instructor, I want rich text in answer explanations, so that the explanation teaches rather than merely stating the answer.
38. As an instructor, I want to set marks per question, so that harder questions weigh more.
39. As an instructor, I want to reorder questions, so that a quiz builds in difficulty.
40. As a learner, I want my quiz graded immediately, so that I learn from it while it is fresh.
41. As a learner, I want to see the explanation after answering, so that a wrong answer teaches me something.
42. As an instructor, I want to attach a coding exercise from the existing problem bank, so that I reuse problems across courses instead of rewriting them.
43. As an instructor, I want to search and filter the problem bank, so that I can find the right problem in a large bank.
44. As an instructor, I want to preview a problem before attaching it, so that I attach the one I meant.
45. As an instructor, I want to create a new coding problem without leaving the course, so that authoring does not scatter my attention.
46. As an instructor, I want a problem I create inline saved to the shared bank, so that other courses can use it too.
47. As an instructor, I want to choose which languages a problem accepts, so that the exercise matches what I am teaching.
48. As an instructor, I want to provide starter code per language, so that learners begin from a sensible place.
49. As an instructor, I want to define test cases with inputs and expected outputs, so that submissions are graded objectively.
50. As an instructor, I want to mark some test cases hidden, so that learners cannot hard-code their way past the visible ones.
51. As an instructor, I want to write an editorial, so that learners who give up still learn the approach.
52. As an instructor, I want to set time and memory limits, so that inefficient solutions are actually caught.
53. As an instructor, I want to add an assignment item with a brief and a due date, so that project work is part of the course rather than beside it.
54. As an instructor, I want to place a live session in the curriculum sequence, so that learners see one ordered path through a hybrid course.
55. As an instructor, I want every change in the item editor autosaved, so that the guarantee from the course-level form holds here too.
56. As an admin, I want to see the whole curriculum with every item type rendered, so that I can review a course properly.

## Implementation Decisions

### Curriculum structure

- A **section** is the existing subject entity. It is retained as-is; no new table.
- An **item** is a lesson row. The frontend lesson type union is corrected to include the **coding** type already present in the database enum. `ASSIGNMENT` is added to the enum as a ninth type.
- Nine item types: video, article (rich), document, audio, quiz, coding, live session, assignment, and the legacy plain-text type retained for existing rows.
- Layout is **tree plus side sheet**. The tree is always visible; selecting an item opens a wide editor panel beside it. Rejected alternatives: inline expansion, which makes the tree unusable once a coding or quiz form is open; and a full-page editor, which costs two navigations per item.
- Reordering commits immediately through the existing reorder routes. All other item edits autosave under the Phase 1 contract — debounced, dirty-fields-only, version-checked, gated by the batch's review state.

### Type-conditional editing

Every item carries title, optional rich description, free-preview flag, attachments and drip rules. Beyond that the form is determined by type:

- **Video** — Bunny Stream upload via the existing resumable uploader, with encoding job status surfaced. The standing invariant holds: video never passes through the API and is delivered as a signed iframe embed; no player library attaches to it.
- **Article** — the Plate editor writing to the existing rich lesson content store, including the inline-question element.
- **Document** and **audio** — upload to Bunny Storage through the existing storage module.
- **Quiz** — the question builder described below.
- **Coding** — problem attachment described below.
- **Live session** — deferred to `SPEC-AUTHORING-4`; this phase renders the type and persists the association, and the provisioning behaviour lands there.
- **Assignment** — brief, due date and submission expectations, wired to the existing assignments module.

**Attachments** reuse the existing batch resource table, surfaced per item rather than only per batch. **Drip rules** reuse the existing unlock-rule route unchanged; this phase supplies the interface for the fixed-date and days-after-enrolment options that are already implemented.

### Quiz question types

Three values are added to the question type enum: **true/false**, **short answer**, **fill in the blank**. With the existing three this gives six, and **all six are automatically gradeable**. Essay, matching and ordering are excluded: essay in particular requires a manual grading queue, rubric authoring and a score-release workflow, which is a feature in its own right.

Grading semantics:

- Multi-answer multiple choice supports an explicit partial-credit setting; when off, only an exactly correct selection scores.
- Numerical accepts an absolute tolerance.
- Short answer matches either an exact string from an accepted set, case-insensitively, or a pattern. Patterns are author-supplied and must be evaluated with a bounded matcher; an unbounded backtracking match on learner input is a denial-of-service vector and is not acceptable.
- Fill in the blank stores an ordered set of gaps, each with its own accepted answers, and awards per-gap credit.

Question stems and explanations move to rich JSONB alongside a retained plain-text projection, following the same pattern the course description established in Phase 1.

### Coding attachment

- A coding item **references a problem in the shared bank**. It does not own a copy.
- The item editor offers search over the bank with filters, a preview of the selected problem, and a create-new action that opens the **existing problem authoring components** in a sheet. A problem created this way is saved to the bank like any other and then attached.
- Rejected: authoring a problem owned by the lesson, which would duplicate the entire coding subsystem and make problems non-reusable.
- Problem statements, constraints and editorials move to Plate as part of the platform-wide content format replacement begun in Phase 1. The existing bespoke block editor is removed.

### Constraints carried from the ADR

- Every new or modified route carries an explicit authorisation stance; the authorisation surface test fails the build otherwise.
- An item belonging to a batch the actor cannot access returns **404, not 403**.
- No foreign keys; text ids; explicit indexes on new filterable columns.
- No comments in new code. No `any`, `as unknown as`, `@ts-ignore`, undescribed `@ts-expect-error`, or non-null assertions.

## Testing Decisions

**A good test asserts externally observable behaviour only.** For this phase that means driving the HTTP surface as a client would and asserting on responses and their consequences — never on a service method, a grading function, or the shape of a query.

**One seam: HTTP, against a booted application and a real ephemeral Postgres schema.** No frontend test infrastructure. Client behaviour is verified by its server-observable consequences.

**Scoring is tested through submission and result retrieval, never by calling a scoring function.** This is the binding rule and it governs the new question types directly: each of the six is proven by creating a quiz, submitting an attempt as a learner, and asserting the returned result. It is the most tempting rule to break in this phase and the most important to keep, because it is what allows grading to be reworked later without rewriting these tests.

Prior art: the attempt scoring, attempt result, catalogue, free preview and approval queue integration specs, plus the existing coding execution coverage.

New coverage:

- **Curriculum structure** — sections and items create, reorder and move between sections; order survives refetch; deleting a section handles its items predictably.
- **Item types** — each of the nine round-trips its type-specific fields; a type's required field being absent is reported rather than silently accepted; changing an item's type handles previously-set fields explicitly.
- **Attachments and free preview** — attachments round-trip per item; a free-preview item is retrievable by an unenrolled learner while a non-preview item in the same course is not.
- **Drip rules** — an item with a future fixed unlock is not retrievable before that time and is after, driven by the injected clock; an item with a days-after-enrolment rule unlocks relative to each learner's own enrolment rather than a shared date.
- **Question types, through submission** — for each of the six: a correct submission scores full marks, an incorrect one scores zero, and the boundaries are asserted. Multi-answer with and without partial credit. Numerical inside and outside tolerance. Short answer across accepted variants and against a non-match. Fill-in-the-blank with some gaps right and others wrong. A pathological pattern on a short-answer question must not hang the request.
- **Rich content in questions** — stems and explanations round-trip and the plain-text projection is what plain-text consumers receive.
- **Coding attachment** — attaching an existing problem exposes it through the curriculum; a problem created through the item editor appears in the bank and is attachable elsewhere; deleting a lesson does not delete the banked problem.
- **Authorisation** — an unassigned instructor receives 404 for every item route; a learner cannot reach authoring routes; no route is stance-less.

## Out of Scope

- Live session provisioning, meeting providers and recording — `SPEC-AUTHORING-4`. This phase renders the type and persists the association only.
- Pricing, certificates, review mode and publishing — `SPEC-AUTHORING-3`.
- Essay, matching and ordering question types, and any manual grading queue, rubric authoring or score-release workflow.
- Question banks and randomised question selection for quizzes.
- Timed quizzes, attempt limits and proctoring. The attempt timing subsystem exists and is untouched.
- Importing curriculum from a spreadsheet or another platform.
- Bulk upload of multiple videos in one operation.
- Automatic transcription or captioning. The transcript tables exist and are untouched.
- Frontend test infrastructure of any kind.

## Further Notes

- The coding execution service is separate from the API. Nothing in this phase changes how submissions execute; it changes only how a problem is attached to a course.
- The inline-question element inside articles is a genuine cross-format dependency. If the Phase 1 migration mishandles it, inline questions break silently — they render as absent rather than erroring. The migration fixture must cover it explicitly.
- Adding enum values is forward-compatible, but any exhaustive switch over question types or lesson types must be found and extended; TypeScript will surface these only where the union is genuinely exhaustive rather than widened to a string.
- A short-answer pattern is author-supplied input evaluated against learner input. Treat it as untrusted on both sides.
- The dev schema sync script adds columns nullable only; re-check the information schema against the baseline after syncing.
