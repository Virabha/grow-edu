# SPEC-AUTHORING-4 — Live batches, meetings, recordings and doubts

**Phase 4 of 4.** Session provisioning, Jitsi and Zoom integration, automatic recording, threaded clarifications.

Binding constraints: `ENGINEERING-DECISIONS.md`. Depends on: `SPEC-AUTHORING-1`, `-2`, `-3`.

---

## Problem Statement

Nothing about a live class is automated. A session stores a provider, a join URL, a meeting id and a passcode — all of them typed in by hand. An instructor creates the class somewhere else, copies the link, and pastes it in. If the link is wrong, nobody finds out until learners cannot join.

Both meeting integrations are hollow. Tables exist to hold Zoom and Jitsi credentials per instructor, and the settings pages to enter them exist too. But there is no Zoom API call anywhere in the codebase, no OAuth flow, and no Jitsi token signing. The credential tables store strings that nothing reads.

Recording is the same story one layer down. A recording provider interface is defined, a service consumes it, and the only implementation returns nothing. A session that ends produces no recording, and the instructor uploads a file by hand afterwards if they remember to.

Doubts cannot hold a conversation. A doubt is open, answered or closed, with a single answer and no replies. A learner whose question was not really answered has no way to say so — their only options are accepting an answer that did not help or opening a second doubt that has lost the context of the first. The instructor has no inbox, no unanswered count, and no way to see what is waiting.

## Solution

Creating a live session in the curriculum provisions the meeting. The default is Jitsi, where a room and a signed token are generated on the spot with no setup from the instructor. Zoom is available to instructors who connect an account, and for them a session is created through the API with cloud recording switched on where requested.

Recordings attach themselves. When a session ends, the recording provider is asked for the recording and, when one exists, it is attached to the session and becomes available to learners without anyone uploading anything.

Doubts become threads. A learner asks, the instructor replies, and the learner either confirms it resolved the question or replies again, which reopens it. The instructor gets an inbox with the unanswered count in front of them.

## User Stories

1. As an instructor, I want a meeting link generated when I create a live session, so that I do not create the meeting somewhere else and paste it in.
2. As an instructor, I want the default provider to need no setup from me, so that I can schedule a class on my first day.
3. As an instructor, I want to choose a different provider per session, so that a guest lecture can run on whatever the guest uses.
4. As an admin, I want to set the platform default provider, so that instructors get a sensible choice without deciding.
5. As an instructor, I want to still be able to paste a link from a provider we do not integrate, so that I am never blocked.
6. As an instructor, I want to be the moderator of my own session, so that I can admit, mute and remove participants.
7. As a learner, I want to join without an account on the meeting provider, so that joining is one click.
8. As a platform owner, I want only enrolled learners able to join, so that a leaked link does not give away paid content.
9. As a learner, I want the join button to appear only when the session is close to starting, so that I do not join an empty room an hour early.
10. As an instructor, I want to connect my Zoom account, so that sessions run on the platform my learners already use.
11. As an instructor, I want to disconnect my Zoom account, so that I can revoke access when I stop using it.
12. As an instructor, I want to be told when my Zoom connection has expired, so that I reconnect before a class rather than during it.
13. As an instructor, I want a Zoom meeting created automatically for a session, so that scheduling is one action.
14. As an instructor, I want a Zoom meeting updated when I reschedule, so that the two do not drift apart.
15. As an instructor, I want the Zoom meeting cancelled when I cancel the session, so that learners do not join a class that is not happening.
16. As an instructor, I want to schedule a recurring series, so that a twice-weekly class is not twenty separate acts of scheduling.
17. As an instructor, I want to reschedule one occurrence without touching the rest, so that one moved class does not mean rebuilding the series.
18. As an instructor, I want to cancel one occurrence, so that a holiday does not require deleting the series.
19. As a learner, I want the timetable to show every scheduled session, so that I know what is coming and when.
20. As an instructor, I want sessions recorded automatically where the provider supports it, so that I do not have to remember to press record.
21. As an instructor, I want the recording attached to its session automatically, so that I do not upload it by hand.
22. As a learner, I want to watch the recording of a class I missed, so that missing one does not put me behind.
23. As a learner, I want the recording in the same place as the session, so that I am not hunting for it.
24. As an instructor, I want to upload a recording manually, so that a provider without recording still leaves learners covered.
25. As an instructor, I want to be told when automatic recording is unavailable for my chosen provider, so that I plan to record another way.
26. As an instructor, I want to delete a recording, so that a bad take is not what learners see.
27. As an admin, I want live batches visible in the admin area, so that I can see what is running without asking.
28. As an admin, I want to see attendance for a session, so that I know who actually came.
29. As a learner, I want to ask a question about a specific lesson, so that my question carries its context.
30. As a learner, I want to ask a question about the batch generally, so that not everything has to attach to a lesson.
31. As a learner, I want to ask about a specific question in a quiz, so that I can query a particular answer.
32. As an instructor, I want an inbox of doubts across my batches, so that I answer in one place.
33. As an instructor, I want the count of unanswered doubts in front of me, so that I know when something is waiting.
34. As an instructor, I want to filter doubts by batch and lesson, so that I can clear one course at a time.
35. As an instructor, I want to reply to a doubt, so that the learner gets an answer.
36. As an instructor, I want to include formatted text and code in my reply, so that a technical answer is readable.
37. As a learner, I want to be notified when my doubt is answered, so that I do not keep checking.
38. As a learner, I want to confirm that an answer resolved my question, so that the instructor knows they are done.
39. As a learner, I want to reply again if the answer did not resolve it, so that I am not stuck accepting an answer that did not help.
40. As an instructor, I want a doubt that gets a follow-up to return to my unanswered queue, so that it does not get lost as already-answered.
41. As an instructor, I want the whole thread visible, so that I am not answering without the history.
42. As a learner, I want the whole thread visible, so that I can re-read what was said.
43. As an instructor, I want stale answered doubts to close themselves, so that my queue reflects reality rather than accumulating forever.
44. As a learner, I want to be told before my doubt auto-closes, so that I can reply if I still need help.
45. As an instructor, I want to close a doubt myself, so that I can end an unproductive thread.
46. As a learner, I want to reopen a closed doubt, so that a closure does not permanently silence a real question.
47. As an admin, I want to see doubts across all batches, so that I can spot an unresponsive instructor.
48. As a platform owner, I want a learner unable to see another learner's private doubt, so that questions stay confidential.

