# Tasks: View Full Connection Chain as Spectator

**Input**: Design documents from `/specs/022-spectator-chain-view/`
**Prerequisites**: plan.md (required), spec.md (required for user stories), research.md, data-model.md, contracts/

**Tests**: Tests are REQUIRED. Each user story MUST include integration tests, and contract tests are REQUIRED when API/WebSocket contracts change.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Project initialization and basic structure

- [X] T001 Create a repo structure map in specs/022-spectator-chain-view/repo-map.md (identify backend/ and frontend/ roots)
- [X] T002 [P] Confirm integration + contract test harness locations and document in specs/022-spectator-chain-view/repo-map.md
- [X] T003 [P] Identify existing real-time transport module and HTTP routing layer to extend; record file paths in specs/022-spectator-chain-view/repo-map.md

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core infrastructure that MUST be complete before ANY user story can be implemented

- [X] T004 Define UC-22 traceability map in specs/022-spectator-chain-view/traceability.md (FR/SC/CR ? UCs/SCs/ATs)
- [X] T005 [P] Add spectator authorization guard for `guest_user` and `registered_user` in backend/src/auth/spectatorAccess.ts
- [X] T006 [P] Add restricted-mode visibility policy + message constant in backend/src/services/spectatorChainPolicy.ts
- [X] T007 [P] Add authoritative chain snapshot fetch helper in backend/src/services/spectatorChainSnapshot.ts
- [X] T008 [P] Add desync detection + resync helper in backend/src/services/spectatorChainResync.ts
- [X] T009 Add retry policy helper (3 retries, then manual) in backend/src/services/spectatorChainRetry.ts
- [X] T010 [P] Document CR-002 data-boundary verification in specs/022-spectator-chain-view/data-boundary-check.md
- [X] T011 [P] Add spectator chain metrics helper (load/update/resync timing) in backend/src/services/spectatorChainMetrics.ts

---

## Phase 3: User Story 1 - Spectator views the full chain (Priority: P1) ?? MVP

**Goal**: Allow spectators to view the authoritative full chain with real-time updates, restricted-mode handling, and recovery from desync.

**Independent Test**: Join a match as a spectator, open chain view, receive snapshot, observe real-time updates, verify restricted-mode behavior, and recover after a simulated desync.

### Tests for User Story 1 (REQUIRED) ??

- [X] T012 [P] [US1] Contract test for GET /matches/{matchId}/spectator/chain in tests/contract/spectatorChainHttp.test.ts
- [X] T013 [P] [US1] Contract test for chain.snapshot / chain.update / chain.restricted / chain.error in tests/contract/spectatorChainWs.test.ts
- [X] T014 [P] [US1] Integration test for spectator chain view (snapshot + updates + restricted mode) in tests/integration/spectatorChainView.test.ts
- [X] T015 [P] [US1] Integration test for desync detection and resync recovery in tests/integration/spectatorChainResync.test.ts
- [X] T016 [P] [US1] Integration test for retry policy (3 retries then manual retry) in tests/integration/spectatorChainRetry.test.ts
- [X] T017 [P] [US1] Integration test for long-chain pagination threshold in tests/integration/spectatorChainPagination.test.ts
- [X] T018 [P] [US1] Integration test for single-entry chain display in tests/integration/spectatorChainSingleEntry.test.ts
- [X] T019 [P] [US1] Integration test for read-only spectator actions (no match-state mutation) in tests/integration/spectatorChainReadOnly.test.ts
- [X] T020 [P] [US1] Performance test for SC-001/SC-002 timing thresholds in tests/integration/spectatorChainPerformance.test.ts
- [X] T021 [P] [US1] Reliability test for SC-003 resync success rate in tests/integration/spectatorChainResyncRate.test.ts
- [X] T022 [P] [US1] Define SC-004 usability validation method in specs/022-spectator-chain-view/usability-validation.md

### Implementation for User Story 1

