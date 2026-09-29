# Corporate console sweep: 2026-09-29 (~19:00 to 19:35 IST)

**Actor:** Karan Desai (`corporate@grotutor.com`, role `CORPORATE_ADMIN`). Used the separate Chrome profile `/home/box/grotutor-profiles/corporate` (window class `grotutor-corporate`) on DISPLAY :18.
**Tooling:** This profile has no CDP port, so I drove the whole sweep through native desktop input (Computer). Playwright can't reach that window. I opened one read-only tab in the managed admin Chrome to cross-check `/admin/companies`, then closed it.
**Evidence:** `/workspace/grotutor-qa/evidence/retest-2026-09-29/corporate/` (files 01–24, `.webp`)

> ⚠️ **SESSION LOST (see BUG C-01).** During the Settings → Security → Two-factor wrong-code test, the app logged the corporate user out and sent the browser to `/login?redirect=/corporate/settings`. `/corporate/dashboard` now also redirects to login. I did **not** enter any credentials. **A human needs to sign Karan back in** in the corporate-profile window. The admin, learner, and instructor sessions are in separate profiles, and I didn't touch them.
> Because the session ended, I **could not run** the cross-role URL checks (`/admin/dashboard`, `/instructor/dashboard` while signed in as corporate). They are listed as pending below.

---

## 1. Surface map

| Nav item | Route | Heading | Controls found |
|---|---|---|---|
| Dashboard | `/corporate/dashboard` | "Dashboard / Your team's learning at a glance." | Welcome card ("Hello, Karan. 1 team member in your organisation."). Card: TEAM MEMBERS = 1. Card: BATCHES AVAILABLE = "—". ENROLMENTS info text. None of the cards can be clicked. |
| Users | `/corporate/users` | "User Management" | **Add Users** button (header) · search box "Search by email…" · table (Name, Email, Role, Status, Actions) · **Manage** button per row · empty-state **Add Users** button |
| Enrollments | `/corporate/enrollments` | "Seats and roster / What your organisation bought, and who has claimed a seat." | No controls. Empty state: "No contracts yet". |
| Settings | `/corporate/settings` | "Corporate Settings" | Tabs **Company** / **Security**. Company tab: Company Name*, Email, Phone, Address, **Save Changes**. Security tab: Password (Current / New / Repeat new, each with an eye toggle, **Update**), Two-factor (**Turn on**), Sessions list. |
| Sidebar footer | — | — | 🔔 notifications popover ("You're all caught up."), 🌙 theme toggle (dark mode works), ⇥ sign out (**not clicked**), collapse chevron (collapsed rail shows tooltips) |
| Narrow viewport | — | — | With DevTools docked (~725 px wide), the sidebar becomes a bottom tab bar (Dashboard / Users / Enrollments / Settings). The bell, theme, and sign-out controls are **not visible** in that layout. |

Wrong or guessed URLs I tried: `/corporate/users/new` → 404. `/corporate/batches` → 404. The 404 page's **Go to Homepage** button correctly sends a corporate user to `/corporate/dashboard`.

---

## 2. Test log

### Dashboard
| # | Action | Result | Evidence |
|---|---|---|---|
| D1 | Load | Loads correctly. Team members = 1. Batches available = "—". | 01 |
| D2 | Click Team Members / Batches cards | Nothing happens (not links) | — |
| D3 | Bell | Popover "Notifications / You're all caught up." | 02 |
| D4 | Theme toggle | Dark mode applies and reverts. The navy logo mark is low-contrast on the dark sidebar. | 03 |
| D5 | Collapse sidebar | Collapses to an icon rail. Hover tooltips work (e.g. "Users"). Expands again. | — |

### Users
| # | Action | Result | Evidence |
|---|---|---|---|
| U1 | List | 1 row: Karan Desai · corporate@grotutor.com · `CORPORATE_ADMIN` · Active · Manage | 04 |
| U2 | Search `zznomatch` | Empty state: "No users found. **Add users to your company account to get started.**" [Add Users]. That copy is meant for an empty org, not for a search with no matches. | 05 |
| U3 | Search `KARAN` | Match found (case-insensitive, and it searches **name** even though the placeholder says "by email") | — |
| U4 | Search `%_'` | No results. No error or 500 (handled safely). | — |
| U5 | Search `%_` | **Returns Karan.** Neither the name nor the email contains the literal `%_`, so the SQL LIKE wildcards aren't being escaped. | 06 |
| U6 | Manage (own row) | Toast: "User management for corporate@grotutor.com - Feature coming soon". No edit or disable option. | 07 |
| U7 | Add Users (header) | Toast: "Add users feature coming soon. You'll be able to add users via CSV upload or manual entry." The toast covers the Add Users button. | 08 |
| U8 | `/corporate/users/new` | 404 page with no app chrome | 09 |
| U9 | Invite `SECQA-2026-09-29-corp-*` user | **Not possible.** The invite and add flows aren't built yet, so I created no synthetic users. | — |
| U10 | Edit / disable | **Not possible** (Manage shows "coming soon") | — |

