---

description: "Task list for Immediate Teammate Validation"
---

# Tasks: Immediate Teammate Validation

**Input**: Design documents from `/specs/011-teammate-validation/`
**Prerequisites**: plan.md (required), spec.md (required), research.md, data-model.md, contracts/

**Tests**: Tests are REQUIRED. Each user story MUST include integration tests, and contract tests are REQUIRED when API/WebSocket contracts change.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

## Path Conventions

- **Web app**: `backend/src/`, `frontend/src/`

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Project initialization and basic structure

- [ ] T001 Create backend/frontend base entrypoints in `backend/src/index.ts` and `frontend/src/index.tsx`
- [ ] T002 [P] Add validation configuration defaults (timeout, rate limit policy, disambiguation TTL) in `backend/src/config/validation.ts`
- [ ] T003 [P] Add backend validation types (request/response/error catalog) in `backend/src/types/validation.ts`
- [ ] T004 [P] Add frontend validation types in `frontend/src/types/validation.ts`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core infrastructure that MUST be complete before ANY user story can be implemented

**CRITICAL**: No user story work can begin until this phase is complete

- [ ] T005 [P] Implement role-based access guard for validation endpoints in `backend/src/middleware/requireRole.ts`
- [ ] T006 [P] Implement validation rate-limit middleware with policy snapshot output in `backend/src/middleware/validationRateLimit.ts`
- [ ] T007 [P] Implement validation error catalog and response builder in `backend/src/services/validationErrorCatalog.ts`
- [ ] T008 [P] Implement validation audit logging helper in `backend/src/services/validationAuditLog.ts`
- [ ] T009 [P] Implement Neo4j teammate query wrapper in `backend/src/services/neo4j/teammateValidationQuery.ts`
- [ ] T010 [P] Implement realtime validation event publisher in `backend/src/services/realtime/validationEvents.ts`
- [ ] T011 [P] Extend existing disambiguation session store from UC-06 to include expiry + status fields in `backend/src/services/disambiguationSessionStore.ts`
- [ ] T012 [P] Update CI to include validation contract/integration tests in `.github/workflows/ci.yml`

**Checkpoint**: Foundation ready - user story implementation can now begin in parallel

---

## Phase 3: User Story 1 - Validate Teammate Submission Instantly (Priority: P1) MVP

**Goal**: Validate submitted names against NHL-only teammate criteria, return deterministic results with ambiguity/rate-limit handling, and broadcast updates exactly once.

**Independent Test**: Submit valid/invalid/ambiguous/unavailable/unsupported/rate-limited cases and verify responses, chain state, broadcasts, and audit logs.

### Tests for User Story 1 (REQUIRED)

> **NOTE: Write these tests FIRST, ensure they FAIL before implementation**

- [ ] T013 [P] [US1] Contract test for `POST /api/matches/{matchId}/submissions` teammate-validation outcomes in `backend/tests/contract/validate-teammate.contract.test.ts`
- [ ] T014 [P] [US1] Contract test for `POST /api/matches/{matchId}/submissions/{submissionId}/resolve-ambiguity` in `backend/tests/contract/validate-teammate-resolve.contract.test.ts`
- [ ] T015 [P] [US1] Contract test for realtime `submission_validation_result` events in `backend/tests/contract/validation-events.contract.test.ts`
- [ ] T016 [P] [US1] Integration test for valid/invalid/unsupported flows in `backend/tests/integration/teammate-validation.integration.test.ts`
- [ ] T017 [P] [US1] Integration test for ambiguous + resolution flow in `backend/tests/integration/teammate-validation-disambiguation.test.ts`
- [ ] T018 [P] [US1] Integration test for validation-unavailable timeout behavior in `backend/tests/integration/teammate-validation-unavailable.test.ts`
- [ ] T019 [P] [US1] Integration test for rate limiting + audit logging in `backend/tests/integration/teammate-validation-rate-limit.test.ts`
- [ ] T020 [P] [US1] Integration test for idempotent race handling in `backend/tests/integration/teammate-validation-idempotency.test.ts`

### Implementation for User Story 1