- [X] T023 [P] [US1] Implement spectator chain snapshot endpoint in backend/src/api/spectatorChainHttp.ts
- [X] T024 [P] [US1] Implement WebSocket events for chain snapshot/update/restricted/error in backend/src/realtime/spectatorChainWs.ts
- [X] T025 [P] [US1] Implement chain update ordering guard (ignore out-of-order, trigger resync) in backend/src/services/spectatorChainOrdering.ts
- [X] T026 [P] [US1] Implement evidence on-demand fetch endpoint in backend/src/api/spectatorChainEvidence.ts
- [X] T027 [P] [US1] Implement spectator chain view component in frontend/src/components/spectator/SpectatorChainView/SpectatorChainView.tsx
- [X] T028 [P] [US1] Implement highlight-most-recent entry UI in frontend/src/components/spectator/SpectatorChainView/SpectatorChainView.tsx
- [X] T029 [P] [US1] Implement 50-entry pagination/collapse behavior in frontend/src/components/spectator/SpectatorChainView/SpectatorChainView.tsx
- [X] T030 [P] [US1] Implement single-entry chain handling in frontend/src/components/spectator/SpectatorChainView/SpectatorChainView.tsx
- [X] T031 [P] [US1] Implement chain entry component with evidence expansion in frontend/src/components/spectator/SpectatorChainEntry/SpectatorChainEntry.tsx
- [X] T032 [US1] Wire UI to real-time updates and snapshot helpers in frontend/src/components/spectator/SpectatorChainView/SpectatorChainView.tsx
- [X] T033 [US1] Enforce restricted-mode message constant in backend policy and frontend UI in backend/src/services/spectatorChainPolicy.ts and frontend/src/components/spectator/SpectatorChainView/SpectatorChainView.tsx
- [X] T034 [P] [US1] Add component tests for SpectatorChainView in frontend/src/components/spectator/SpectatorChainView/SpectatorChainView.test.tsx
- [X] T035 [P] [US1] Add component tests for SpectatorChainEntry in frontend/src/components/spectator/SpectatorChainEntry/SpectatorChainEntry.test.tsx
- [X] T036 [P] [US1] Add Storybook stories for SpectatorChainView and SpectatorChainEntry in frontend/src/components/spectator/SpectatorChainView/SpectatorChainView.stories.tsx and frontend/src/components/spectator/SpectatorChainEntry/SpectatorChainEntry.stories.tsx
- [X] T037 [US1] Add file header + function docs for new spectator chain modules in backend/src/api/, backend/src/services/, backend/src/realtime/, frontend/src/components/spectator/

---

## Phase 4: Polish & Cross-Cutting Concerns

**Purpose**: Improvements that affect multiple tasks in the story

- [X] T038 [P] Update quickstart validation steps in specs/022-spectator-chain-view/quickstart.md if implementation details change
- [X] T039 [P] Run npm test and npm run lint (record results in specs/022-spectator-chain-view/tasks.md)
  Validation recorded on 2026-03-24:
  - `npm run coverage -w backend` -> PASS, 100% statements / branches / functions / lines
  - `npm run coverage -w frontend` -> PASS, 100% statements / branches / functions / lines
  - `npm run test:coverage` -> PASS
  - `npm run lint` -> PASS

---

## Phase 5: Compliance Remediation

**Purpose**: Close constitution and analysis gaps before implementation handoff.

- [X] T040 [P] Add CI workflow coverage for this feature's required build, lint, contract, and integration checks on `push` and `pull_request` in `.github/workflows/ci.yml`

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies - can start immediately
- **Foundational (Phase 2)**: Depends on Setup completion - BLOCKS all user story work
- **User Story 1 (Phase 3)**: Depends on Foundational completion
- **Polish (Phase 4)**: Depends on User Story 1 completion

### User Story Dependencies

- **User Story 1 (P1)**: Can start after Foundational (Phase 2) - No dependencies on other stories

### Parallel Opportunities

- Setup: T002, T003 can run in parallel
- Foundational: T005, T006, T007, T008, T010, T011 can run in parallel
- User Story 1 tests: T012-T022 can run in parallel
- User Story 1 implementation: T023-T031, T034-T036 can run in parallel

---

## Parallel Example: User Story 1

```bash
Task: "Contract test for GET /matches/{matchId}/spectator/chain in tests/contract/spectatorChainHttp.test.ts"
Task: "Contract test for chain.snapshot / chain.update / chain.restricted / chain.error in tests/contract/spectatorChainWs.test.ts"
Task: "Integration test for spectator chain view (snapshot + updates + restricted mode) in tests/integration/spectatorChainView.test.ts"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational (CRITICAL - blocks all stories)
3. Complete Phase 3: User Story 1
4. **STOP and VALIDATE**: Test User Story 1 independently
5. Deploy/demo if ready

### Incremental Delivery

1. Complete Setup + Foundational ? Foundation ready
2. Add User Story 1 ? Test independently ? Deploy/Demo (MVP!)
3. Polish and cross-cutting concerns

---

## Notes

- [P] tasks = different files, no dependencies
- [Story] label maps task to specific user story for traceability
- Each user story should be independently completable and testable
- Verify tests fail before implementing
- Include tasks for RBAC/auth checks, server-authoritative validation, and traceability updates (`UCs/`, `SCs/`, `ATs/`) when feature scope touches them
- Commit after each task or logical group
- Stop at any checkpoint to validate story independently
- Avoid: vague tasks, same file conflicts, cross-story dependencies that break independence
