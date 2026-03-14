# Traceability Matrix: Secure Player Login

## Scope Notes

- This implementation follows the clarified `spec.md` for `003-secure-login`.
- `AT-03-09` is intentionally not automated because the March 1, 2026 clarification sets the concurrent-session policy to "allow new login and terminate previous active session."
- `AT-03-11` is automated against the clarified FR-017 and FR-017a behavior: partial profile data denies gameplay access until all required groups are available.
- `AT-03-12` is automated against the clarified FR-018 behavior: authenticated sessions do not expire from inactivity and remain valid until explicit logout or security revocation.

## Functional Requirement Coverage

| Requirement | Source | Automated Evidence |
|---|---|---|
| FR-001, FR-002 | `UCs/UC-03.md`, `SCs/SC-03.md` main flow | `frontend/src/components/auth/LoginForm/LoginForm.test.tsx`, `frontend/src/pages/auth/LoginPage.test.tsx`, `backend/tests/acceptance/auth.at-03.acceptance.test.js` (`AT-03-01`) |
| FR-003, FR-003a, FR-003b, FR-003c | remember-me scenarios | `backend/tests/contract/auth/login-success.contract.test.js`, `backend/tests/contract/auth/logout.contract.test.js`, `backend/tests/contract/auth/rememberme-invalid.contract.test.js`, `backend/tests/integration/auth/rememberme-inactivity.integration.test.js`, `backend/tests/integration/auth/rememberme-invalid.integration.test.js`, `backend/tests/acceptance/auth.at-03.acceptance.test.js` (`AT-03-02`) |
| FR-004, FR-005, FR-006 | authenticated login and profile load gate | `backend/tests/contract/auth/login-success.contract.test.js`, `backend/tests/integration/auth/login-success.integration.test.js`, `backend/tests/acceptance/auth.at-03.acceptance.test.js` (`AT-03-01`) |
| FR-007 | invalid credentials and retry | `backend/tests/contract/auth/login-invalid.contract.test.js`, `backend/tests/integration/auth/lockout-trigger.integration.test.js`, `backend/tests/acceptance/auth.at-03.acceptance.test.js` (`AT-03-03`) |
| FR-008, FR-009, FR-010 | lockout threshold, denial window, recovery | `backend/tests/contract/auth/login-lockout.contract.test.js`, `backend/tests/integration/auth/lockout-trigger.integration.test.js`, `backend/tests/integration/auth/lockout-recovery.integration.test.js`, `backend/tests/acceptance/auth.at-03.acceptance.test.js` (`AT-03-04`, `AT-03-05`) |
| FR-011, FR-012, FR-012a, FR-012b, FR-012c | MFA requirement, retry, and challenge invalidation | `backend/tests/contract/auth/mfa-verify.contract.test.js`, `backend/tests/integration/auth/mfa-retry.integration.test.js`, `frontend/src/components/auth/MfaChallengeForm/MfaChallengeForm.test.tsx`, `frontend/src/pages/auth/LoginPage.test.tsx`, `backend/tests/acceptance/auth.at-03.acceptance.test.js` (`AT-03-06`, `AT-03-07`) |
| FR-013, FR-014, FR-015, FR-015a | concurrent-session replacement and guidance payload | `backend/tests/integration/auth/concurrent-session.integration.test.js`, `frontend/src/components/auth/ConcurrentSessionNotice/ConcurrentSessionNotice.test.tsx`, `frontend/src/pages/auth/LoginPage.test.tsx`, `backend/tests/acceptance/auth.at-03.acceptance.test.js` (`AT-03-08`) |
| FR-016, FR-016a, FR-017, FR-017a | profile-retrieval denial, retry, and completeness rules | `backend/tests/contract/auth/profile-unavailable.contract.test.js`, `backend/tests/integration/auth/profile-retry.integration.test.js`, `frontend/src/components/auth/ProfileRetryNotice/ProfileRetryNotice.test.tsx`, `frontend/src/pages/auth/LoginPage.test.tsx`, `backend/tests/acceptance/auth.at-03.acceptance.test.js` (`AT-03-10`, `AT-03-11`) |
| FR-018 | inactivity persistence | `backend/tests/integration/auth/rememberme-inactivity.integration.test.js`, `backend/tests/acceptance/auth.at-03.acceptance.test.js` (`AT-03-12`) |
| FR-018a | server-authoritative session validity | `backend/tests/contract/auth/session-validity.contract.test.js`, `backend/tests/integration/auth/session-validity.integration.test.js` |
| FR-019 | `registered_user` route protection | `backend/tests/contract/auth/role-gating.contract.test.js`, `backend/tests/integration/auth/role-gating.integration.test.js`, `backend/tests/unit/auth-coverage.test.js` |