## Implementation Decisions

### Sessions

- A live session item in the curriculum **creates and owns a session row**. The timetable remains the single source of truth for scheduling and reads those rows; the curriculum item is the authoring surface, not a second store.
- The item editor offers a one-off session or a **recurring series**, reusing the existing recurrence routes and service unchanged.
- Rescheduling and cancelling a single occurrence must not modify the series. This behaviour exists and is preserved.
- The session type, provider, status and resource enums are unchanged. An `autoRecord` boolean is added to sessions.

### Meeting providers

**Jitsi is the default**, using the hosted 8x8 offering with signed tokens.

- A room name is generated per session. A token is signed with the configured application secret and grants the instructor moderator rights and the learner participant rights.
- Tokens are **short-lived and minted on join**, not stored on the session row. A stored long-lived token is a leaked link that never expires.
- Only an actor with access to the batch is issued a token. This is the property that stops a shared link giving away paid content.
- The existing per-instructor Jitsi credential fields are the source of the application id and secret where an instructor supplies their own; otherwise the platform configuration is used.
- **Automatic recording is not available on Jitsi without dedicated recording infrastructure**, which is a server-operations undertaking rather than application code and is out of scope. The interface must say so plainly at the point of choosing, and manual recording upload remains available.

**Zoom is opt-in per instructor.**

- An OAuth authorisation flow is built. Tokens are stored against the instructor, refreshed on expiry, and revocable. The existing credential table is extended rather than replaced.
- Creating a session creates the Zoom meeting; rescheduling updates it; cancelling deletes it. Failure to reach Zoom leaves the session created and clearly marked as un-provisioned rather than losing the instructor's work.
- Cloud recording is requested through the meeting settings when `autoRecord` is set.

**Google Meet, YouTube Live and a custom URL** remain available as manual paste-a-link options. They are not provisioned.

### Recording

- The existing recording provider interface is the seam, and a **Zoom implementation** is supplied against it. The current null implementation remains the default where no provider applies.
- Retrieval runs as a **job driven by name through the job queue** after a session ends, consistent with the standing rule against resolving services to trigger background work. It retries, because cloud recordings are not ready the instant a meeting ends, and gives up after a bounded number of attempts.
- A retrieved recording is attached to its session using the existing recording fields, and becomes visible to learners through the existing timetable and session surfaces.
- Recording media follows the standing invariant: it is delivered as a signed Bunny embed and never passes through the API.
- Manual upload remains available for every provider and is the only path for Jitsi.

### Doubts

- Doubts become **threaded**. A reply table is added, carrying the doubt id, author, body and creation time. The doubt row keeps its status and anchor.
- Status transitions: a new doubt is open; an instructor reply moves it to answered; the learner either marks it resolved, which closes it, or replies, which returns it to open. An instructor may close directly. A closed doubt may be reopened by its author.
- Answered doubts with no learner response **auto-close after seven days**, driven by a job run by name through the queue and by the injected clock. The learner is notified before closure.
- Reply bodies are rich text, following the Plate and JSONB pattern with a plain-text projection, consistent with the other content surfaces.
- The instructor inbox lists doubts across assigned batches with an unanswered count and filters by batch and lesson. The existing doubt inbox and anchored-doubt behaviour is extended, not replaced.
- Existing doubt notification types cover replies. Notification on auto-close warning reuses the same path.

