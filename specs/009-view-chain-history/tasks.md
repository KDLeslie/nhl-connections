# Implementation Tasks: View Chain History

**Feature**: View Chain History
**Branch**: `009-view-chain-history`
**Spec**: `C:\Users\Mohammad\Documents\ECE493\Project\ece493_2026w_group09\specs\009-view-chain-history\spec.md`
**Plan**: `C:\Users\Mohammad\Documents\ECE493\Project\ece493_2026w_group09\specs\009-view-chain-history\plan.md`

## Phase 1: Setup

- [ ] T001 Create backend and frontend base folders if missing: `backend/`, `frontend/` per plan
- [ ] T002 Create docs folder for chain feature updates in `frontend/src/components/chain-panel/` (component, tests, storybook)

## Phase 2: Foundational

- [ ] T003 Define chain-state DTO/schema shared shape in `backend/src/services/chain/chainTypes.js`
- [ ] T004 Define chain-view state model for UI in `frontend/src/services/chain/chainViewState.ts`
- [ ] T005 Add realtime event constants for chain updates in `backend/src/services/realtime/eventTypes.js`
- [ ] T006 Add API route stub for chain snapshot in `backend/src/api/chainRoutes.js`

## Phase 3: User Story 1 (P1) — View Chain of Previously Named Players

**Story Goal**: Provide ordered chain history with realtime updates, long-chain handling, resync, validation detail, and read-only spectator access.

**Independent Test**: Open chain panel in a live match, confirm ordered entries and highlight, verify realtime updates, trigger resync and error, and confirm spectator read-only visibility.

### Tests (REQUIRED)

- [ ] T007 [US1] [P] Add integration test for chain snapshot response order in `backend/tests/integration/chain-snapshot.test.js`
- [ ] T008 [US1] [P] Add integration test for realtime chain.updated event payload in `backend/tests/integration/chain-realtime.test.js`
- [ ] T009 [US1] [P] Add frontend integration test for chain panel realtime updates in `frontend/tests/integration/chain-panel-realtime.test.tsx`

### Implementation Tasks

- [ ] T010 [US1] Implement chain snapshot handler in `backend/src/services/chain/chainSnapshotService.js`
- [ ] T011 [US1] Implement chain snapshot API in `backend/src/api/chainRoutes.js`
- [ ] T012 [US1] Implement chain realtime broadcaster in `backend/src/services/chain/chainRealtimeService.js`
- [ ] T013 [US1] Implement chain updated event payload mapping in `backend/src/services/chain/chainEventMapper.js`
- [ ] T014 [US1] Implement chain resync request handler in `backend/src/services/chain/chainResyncService.js`
- [ ] T015 [US1] Implement chain panel data fetch in `frontend/src/services/chain/chainApi.ts`
- [ ] T016 [US1] Implement chain realtime subscription in `frontend/src/services/chain/chainRealtime.ts`
- [ ] T017 [US1] Implement chain resync workflow and error state in `frontend/src/services/chain/chainResync.ts`
- [ ] T018 [US1] Implement chain panel component and layout in `frontend/src/components/chain-panel/ChainPanel.tsx`
- [ ] T019 [US1] Implement chain entry list rendering in `frontend/src/components/chain-panel/ChainEntryList.tsx`
- [ ] T020 [US1] Implement most-recent entry emphasis in `frontend/src/components/chain-panel/ChainEntryRow.tsx`
- [ ] T021 [US1] Implement submitter metadata display in `frontend/src/components/chain-panel/ChainEntryRow.tsx`
- [ ] T022 [US1] Implement validation detail tooltip/modal in `frontend/src/components/chain-panel/ChainValidationDetail.tsx`
- [ ] T023 [US1] Implement “details unavailable” message state in `frontend/src/components/chain-panel/ChainValidationDetail.tsx`
- [ ] T024 [US1] Implement long-chain collapse/pagination behavior in `frontend/src/components/chain-panel/ChainEntryList.tsx`
- [ ] T025 [US1] Implement resync error banner and retry action in `frontend/src/components/chain-panel/ChainPanel.tsx`
- [ ] T026 [US1] Implement spectator read-only guard in `frontend/src/components/chain-panel/ChainPanel.tsx`
- [ ] T027 [US1] Update Storybook story for chain panel in `frontend/src/components/chain-panel/ChainPanel.stories.tsx`

## Phase 4: Polish & Cross-Cutting Concerns

- [ ] T028 Add contract tests for chain snapshot endpoint in `backend/tests/contract/chain-snapshot.contract.test.js`
- [ ] T029 Add contract tests for `chain.updated` realtime event in `backend/tests/contract/chain-realtime.contract.test.js`
- [ ] T030 Add doc updates for chain panel messaging and behavior in `frontend/src/components/chain-panel/README.md`
- [ ] T031 Add notes for traceability mapping in `specs/009-view-chain-history/quickstart.md`

## Phase 5: Compliance Remediation

**Purpose**: Close constitution and analysis gaps before implementation handoff.

- [ ] T035 Implement explicit session/auth/RBAC enforcement for feature endpoints, subscriptions, and read paths in `backend/src/api/` and `backend/src/middleware/`
- [ ] T036 [P] Add contract/integration coverage for unauthorized and forbidden access paths in `backend/tests/contract/` and `backend/tests/integration/`
- [ ] T037 [P] Add CI workflow coverage for this feature's required build, lint, contract, and integration checks on `push` and `pull_request` in `.github/workflows/ci.yml`
- [ ] T038 [P] Add source-file purpose comments and function-level documentation for changed feature files in `backend/src/` and `frontend/src/`
- [ ] T039 [P] Validate the feature's success-criteria thresholds and record results in `specs/009-view-chain-history/quickstart.md`
- [ ] T040 [P] Add component-level test coverage for ChainEntryList, ChainEntryRow, ChainPanel, ChainValidationDetail in `frontend/src/components/chain-panel/ChainEntryList.test.tsx` and `frontend/src/components/chain-panel/ChainEntryRow.test.tsx` and `frontend/src/components/chain-panel/ChainPanel.test.tsx` and `frontend/src/components/chain-panel/ChainValidationDetail.test.tsx`

## Dependencies

- User Story 1 depends on foundational chain types and API route stubs (T003-T006).

## Parallel Execution Examples

- [ ] T032 [P] T007 + T008 + T009 can run in parallel after T003-T006
- [ ] T033 [P] T012 + T013 + T014 can run in parallel after T003-T006
- [ ] T034 [P] T018 + T019 + T020 + T021 can run in parallel after T015-T017

## Implementation Strategy

- MVP: Deliver ordered chain display, realtime updates, and resync (T010-T021, T025).
- Incremental: Add validation detail and long-chain behavior (T022-T024), then polish with docs/tests.
