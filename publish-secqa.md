# Publish SECQA-2026-09-29-review-probe (retest 2026-09-29)

**When:** 2026-09-29 ~18:50 IST · **Who:** Admin (Arun, admin.grotutor.com) + learner tab (RS, grotutor.com)
**Approval:** Publishing was explicitly approved by the owner, even with the Paid ₹0.00 pricing concern.
**Sessions:** No one was signed out. I did not touch the instructor window. I closed the extra learner check tab. The learner's original lesson tab is unchanged.

## Result
- **Published: YES.** Admin course id `25d909b8-0753-4cda-b5cc-c42bf167a6a7`, slug `secqa-2026-09-29-review-probe`.
- **Learner visibility: YES.** Learners can find it in the catalogue and enrol. It shows as **Free** with **Enroll for free**. I did not click Enroll so the learner's data stays as it was.

## Steps and what I saw
1. Admin → All courses. Before publishing, the row showed Approved · Not published · Draft · Published "—".
2. I opened the editor and went to the Publish step. The header said "Approved and visible to learners" with the badge **Draft**. That header text is wrong at this point, because the course was not live yet. **Pricing showed Free**, with the Paid radio selected off and disabled, not Paid ₹0.00. (01)
3. I clicked **Publish now**. A "Published" toast appeared, the badge changed Draft → **Ongoing**, and the Publish now button went away. **Right after publishing, Pricing flipped to Paid · Price 0.00 · INR.** (02)
4. I reloaded the editor. Pricing went **back to Free**, and a "View course" link appeared that points to https://grotutor.com/courses/secqa-2026-09-29-review-probe. (03)
5. The All courses row now shows Approved · **Live** · **Ongoing** · Published **Sep 29, 2026**. (04)
6. Learner tab, public URL `/courses/secqa-2026-09-29-review-probe`: the page loads with the title, outcomes, 2-lesson curriculum and instructor Anita Iyengar. The price box says **Free** with an **Enroll for free** button. (05)
7. Learner catalogue at `/courses?search=SECQA-2026-09-29-review-probe`: it says "1 course for …", and the card shows Free · Open. (06)

## Bugs and observations
1. **[Med] Pricing Free ↔ Paid ₹0.00 flip-flop (still happens, now on publish too).** Admin editor: Free before publish → **Paid 0.00 INR right after Publish now** → Free after reload. Learners see Free. It looks like the admin UI is rendering the response from the action instead of the saved value, or two fields disagree (for example `is_free` vs `price=0`). Right now it does not reach learners: they see Free and can enrol.
2. **[Low] The editor header says "Approved and visible to learners" while the course is still Draft/Not published.** This is misleading before publishing.
3. **[Low] The Publish now click has no confirm step or pricing/visibility summary.** It publishes to the public catalogue straight away.
4. **[Low] The admin `?search=` URL param does not filter the All courses list.** It still shows all 34 courses. The learner catalogue `?q=` param is also ignored and shows 4 unrelated courses, while `?search=` works.
5. **[Note] A synthetic "safe to reject" test course is now public on prod.** It is listed and anyone can enrol for free. Unpublish or withdraw it after QA if that's wanted.

## Evidence (evidence/retest-2026-09-29/publish/)
01-admin-publish-tab-before · 02-admin-after-publish-now-ongoing-pricing-paid-0.00-INR · 03-admin-after-reload-pricing-free-view-course · 04-admin-all-courses-live-ongoing-published-sep29 · 05-learner-course-page-free-enroll-for-free · 06-learner-catalogue-search-1-result-free
