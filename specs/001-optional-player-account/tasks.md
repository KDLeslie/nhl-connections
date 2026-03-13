# Tasks: Create Optional Player Account

**Input**: Design documents from `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/001-optional-player-account/`
**Prerequisites**: `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/001-optional-player-account/plan.md`, `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/001-optional-player-account/spec.md`, `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/001-optional-player-account/research.md`, `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/001-optional-player-account/data-model.md`, `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/001-optional-player-account/contracts/registration-api.md`

**Tests**: Tests are REQUIRED. Each user story includes integration tests, and contract tests are included for registration contract semantics.

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Create baseline web-app structure and project scaffolding.

- [ ] T001 Create backend and frontend directory skeleton in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/` and `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/`
- [ ] T002 Initialize backend package and scripts in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/package.json`
- [ ] T003 [P] Initialize frontend package and scripts in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/package.json`
- [ ] T004 [P] Add backend environment template for secrets in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/.env.example`
- [ ] T005 [P] Add repository-level developer setup notes for backend/frontend workflows in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/README.md`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Build core infrastructure required by all user stories.

**⚠️ CRITICAL**: No user story work begins until this phase completes.

- [ ] T006 Create SQLite connection and migration bootstrap in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/db/sqlite.js`
- [ ] T007 [P] Define base registration/account/profile schema migration in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/db/migrations/001_registration_schema.sql`
- [ ] T008 [P] Implement centralized backend error model and response mapper in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/api/error-handler.js`
- [ ] T009 [P] Implement RBAC role utilities (`guest_user`, `registered_user`, `admin`) in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/security/roles.js`
- [ ] T010 [P] Implement security-safe event logger (no plaintext credentials) in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/observability/security-events.js`
- [ ] T011 [P] Create registration request validation utilities in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/validation/registration-validator.js`
- [ ] T057 [P] Implement Argon2id password hashing utility and parameter configuration in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/security/password-hasher.js`
- [ ] T012 Create API routing bootstrap and mount point for registration routes in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/api/server.js`
- [ ] T013 [P] Create shared frontend API client wrapper for auth/profile endpoints in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/src/services/apiClient.ts`
- [ ] T014 Define traceability mapping file for FR-to-UC/SC/AT coverage in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/001-optional-player-account/traceability.md`

**Checkpoint**: Foundation complete; user stories can now be implemented independently.

---

## Phase 3: User Story 1 - Register Optional Account (Priority: P1) 🎯 MVP

**Goal**: Allow a guest player to create an active account and get immediate ELO/match-history tracking.

**Independent Test**: Submit valid registration details once and by repeated identical/concurrent retries; verify at-most-one account creation, active `registered_user` state, and successful tracking initialization.

### Tests for User Story 1 (REQUIRED)

- [ ] T015 [P] [US1] Add contract test for `POST /api/players/register` success response in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/tests/contract/registration.success.contract.test.js`
- [ ] T016 [P] [US1] Add contract test for idempotent replay semantics (FR-015) in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/tests/contract/registration.idempotency.contract.test.js`
- [ ] T017 [P] [US1] Add integration test for first-time successful registration flow in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/tests/integration/registration.success.integration.test.js`
- [ ] T018 [P] [US1] Add integration test for concurrent duplicate-submission at-most-once guarantee (FR-017) in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/tests/integration/registration.concurrent.integration.test.js`
- [ ] T058 [P] [US1] Add integration test for password hashing persistence (no plaintext credential storage) in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/tests/integration/registration.password-hashing.integration.test.js`

### Implementation for User Story 1

