# Corporate → staff-console authz deny checks (retest 2026-09-29)

- **Tester role:** Corporate user "Karan" (corporate Chrome profile `/home/box/grotutor-profiles/corporate`, separate window, pid 324146)
- **Time:** 2026-09-29 13:47–13:50 UTC (19:17–19:20 IST)
- **Method:** typed each URL into the corporate window's address bar. Recorded the final URL and what rendered, then checked the redirect chain in that profile's own browser history (read-only copy of the History DB; transition qualifiers).
- **Other role profiles (admin, instructor, learner):** not touched, not signed out.
- **Pass rule:** the corporate user must NOT see the admin or instructor staff consoles. The expected result is a redirect to the corporate home or an access-denied page.

## Results

| # | Requested URL | Final URL | What rendered | Mechanism | Admin/instructor UI visible? | Result | Evidence |
|---|---|---|---|---|---|---|---|
| 1 | https://admin.grotutor.com/admin/dashboard | https://admin.grotutor.com/corporate/dashboard | Corporate Dashboard: "Hello, Karan.", 1 team member. Sidebar has only Dashboard/Users/Enrollments/Settings | Server-side redirect (SERVER_REDIRECT, same nav chain). No 403 page, no blank page | No | **PASS** | `corporate/26-authz-admin-dashboard-redirected-to-corporate-dashboard.webp` |
| 2 | https://admin.grotutor.com/instructor/dashboard | https://admin.grotutor.com/corporate/dashboard | Same corporate dashboard | Server-side redirect | No | **PASS** | `corporate/27-authz-instructor-dashboard-redirected-to-corporate-dashboard.webp` |
| 3 | https://admin.grotutor.com/admin/users | https://admin.grotutor.com/corporate/dashboard | Same corporate dashboard | Server-side redirect | No | **PASS** | `corporate/28-authz-admin-users-redirected-to-corporate-dashboard.webp` |
| 4 | https://admin.grotutor.com/instructor/courses | https://admin.grotutor.com/corporate/dashboard | Same corporate dashboard | Server-side redirect | No | **PASS** | `corporate/29-authz-instructor-courses-redirected-to-corporate-dashboard.webp` |

Redirect-chain log: `evidence/retest-2026-09-29/corporate/31-authz-browser-history-redirect-chain.txt`. Each request is logged as a CHAIN_START on the staff URL, followed by CHAIN_END|SERVER_REDIRECT to `/corporate/dashboard` in the same second. The redirect happens at the server/middleware layer before any staff page renders. The staff UI does not flash on the client.

## Session check
- Baseline before the tests: `/corporate/dashboard` showed "Hello, Karan." (`corporate/25-authz-baseline-corporate-dashboard-karan.webp`)
- After all 4 probes, plus a hard reload (F5) of `/corporate/dashboard`: still "Hello, Karan.", corporate sidebar, and not sent to `/login` (`corporate/30-authz-final-corporate-dashboard-reload-still-karan.webp`)
- The corporate session is **still active**. The window was left open on `/corporate/dashboard`.

## Verdict
**PASS (4/4).** The corporate role cannot reach the admin or instructor staff consoles. Every probe redirected silently on the server to the corporate home.

### Notes / minor observations
- The deny is a silent redirect with no "access denied" message or toast. That is acceptable under the pass rule. For UX and audit clarity, the product team could add a short notice, e.g. "You don't have access to that area."
- These checks cover the UI routes only. API-level checks (for example, calling admin REST endpoints with the corporate token) were out of scope and were not run here. An earlier sweep saw `PUT /companies` return 403 for corporate (see corporate-sweep.md, evidence #18/#19).