### Enrollments
| # | Action | Result | Evidence |
|---|---|---|---|
| E1 | Load | "No contracts yet. Once **groEdu** records a contract for your organisation, its seats and roster appear here." No controls at all. | 10 |
| E2 | Enroll team in a batch | **Not possible.** There's no contract and no batch list, and the dashboard shows Batches available = "—". | — |
| E3 | `/corporate/batches` (the dashboard says "Navigate to a batch…") | 404. There is no batch route for corporate users. | — |

### Settings → Company
| # | Action | Result | Evidence |
|---|---|---|---|
| S1 | Load | Skeleton for about 4–6 s, then **every field is blank** (only placeholders). The console shows **4× `GET api.grotutor.com/companies/8bb44fd2-…` → 404** (retries). | 11 |
| S2 | Save with empty name | Inline error "Company name is required" ✅ | 12 |
| S3 | Name = 3 spaces | The required error clears (no trim) | — |
| S4 | Email `not-an-email…` | Inline "Invalid email" plus Chrome's native "Please include an '@'…" bubble (two validation messages at once) | 14 |
| S5 | Phone `<script>1` | Accepted with no validation message (letters and markup allowed) | 14 |
| S6 | Save with whitespace name + valid email + garbage phone | **No feedback at all.** Nothing persists after a reload. | 15 |
| S7 | Save with valid SECQA values (Name `SECQA-2026-09-29-corp-org`, email `SECQA-2026-09-29-corp-org@example.com`, phone `+91 98765 43210`, address `SECQA-2026-09-29-corp test address, Bengaluru`) | **No success or error toast.** After a reload the fields are blank again. | 16, 17 |
| S8 | Same save with the DevTools Network panel open | `PUT https://api.grotutor.com/companies/8bb44fd2-a472-4a5c-a9d4-586bc772cf6a` → **403 Forbidden** `{"message":"Forbidden resource","error":"Forbidden"…}`. The UI swallows the error. | 18, 19 |
| S9 | Cross-check in admin (`/admin/companies`, read-only) | "**No companies yet · 0 companies**", but Karan is linked to company id `8bb44fd2-…`, which doesn't exist | 13 |

**Net org change:** none. Every save was rejected server-side (403), so no SECQA data was written and there's nothing to clean up.