- [ ] T019 [P] [US1] Implement `PlayerAccount` data access model in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/models/player-account.js`
- [ ] T020 [P] [US1] Implement `PlayerCompetitiveProfile` data access model in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/models/player-competitive-profile.js`
- [ ] T021 [P] [US1] Implement idempotency fingerprint store model in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/models/registration-idempotency.js`
- [ ] T022 [US1] Implement registration creation service with FR-015/FR-017 semantics in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/services/registration-create-service.js`
- [ ] T023 [US1] Implement registration endpoint handler for success/idempotent replay in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/api/routes/registration.routes.js`
- [ ] T024 [US1] Implement frontend registration page component submit flow in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/src/components/RegisterPage/RegisterPage.tsx`
- [ ] T025 [US1] Implement frontend success confirmation and active-account state transition handling in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/src/services/registrationService.ts`

**Checkpoint**: US1 is independently functional and testable as MVP.

---

## Phase 4: User Story 2 - Recover From Validation Errors (Priority: P2)

**Goal**: Reject incomplete/invalid/duplicate input with actionable feedback and enforce anti-abuse throttling behavior.

**Independent Test**: Submit incomplete/invalid/duplicate requests repeatedly until throttle trigger; verify field-specific error mapping with stable codes, no account creation, and both `retryAfterSeconds` and `retryAfterHuman` on throttling.

### Tests for User Story 2 (REQUIRED)

- [ ] T026 [P] [US2] Add contract test for 400/409 validation failure payload shape in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/tests/contract/registration.validation.contract.test.js`
- [ ] T027 [P] [US2] Add contract test for throttling trigger and required `retryAfterSeconds` + `retryAfterHuman` response fields (FR-011/FR-021, NFR-003) in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/tests/contract/registration.throttle.contract.test.js`
- [ ] T028 [P] [US2] Add integration test for missing/invalid fields and correction-resubmit path in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/tests/integration/registration.validation.integration.test.js`
- [ ] T029 [P] [US2] Add integration test for 5-failures-in-10-minutes throttle trigger and cooldown behavior in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/tests/integration/registration.throttle.integration.test.js`
- [ ] T059 [P] [US2] Add contract test for validation error payload taxonomy and stable error codes in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/tests/contract/registration.validation-codes.contract.test.js`
- [ ] T060 [P] [US2] Add integration test for password-policy rejection cases (min length, letter requirement, number requirement) in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/tests/integration/registration.password-policy.integration.test.js`

### Implementation for User Story 2

- [ ] T030 [P] [US2] Implement duplicate identity and case-insensitive email validation rules in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/services/registration-validation-service.js`
- [ ] T031 [P] [US2] Implement throttle counter and cooldown state model in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/models/registration-attempt-window.js`
- [ ] T032 [US2] Implement throttle policy service for FR-011 and FR-021 semantics in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/services/registration-throttle-service.js`
- [ ] T033 [US2] Wire validation + throttling decision flow into route handler in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/api/routes/registration.routes.js`
- [ ] T034 [US2] Implement frontend field-level and submission-level error display states in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/src/components/RegistrationForm/RegistrationForm.tsx`
- [ ] T035 [US2] Implement frontend cooldown/retry timing messaging from `retryAfterSeconds` in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/src/components/RegistrationForm/ThrottleNotice.tsx`

**Checkpoint**: US2 is independently functional and testable.

---

## Phase 5: User Story 3 - Handle System Creation Failures (Priority: P3)

**Goal**: Surface retryable system failures safely, preserve guest role on failure, and support successful retry after recovery.

**Independent Test**: Simulate account-creation failure; verify no partial account, preserved `guest_user` role, security event logging, then retry to success.

### Tests for User Story 3 (REQUIRED)

- [ ] T036 [P] [US3] Add contract test for `503 ACCOUNT_CREATION_FAILED` response semantics in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/tests/contract/registration.failure.contract.test.js`
- [ ] T037 [P] [US3] Add integration test for system-failure path with no partial account persistence in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/tests/integration/registration.failure.integration.test.js`
- [ ] T038 [P] [US3] Add integration test for retry-after-recovery success path in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/tests/integration/registration.recovery.integration.test.js`

### Implementation for User Story 3

