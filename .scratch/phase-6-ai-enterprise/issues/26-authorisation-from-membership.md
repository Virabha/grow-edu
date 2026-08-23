# 26 - Authentication is delegated; authorisation is not

**What to build:** Role and access continue to derive from membership and enrolment records, never from claims asserted by the institution's identity provider.

**An identity provider asserting a role must not be believed.** This is an authorisation boundary and warrants the same rigour as the Phase 1 access tests.

**Blocked by:** 24, 25

**Status:** done
**Covered by:** test/sso.int-spec.ts

- [x] A provider claiming an administrator role does not grant one
- [x] Access derives from enrolment records after sign-in
- [x] A provider claim cannot add a batch enrolment
- [x] A revoked enrolment stays revoked across a fresh sign-on
- [x] Role changes require the existing administrative path
