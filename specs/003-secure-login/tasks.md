# Tasks: Secure Player Login

**Input**: Design documents from `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/003-secure-login/`
**Prerequisites**: plan.md (required), spec.md (required), research.md, data-model.md, contracts/

**Tests**: Tests are REQUIRED. Each user story includes integration tests, and contract tests are included for auth API contract changes.

**Organization**: Tasks are grouped by user story to support independent implementation and testing.

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Initialize auth feature structure and shared scaffolding.

- [ ] T001 Create auth module directories in backend/src/api/auth/, backend/src/services/auth/, backend/src/models/auth/, backend/tests/contract/auth/, backend/tests/integration/auth/, frontend/src/pages/auth/, and frontend/src/services/
- [ ] T002 Create auth policy environment template entries in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/.env.example
- [ ] T003 [P] Create auth feature README stub with UC/AT traceability references in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/api/auth/README.md
- [ ] T004 [P] Create traceability working file for FR-to-test mapping in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/003-secure-login/traceability.md

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Build shared auth infrastructure required by all user stories.

**⚠️ CRITICAL**: No user story implementation starts before this phase is complete.

- [ ] T005 Implement auth policy constants (lockout, MFA, profile completeness groups) in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/config/authPolicy.js
- [ ] T006 [P] Implement auth API schema validators for login, MFA verify, and profile-unavailable payload in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/api/auth/schemas.js
- [ ] T007 [P] Implement standardized auth error code mapping in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/api/auth/errorCodes.js
- [ ] T008 [P] Implement auth operational event logger interface and secret-safe metadata filter in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/services/auth/AuthOperationalEventLogger.js
- [ ] T009 Implement auth route registration and middleware wiring in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/api/auth/routes.js
- [ ] T010 [P] Implement frontend auth API client skeleton for login/MFA/logout in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/src/services/authClient.ts

**Checkpoint**: Shared infrastructure complete; user stories can proceed.

---

## Phase 3: User Story 1 - Authenticate Registered Player (Priority: P1) 🎯 MVP

**Goal**: Deliver successful registered-player login with remember-me continuity and inactive-session persistence behavior.

**Independent Test**: User can log in with valid credentials, receive account access with loaded profile/ELO, optionally persist session via remember-me, and remain authenticated after inactivity unless explicit logout/revocation occurs.

### Tests for User Story 1 (REQUIRED)

- [ ] T011 [P] [US1] Add contract test for POST /api/auth/login success and remember-me handling in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/tests/contract/auth/login-success.contract.test.js
- [ ] T012 [P] [US1] Add contract test for POST /api/auth/logout explicit termination in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/tests/contract/auth/logout.contract.test.js
- [ ] T013 [P] [US1] Add integration test for standard login and profile load success in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/tests/integration/auth/login-success.integration.test.js
- [ ] T014 [P] [US1] Add integration test for remember-me continuation and inactivity persistence in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/tests/integration/auth/rememberme-inactivity.integration.test.js
- [ ] T044 [P] [US1] Add contract test for invalid/expired remember-me token re-authentication requirement in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/tests/contract/auth/rememberme-invalid.contract.test.js
- [ ] T045 [P] [US1] Add integration test for invalid/expired remember-me token fallback to credential login in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/tests/integration/auth/rememberme-invalid.integration.test.js

### Implementation for User Story 1

- [ ] T015 [P] [US1] Implement RegisteredPlayerAccount model in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/models/auth/RegisteredPlayerAccount.js
- [ ] T016 [P] [US1] Implement AuthenticatedSession model in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/models/auth/AuthenticatedSession.js
- [ ] T017 [P] [US1] Implement ProfileLoadResult model with requiredFieldGroups semantics in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/models/auth/ProfileLoadResult.js
- [ ] T018 [US1] Implement primary login service flow (credential validation, session creation, profile gate) in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/services/auth/LoginService.js
- [ ] T019 [US1] Implement login and logout controllers in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/api/auth/controller.js
- [ ] T020 [US1] Implement frontend login page submission and remember-me request binding in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/src/pages/auth/LoginPage.tsx
- [ ] T046 [US1] Implement invalid/expired remember-me token handling and forced credential re-authentication in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/services/auth/LoginService.js