## Non-Functional and Constitutional Coverage

| Requirement | Automated Evidence |
|---|---|
| NFR-001 | `backend/tests/contract/auth/observability-redaction.contract.test.js`, `backend/tests/integration/auth/observability-redaction.integration.test.js` |
| NFR-002 | `backend/tests/contract/auth/observability-redaction.contract.test.js`, `backend/tests/integration/auth/observability-redaction.integration.test.js` |
| CR-001 | Backend auth route and service suites plus frontend auth page/component tests |
| CR-002 | Auth persistence isolated to SQLite-backed account/profile/session models in backend auth tests |
| CR-003 | Invalid-credential, lockout, MFA, profile-denial, and role-gating tests listed above |
| CR-004 | `backend/tests/contract/auth/session-validity.contract.test.js`, `backend/tests/integration/auth/session-validity.integration.test.js` |
| CR-005 | `backend/tests/acceptance/auth.at-03.acceptance.test.js` plus contract and integration suites under `backend/tests/contract/auth/` and `backend/tests/integration/auth/` |
| CR-006 | `spec.md`, this matrix, `UCs/UC-03.md`, `SCs/SC-03.md`, `ATs/AT-03.md` |
| CR-007 | `frontend/src/pages/auth/LoginPage.tsx` and auth component stories/tests covering lockout, MFA, concurrent-session, and profile-retry messaging |

## Success Criteria Evidence

| Success Criterion | Evidence |
|---|---|
| SC-001 | `backend/tests/acceptance/auth.at-03.acceptance.test.js` (`AT-03-01`, `AT-03-02`) |
| SC-002 | `backend/tests/acceptance/auth.at-03.acceptance.test.js` (`AT-03-03`), `backend/tests/contract/auth/login-invalid.contract.test.js` |
| SC-003 | `backend/tests/acceptance/auth.at-03.acceptance.test.js` (`AT-03-04`, `AT-03-05`), `backend/tests/contract/auth/login-lockout.contract.test.js` |
| SC-004 | `backend/tests/acceptance/auth.at-03.acceptance.test.js` (`AT-03-06`, `AT-03-07`), `backend/tests/contract/auth/mfa-verify.contract.test.js` |
| SC-005 | `backend/tests/acceptance/auth.at-03.acceptance.test.js` (`AT-03-08`), `backend/tests/integration/auth/concurrent-session.integration.test.js` |
| SC-006 | `backend/tests/acceptance/auth.at-03.acceptance.test.js` (`AT-03-10`, `AT-03-11`), `backend/tests/contract/auth/profile-unavailable.contract.test.js` |
| SC-007 | `backend/tests/acceptance/auth.at-03.acceptance.test.js` (`AT-03-12`), `backend/tests/integration/auth/rememberme-inactivity.integration.test.js` |
| SC-008 | `backend/tests/contract/auth/role-gating.contract.test.js`, `backend/tests/integration/auth/role-gating.integration.test.js` |
| SC-009 | `backend/tests/contract/auth/session-validity.contract.test.js`, `backend/tests/integration/auth/session-validity.integration.test.js` |