### Settings → Security
| # | Action | Result | Evidence |
|---|---|---|---|
| X1 | Load | Password block ("8+ characters. Other devices will be signed out."). Two-factor **Off** [Turn on]. Sessions: "Chrome on Linux · This device · ‹IP redacted› · active now". | 20 |
| X2 | New = `short` | The subtitle changes to red "Use at least 8 characters." Update stays disabled ✅ | 21 |
| X3 | New 8+ chars ≠ Repeat | Red "New passwords do not match." ✅. The eye toggle reveals the text ✅. Tab order goes through each eye button, so Tab from New lands on the eye icon, not on Repeat. | 22 |
| X4 | Submit a password change | **Deliberately not done.** It would sign out other devices and could lock the corporate user out if the current-password check is weak. | — |
| X5 | Two-factor → Turn on | Modal "Scan with your authenticator". It shows a QR code and the base32 secret, a 6-digit field that confirms automatically, and Cancel / Turn on. (I didn't save that screenshot as evidence because it contains the secret.) | — |
| X6 | Enter wrong code `123456` | **The app logged the user out immediately** and redirected to `/login?redirect=%2Fcorporate%2Fsettings`. `/corporate/dashboard` also goes to login now. | 23, 24 |

### Cross-role URL access (as corporate)
| URL | Expected | Result |
|---|---|---|
| `/admin/dashboard` | deny / redirect | **PENDING.** Session lost before I could test it. |
| `/instructor/dashboard` | deny / redirect | **PENDING.** Session lost before I could test it. |

---

## 3. Bugs

| ID | Sev | Title | Details / repro | Evidence |
|---|---|---|---|---|
| **C-01** | **High** | A wrong TOTP code during 2FA setup logs the user out | Settings → Security → Two-factor **Turn on** → type any wrong 6-digit code → you're redirected to `/login?redirect=…` and the session is gone. Most likely the verify endpoint returns 401 and the global auth interceptor treats that as an expired session. A typo shouldn't end the session: show "Invalid code" inline and keep the modal open. Also check whether 2FA got half-enabled server-side. If Karan's next login asks for a TOTP code, the setup secret is only in an unsaved screenshot asset from this run. | 23, 24 |
| **C-02** | **High** | Company Settings can't be saved (PUT 403), and the UI shows nothing | A `CORPORATE_ADMIN` saving the Company tab gets `PUT /companies/:id` → 403 "Forbidden resource". There's no toast or inline error, and the values are gone after a reload. Either give corporate admins permission to edit their own company, or make the form read-only with an explanation. Always show errors. | 16–19 |
| **C-03** | **High** (data integrity) | The corporate user is linked to a company record that doesn't exist | `GET /companies/8bb44fd2-a472-4a5c-a9d4-586bc772cf6a` → 404 (4 retries, which also causes the ~5 s skeleton), and admin `/admin/companies` shows 0 companies. The dashboard still says "1 team member in your organisation". Orphaned `companyId` on the user. Also, the admin Enrolment mix shows Corporate (B2B) = 0. | 11, 13 |
| C-04 | Medium | Add Users, Manage, and Enroll are all stubs | Add Users and Manage show "coming soon" toasts. Enrollments has no controls, and the dashboard points to "Navigate to a batch" even though no batch route exists (`/corporate/batches` → 404). The corporate console can't do any of its core jobs (invite, edit, disable, enroll). | 07, 08, 10 |
| C-05 | Medium | The company form doesn't validate whitespace-only names or phone format | Three spaces clear the "required" error. Phone accepts `<script>1` and letters. Needs trimming plus a phone pattern (E.164 or similar) on the client **and** the server. | 14, 15 |
| C-06 | Low | User search doesn't escape LIKE wildcards | Searching `%_` matches every user. Limited to the user's own org, but it's still wildcard injection. Escape `%`, `_`, and `\` on the server. | 06 |
| C-07 | Low | The no-results empty state uses first-run copy | A search with no matches says "Add users to your company account to get started" and shows an Add Users CTA. It should say "No users match '…'" and offer Clear search. | 05 |
| C-08 | Low | Double validation messages on the email field | The custom "Invalid email" and Chrome's native `type=email` bubble show at the same time. Add `noValidate` to the form, or drop one of them. | 14 |
| C-09 | Low | The toast covers the primary header button | The top-right toast sits on top of **Add Users**. | 08 |
| C-10 | Low | Slow Settings load | About 4–6 s of skeleton before the form appears, caused by the 404 retries in C-03. | 11 |
| C-11 | Low | Password eye toggles are in the Tab order | Tab from New goes to the eye icon instead of Repeat. Set `tabIndex=-1` on the toggles, or place them after the input group. | 21 |
| C-12 | Low (a11y) | Logo contrast in dark mode | The navy logo is barely visible on the near-black sidebar. | 03 |

---

## 4. PM / UX suggestions

1. **Tab titles:** every corporate page uses the generic "grotutor | Learn Smarter. Grow Faster…" title. Use "Users · Corporate · grotutor" and so on.
2. **Terminology:** the nav says "Enrollments", the dashboard says "Enrolments", and the page heading is "Seats and roster". Pick one spelling (en-IN "Enrolments") and one concept name. The brand also shows up as "**groEdu**" on the Enrollments empty state while everything else says "grotutor".
3. **Role badge:** show "Corporate admin", not the raw enum `CORPORATE_ADMIN`.
4. **Dashboard cards:** make Team members link to `/corporate/users`, and Batches available link to a batch catalogue. "—" is ambiguous, so show "0" with "No open batches" if that's what it means.
5. **Dashboard Enrolments card:** it tells users to "navigate to a batch", but nothing links to one. Add a CTA or remove the copy until the batch view exists.
6. **Users page:** add Role and Status filters, a result count, and pagination. Put the search term in the URL (`?q=`) so it survives a reload. The placeholder says "by email" but name also matches, so say "Search by name or email".
7. **"Coming soon" toasts:** hide or disable the unfinished buttons (Add Users, Manage) and add a "Coming soon" badge instead of a surprise toast. Include a "Contact your account manager" link for CSV onboarding.
8. **Enrollments empty state:** add a contact CTA (e.g. "Talk to sales / request a contract") and explain seats vs. roster.
9. **Company settings:** show read-only org details (contract, seat count, account manager) if corporate admins aren't allowed to edit. Show a success toast on save and a "Last updated" timestamp.
10. **2FA modal:** confirming automatically on 6 digits is nice, but show "Code incorrect, try again" and never end the session (C-01). Offer recovery codes after it's enabled.
11. **Password change:** show the rules up front (8+ chars), plus a strength meter. Say "Other devices will be signed out" in a confirm dialog, not only in the subtitle.
12. **Sessions:** add "Sign out other sessions". Consider masking the IP (e.g. last octet only).
13. **Mobile / narrow layout:** the bottom tab bar hides the notifications, theme, and sign-out controls. Add a "More" or profile menu.
14. **404 inside the console:** keep the sidebar on 404 pages and drop "Browse Courses" (it doesn't apply to the admin subdomain).

---

## 5. Data created / cleanup
- **No users created.** The invite flow doesn't exist.
- **No company data persisted.** Every PUT returned 403.
- 2FA: setup started but not confirmed, so it should still be **Off**. Confirm after re-login.
- Nothing needs cleanup.

## 6. Pending (after a human re-signs Karan into the corporate profile)
1. As corporate, go to `/admin/dashboard` and `/instructor/dashboard` and confirm deny/redirect.
2. Check that Security → Two-factor still shows **Off**.
3. Optional: repeat the 2FA wrong-code test with DevTools "Preserve log" on to capture the verify endpoint's status code for C-01.