**Checkpoint**: US1 independently functional and testable.

---

## Phase 4: User Story 2 - Protect Account During Failed Authentication (Priority: P1)

**Goal**: Deliver deterministic invalid-credential handling, lockout enforcement, and post-lockout recovery.

**Independent Test**: Invalid attempts increment failure count, lockout triggers at policy threshold, lockout prevents login until expiry, and valid login succeeds after lockout expiry.

### Tests for User Story 2 (REQUIRED)

- [ ] T021 [P] [US2] Add contract test for invalid credentials and remaining-attempt semantics in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/tests/contract/auth/login-invalid.contract.test.js
- [ ] T022 [P] [US2] Add contract test for account lockout response semantics in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/tests/contract/auth/login-lockout.contract.test.js
- [ ] T023 [P] [US2] Add integration test for lockout trigger and denial window in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/tests/integration/auth/lockout-trigger.integration.test.js
- [ ] T024 [P] [US2] Add integration test for lockout expiry recovery in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/tests/integration/auth/lockout-recovery.integration.test.js

### Implementation for User Story 2

- [ ] T025 [P] [US2] Implement AuthenticationAttempt model in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/models/auth/AuthenticationAttempt.js
- [ ] T026 [US2] Implement lockout policy enforcement and failure counter reset logic in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/services/auth/LockoutPolicyService.js
- [ ] T027 [US2] Integrate lockout/failure handling into login service in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/services/auth/LoginService.js
- [ ] T028 [US2] Implement frontend auth error and lockout message handling in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/src/pages/auth/LoginPage.tsx

**Checkpoint**: US2 independently functional and testable.

---

## Phase 5: User Story 3 - Enforce Advanced Login Policies (Priority: P2)

**Goal**: Deliver MFA verification/retry behavior, concurrent-session replacement, and profile-failure/partial denial with retry semantics.

**Independent Test**: MFA-enabled accounts require one-time code, invalid code can be retried while challenge is valid, concurrent second-device login replaces prior session, and profile-unavailable/partial denial responses include explicit retry and completeness semantics.

### Tests for User Story 3 (REQUIRED)

- [ ] T029 [P] [US3] Add contract test for MFA required + verify success/failure/retryability in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/tests/contract/auth/mfa-verify.contract.test.js
- [ ] T030 [P] [US3] Add contract test for profile-unavailable response payload completeness groups in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/tests/contract/auth/profile-unavailable.contract.test.js
- [ ] T031 [P] [US3] Add integration test for concurrent-session replacement behavior in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/tests/integration/auth/concurrent-session.integration.test.js
- [ ] T032 [P] [US3] Add integration test for MFA retry with valid code while challenge is pending in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/tests/integration/auth/mfa-retry.integration.test.js
- [ ] T033 [P] [US3] Add integration test for retry login after profile data restoration in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/tests/integration/auth/profile-retry.integration.test.js

### Implementation for User Story 3

- [ ] T034 [P] [US3] Implement MfaChallenge model with retry-capable state transitions in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/models/auth/MfaChallenge.js
- [ ] T035 [US3] Implement MFA verify service with pending/expired challenge handling in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/services/auth/MfaVerificationService.js
- [ ] T036 [US3] Implement concurrent-session replacement service in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/services/auth/SessionReplacementService.js
- [ ] T037 [US3] Implement profile completeness evaluator (`identity`, `progress`, `elo`) in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/services/auth/ProfileCompletenessService.js
- [ ] T038 [US3] Update auth controller contract payloads for MFA retry and profile-unavailable semantics in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/api/auth/controller.js
- [ ] T039 [US3] Implement frontend MFA challenge/retry and profile-retry messaging flows in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/src/pages/auth/LoginPage.tsx
- [ ] T047 [P] [US3] Add contract test assertions for auth observability event fields and secret-redaction guarantees in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/tests/contract/auth/observability-redaction.contract.test.js
- [ ] T048 [P] [US3] Add integration test for lockout/MFA/profile-denial event emission with redacted sensitive fields in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/tests/integration/auth/observability-redaction.integration.test.js