- [ ] T021 [P] [US1] Implement validation models and mappers in `backend/src/models/validation.ts`
- [ ] T022 [P] [US1] Extend existing normalization + disambiguation helpers from UC-06 to return disambiguation session metadata in `backend/src/services/validationNormalization.ts`
- [ ] T023 [US1] Implement teammate validation service in `backend/src/services/teammateValidationService.ts` (depends on T009, T021, T022)
- [ ] T024 [US1] Implement validation API handler in `backend/src/api/validateTeammate.ts`
- [ ] T025 [US1] Implement disambiguation resolve API handler in `backend/src/api/resolveTeammateDisambiguation.ts`
- [ ] T026 [US1] Register validation routes with auth + rate limit in `backend/src/api/router.ts`
- [ ] T027 [US1] Emit `submission_validation_result` validation events in `backend/src/services/realtime/validationEvents.ts`
- [ ] T028 [US1] Persist teammate evidence metadata on valid move in `backend/src/services/matchStateService.ts`
- [ ] T029 [US1] Add validation API client (validate + resolve) in `frontend/src/services/validationService.ts`
- [ ] T030 [US1] Wire realtime validation events into client state in `frontend/src/services/realtime/validationEvents.ts`
- [ ] T031 [P] [US1] Add validation status banner component in `frontend/src/components/ValidationStatusBanner/ValidationStatusBanner.tsx`
- [ ] T032 [P] [US1] Add evidence tooltip component in `frontend/src/components/ValidationEvidenceTooltip/ValidationEvidenceTooltip.tsx`
- [ ] T033 [P] [US1] Add component test for status banner in `frontend/src/components/ValidationStatusBanner/ValidationStatusBanner.test.tsx`
- [ ] T034 [P] [US1] Add component test for evidence tooltip in `frontend/src/components/ValidationEvidenceTooltip/ValidationEvidenceTooltip.test.tsx`
- [ ] T035 [US1] Wire evidence tooltip into chain UI in `frontend/src/components/ChainEntry.tsx`
- [ ] T036 [US1] Wire existing UC-06 disambiguation selection UI to resolve endpoint in `frontend/src/pages/MatchPage.tsx`
- [ ] T037 [P] [US1] Add Storybook story for status banner in `frontend/src/components/ValidationStatusBanner/ValidationStatusBanner.stories.tsx`
- [ ] T038 [P] [US1] Add Storybook story for evidence tooltip in `frontend/src/components/ValidationEvidenceTooltip/ValidationEvidenceTooltip.stories.tsx`

**Checkpoint**: At this point, User Story 1 should be fully functional and testable independently

---

## Phase 4: Polish & Cross-Cutting Concerns

**Purpose**: Improvements that affect multiple parts of the feature

- [ ] T039 [P] Update validation messaging documentation in `style_guides/validation-messaging.md`
- [ ] T040 [P] Update quickstart verification notes in `specs/011-teammate-validation/quickstart.md`
- [ ] T041 Run quickstart validation steps and record results in `specs/011-teammate-validation/quickstart.md`

---

## Phase 5: Compliance Remediation

**Purpose**: Close constitution and analysis gaps before implementation handoff.

- [ ] T042 [P] Add source-file purpose comments and function-level documentation for changed feature files in `backend/src/` and `frontend/src/`
- [ ] T043 [P] Add component-level test coverage for ChainEntry in `frontend/src/components/ChainEntry.test.tsx`

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies - can start immediately
- **Foundational (Phase 2)**: Depends on Setup completion - BLOCKS all user stories
- **User Stories (Phase 3+)**: All depend on Foundational phase completion
- **Polish (Final Phase)**: Depends on User Story 1 completion

### User Story Dependencies

- **User Story 1 (P1)**: Can start after Foundational (Phase 2) - No dependencies on other stories

### Within User Story 1

- Tests MUST be written and FAIL before implementation
- Models/helpers before services
- Services before API handlers
- API handlers before frontend wiring

### Parallel Opportunities

- All Setup tasks marked [P] can run in parallel
- All Foundational tasks marked [P] can run in parallel
- Contract + integration tests marked [P] can run in parallel
- Frontend components and Storybook tasks marked [P] can run in parallel after API/service work starts

---

## Parallel Example: User Story 1

```bash
# Launch contract tests together:
Task: "Contract test for POST /api/matches/{matchId}/submissions teammate-validation outcomes in backend/tests/contract/validate-teammate.contract.test.ts"
Task: "Contract test for POST /api/matches/{matchId}/submissions/{submissionId}/resolve-ambiguity in backend/tests/contract/validate-teammate-resolve.contract.test.ts"
Task: "Contract test for realtime validation events in backend/tests/contract/validation-events.contract.test.ts"

# Launch frontend UI tasks together:
Task: "Add validation status banner component in frontend/src/components/ValidationStatusBanner/ValidationStatusBanner.tsx"
Task: "Add evidence tooltip component in frontend/src/components/ValidationEvidenceTooltip/ValidationEvidenceTooltip.tsx"
Task: "Add Storybook story for validation status banner in frontend/src/components/ValidationStatusBanner/ValidationStatusBanner.stories.tsx"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational (CRITICAL - blocks all stories)
3. Complete Phase 3: User Story 1
4. **STOP and VALIDATE**: Test User Story 1 independently
5. Demo or proceed to polish

### Incremental Delivery

1. Complete Setup + Foundational -> Foundation ready
2. Add User Story 1 -> Test independently -> Demo
3. Add Polish tasks as needed

---

## Notes

- [P] tasks = different files, no dependencies
- [Story] label maps task to specific user story for traceability
- Each user story should be independently completable and testable
- Verify tests fail before implementing
- Include tasks for RBAC/auth checks, server-authoritative validation, and traceability updates when feature scope touches them
- Avoid vague tasks or cross-story dependencies that break independence