- [ ] T039 [P] [US3] Implement transactional account/profile write with rollback on failure in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/services/registration-transaction-service.js`
- [ ] T040 [P] [US3] Implement failure-path role-state preservation guard in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/security/registration-role-guard.js`
- [ ] T041 [US3] Integrate failure/retry orchestration and retryable response mapping in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/api/routes/registration.routes.js`
- [ ] T042 [US3] Implement frontend retryable failure notification state in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/src/components/RegistrationForm/CreationFailureNotice.tsx`
- [ ] T043 [US3] Emit required security/observability events for failure and recovery flows in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/observability/security-events.js`

**Checkpoint**: US3 is independently functional and testable.

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Finalize documentation, traceability, and cross-story quality checks.

- [ ] T044 [P] Update registration contract documentation to match final implementation details in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/001-optional-player-account/contracts/registration-api.md`
- [ ] T045 [P] Update quickstart verification steps and test commands in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/001-optional-player-account/quickstart.md`
- [ ] T046 [P] Update FR-to-test evidence mapping with executed test references in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/001-optional-player-account/traceability.md`
- [ ] T047 Run end-to-end checklist alignment update for plan validation notes in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/validations/plans.md`
- [ ] T048 Implement FR-018 metric accounting rule to exclude throttled/invalid submissions from completion KPI in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/src/observability/registration-metrics.js`
- [ ] T049 [P] Add integration test for FR-018 security-precedence KPI behavior in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/tests/integration/registration.kpi-policy.integration.test.js`
- [ ] T050 [P] Add Storybook story for registration form component in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/src/components/RegistrationForm/RegistrationForm.stories.tsx`
- [ ] T051 [P] Add Storybook story for throttling notice component in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/src/components/RegistrationForm/ThrottleNotice.stories.tsx`
- [ ] T052 [P] Add Storybook story for creation failure notice component in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/src/components/RegistrationForm/CreationFailureNotice.stories.tsx`
- [ ] T053 Add CI workflow to run frontend/backend lint, build, contract tests, and integration tests on every push and pull request in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/.github/workflows/ci-checks.yml`
- [ ] T054 [P] Add frontend component test for registration form component in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/src/components/RegistrationForm/RegistrationForm.test.tsx`
- [ ] T055 [P] Add frontend component test for throttling notice component in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/src/components/RegistrationForm/ThrottleNotice.test.tsx`
- [ ] T056 [P] Add frontend component test for creation failure notice component in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/src/components/RegistrationForm/CreationFailureNotice.test.tsx`
- [ ] T061 [P] Add integration test to verify security event payloads redact credentials across validation/throttle/failure paths in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/tests/integration/registration.security-redaction.integration.test.js`
- [ ] T062 [P] Add integration test for 1-minute observability counter aggregation correctness in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/tests/integration/registration.metrics-aggregation.integration.test.js`
- [ ] T063 [P] Add frontend component test for RegisterPage component folder structure compliance in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/src/components/RegisterPage/RegisterPage.test.tsx`
- [ ] T064 [P] Add RegisterPage Storybook story in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/frontend/src/components/RegisterPage/RegisterPage.stories.tsx`
- [ ] T065 Add load test for 200 concurrent registration attempts with duplicate/retry mix in `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/backend/tests/integration/registration.concurrent-load.integration.test.js`

---

## Phase 7: Compliance Remediation

**Purpose**: Close constitution and analysis gaps before implementation handoff.

- [ ] T066 [P] Add source-file purpose comments and function-level documentation for changed feature files in `backend/src/` and `frontend/src/`

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: Starts immediately.
- **Phase 2 (Foundational)**: Depends on Phase 1; blocks all user stories.
- **Phase 3-5 (User Stories)**: Depend on Phase 2 completion.
- **Phase 6 (Polish)**: Depends on completion of selected user stories.

### User Story Dependencies

- **US1 (P1)**: No dependency on other stories after Phase 2.
- **US2 (P2)**: No dependency on US1 for implementation, but integrates same route/service stack.
- **US3 (P3)**: No dependency on US1/US2 for core failure flow, but reuses registration route/service stack.

### Dependency Graph

- Priority path: `US1 -> US2 -> US3` (recommended delivery order for milestone planning)
- Dependency path: `US1 || US2 || US3` (all three may proceed in parallel after Phase 2 if team capacity allows)

---

## Parallel Execution Examples

### User Story 1

- T015 and T016 can run in parallel.
- T019, T020, and T021 can run in parallel.

### User Story 2

- T026 and T027 can run in parallel.
- T030 and T031 can run in parallel.

### User Story 3

- T036, T037, and T038 can run in parallel.
- T039 and T040 can run in parallel.

---

## Implementation Strategy

### MVP First (US1 only)

1. Complete Phase 1 and Phase 2.
2. Complete Phase 3 (US1).
3. Validate US1 independently via T015-T018.
4. Demo/deploy MVP increment.

### Incremental Delivery

1. Deliver US1 (MVP).
2. Add US2 validation/throttling behavior.
3. Add US3 failure/recovery behavior.
4. Complete polish and traceability updates.

### Parallel Team Strategy

1. Team completes Phase 1-2 together.
2. After foundational completion:
   - Developer A: US1 tasks
   - Developer B: US2 tasks
   - Developer C: US3 tasks
3. Merge each story only after its independent tests pass.

---

## Notes

- Every task uses strict checklist format: `- [ ] T### [P?] [US?] Description with absolute file path`.
- `[US#]` labels appear only in user-story phases.
- Contract and integration tests are included for each story as required by plan/spec.