**Checkpoint**: US3 independently functional and testable.

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Final quality, traceability, and documentation updates across stories.

- [ ] T040 [P] Update FR-to-test traceability matrix entries in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/003-secure-login/traceability.md
- [ ] T041 [P] Update implementation notes and runbook alignment in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/003-secure-login/quickstart.md
- [ ] T042 Execute full auth contract and integration suite via project command in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/tests/
- [ ] T043 Run repository lint/test gate and record completion in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/validations/plans.md
- [ ] T049 Verify auth observability contract/integration assertions pass in /home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/tests/

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: Starts immediately.
- **Phase 2 (Foundational)**: Depends on Phase 1; blocks all user stories.
- **Phase 3 (US1)**: Depends on Phase 2; MVP slice.
- **Phase 4 (US2)**: Depends on Phase 2; can run in parallel with US1 after foundation is complete.
- **Phase 5 (US3)**: Depends on Phase 2; can run in parallel with US1/US2 after foundation is complete.
- **Phase 6 (Polish)**: Depends on completion of selected story phases.

### User Story Dependency Graph

- **US1 (P1)**: No dependency on other user stories.
- **US2 (P1)**: No dependency on other user stories.
- **US3 (P2)**: No dependency on other user stories, but reuses foundational auth modules.

Shared-file execution constraint:
- Changes to `/backend/src/services/auth/LoginService.js`, `/backend/src/api/auth/controller.js`, and `/frontend/src/pages/auth/LoginPage.tsx` MUST be sequenced or merged in short branches to avoid cross-story file contention.

Execution order options:
- MVP-first: `US1 -> (US2, US3)`
- Priority-first sequential: `US1 -> US2 -> US3`
- Parallel after foundation: `US1 || US2 || US3`

### Within Each User Story

- Contract and integration tests first (must fail before implementation).
- Models before services.
- Services before controllers/endpoints.
- Backend contract alignment before frontend behavior wiring.

---

## Parallel Execution Examples

### User Story 1

- Run in parallel:
  - T011 (contract login success)
  - T012 (contract logout)
  - T013 (integration login success)
  - T014 (integration remember-me/inactivity)
- Run in parallel:
  - T015 (RegisteredPlayerAccount model)
  - T016 (AuthenticatedSession model)
  - T017 (ProfileLoadResult model)

### User Story 2

- Run in parallel:
  - T021 (contract invalid credentials)
  - T022 (contract lockout)
  - T023 (integration lockout trigger)
  - T024 (integration lockout recovery)

### User Story 3

- Run in parallel:
  - T029 (contract MFA verify)
  - T030 (contract profile-unavailable payload)
  - T031 (integration concurrent replacement)
  - T032 (integration MFA retry)
  - T033 (integration profile retry)

---

## Implementation Strategy

### MVP First (US1)

1. Complete Phase 1 and Phase 2.
2. Complete Phase 3 (US1).
3. Validate US1 independently before expanding scope.

### Incremental Delivery

1. Foundation complete (Phases 1-2).
2. Deliver US1 (core login path).
3. Deliver US2 (protection/lockout path).
4. Deliver US3 (advanced policy path).
5. Finalize with Phase 6 cross-cutting checks.

### Team Parallel Strategy

1. Team aligns on foundation tasks (T005-T010).
2. After foundation, split by stories:
   - Dev A: US1
   - Dev B: US2
   - Dev C: US3
3. Merge after each story passes its independent tests.

---

## Notes

- [P] tasks operate on independent files or isolated test artifacts.
- [USx] labels preserve traceability from task -> user story -> UC/SC/AT artifacts.
- All tasks include concrete file paths and are immediately executable.