### Constraints carried from the ADR

- Every new or modified route carries an explicit authorisation stance; the authorisation surface test fails the build otherwise.
- A doubt, session or recording the actor may not see returns **404, not 403**.
- External providers are configured through the existing configuration module and **stubbed at the network boundary in tests**, never by substituting the service that calls them.
- Time is injected everywhere. Session start, recording retrieval delay and doubt auto-closure are all clock-driven.
- No foreign keys; text ids; explicit indexes on the new reply table's doubt id and on any new filterable column.
- No comments in new code; the ban on `any`, `as unknown as`, `@ts-ignore`, undescribed `@ts-expect-error` and non-null assertions applies. Provider SDK responses are untrusted input and must be parsed, not asserted.

## Testing Decisions

**A good test asserts externally observable behaviour only.** For provider integrations this specifically means asserting on what the application did — the request it issued to the stubbed provider boundary, and the state a client can subsequently observe — never on the internals of the service that issued it.

**One seam: HTTP, against a booted application and a real ephemeral Postgres schema.** Providers are stubbed at the network boundary through the test application's provider override, which is the established mechanism. Jobs run inline and are driven by name through the queue. Time comes from the injected clock. No frontend test infrastructure; there is deliberately no browser-automation seam.

Prior art: the anchored doubts, AI doubts, batch access, clone batch and daily review queue integration specs, and the existing recording provider seam.

New coverage:

- **Session provisioning** — creating a live session with the default provider yields a join path without any manual link; a provider requiring credentials the instructor has not supplied fails clearly rather than creating a broken session; a manual-link provider stores what was pasted and provisions nothing.
- **Token issuance** — a learner enrolled in the batch is issued a token; a learner not enrolled receives 404; an instructor's token differs from a learner's in the rights it grants; tokens are not present on the session row returned by any read route.
- **Zoom lifecycle** — creating a session issues a create request to the stubbed boundary; rescheduling issues an update; cancelling issues a delete; a provider failure leaves the session present and marked un-provisioned; `autoRecord` is reflected in the create request.
- **OAuth** — a completed authorisation stores a connection the instructor can see and revoke; an expired token triggers refresh before use; a revoked connection makes provisioning fail clearly rather than silently.
- **Recurrence** — a series creates the expected occurrences; rescheduling one occurrence leaves the others untouched; cancelling one does not cancel the series.
- **Recording retrieval** — after a session ends, running the retrieval job by name attaches an available recording and makes it retrievable by an enrolled learner; a provider with nothing ready is retried and then abandoned without corrupting the session; a manually uploaded recording is unaffected by the job.
- **Doubt thread state machine** — every transition and every illegal transition: instructor reply moves open to answered; learner resolution closes; learner reply reopens; a reopened doubt appears in the unanswered count; an author can reopen a closed doubt; a non-author cannot.
- **Auto-closure** — an answered doubt with no response closes after seven days of injected time; a doubt answered six days ago does not; a learner reply resets the clock.
- **Doubt authorisation** — a learner cannot read another learner's doubt; an instructor sees only doubts on assigned batches; an admin sees across batches; every case that should be hidden returns 404.

## Out of Scope

- Self-hosted Jitsi and its recording infrastructure. This is server operations, not application code. The integration is written such that a recording provider can be supplied later without changing callers.
- Live streaming to YouTube or any broadcast platform beyond storing a pasted link.
- In-app video conferencing built on a media SDK. Meetings run on the provider's own client.
- Live chat, polls, hand-raising and breakout rooms during a session.
- Attendance capture from the provider's participant list. Existing attendance behaviour is unchanged.
- Automatic transcription or captioning of recordings.
- Public doubt threads, a course FAQ built from resolved doubts, upvoting, and AI-drafted answers. The AI doubts schema exists and is untouched; if AI drafting is added later, the standing rules apply — a human sends, and automated answers are labelled as automated with citations that resolve to openable content.
- Frontend test infrastructure of any kind.

## Further Notes

- The gap between what "recorded by default" implies and what each provider can actually do is the most likely source of disappointment in this phase. Jitsi cannot record without infrastructure that is out of scope. The interface must state this at the point of choosing a provider rather than letting an instructor discover it after a class.
- Provider credentials are secrets. They must not appear in any response body, log line or error message, and the existing pattern of returning a configured-or-not indicator rather than the value is the one to follow.
- Zoom's API is rate-limited and its tokens expire. Refresh must be handled before a scheduled class, not lazily at join time when it is too late to fix.
- A recording that never arrives must not leave a session in a state that blocks learners from the rest of the course. Failure is bounded and visible.
- Doubt replies are learner-authored rich content rendered to other users. It is untrusted input on both write and read.
- Standing invariants that constrain anything added here: plagiarism and integrity signals are surfaced for review, never acted on automatically and never shown to the student; AI never commits a mark.
