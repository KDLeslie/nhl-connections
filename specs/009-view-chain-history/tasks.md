# Implementation Tasks: View Chain History

**Feature**: View Chain History
**Branch**: `009-view-chain-history`
**Spec**: `C:\Users\Mohammad\Documents\ECE493\Project\ece493_2026w_group09\specs\009-view-chain-history\spec.md`
**Plan**: `C:\Users\Mohammad\Documents\ECE493\Project\ece493_2026w_group09\specs\009-view-chain-history\plan.md`

## Phase 1: Setup

- [X] T001 Create backend and frontend base folders if missing: `backend/`, `frontend/` per plan
- [X] T002 Create docs folder for chain feature updates in `frontend/src/components/chain-panel/` (component, tests, storybook)

## Phase 2: Foundational

- [X] T003 Define chain-state DTO/schema shared shape in `backend/src/services/chain/chainTypes.js`
- [X] T004 Define chain-view state model for UI in `frontend/src/services/chain/chainViewState.ts`
- [X] T005 Add realtime event constants for chain updates in `backend/src/services/realtime/eventTypes.js`
- [X] T006 Add API route stub for chain snapshot in `backend/src/api/chainRoutes.js`

## Phase 3: User Story 1 (P1) — View Chain of Previously Named Players

**Story Goal**: Provide ordered chain history with realtime updates, long-chain handling, resync, validation detail, and read-only spectator access.

**Independent Test**: Open chain panel in a live match, confirm ordered entries and highlight, verify realtime updates, trigger resync and error, and confirm spectator read-only visibility.

### Tests (REQUIRED)

- [X] T007 [US1] [P] Add integration test for chain snapshot response order in `backend/tests/integration/chain-snapshot.test.js`
- [X] T008 [US1] [P] Add integration test for realtime chain.updated event payload in `backend/tests/integration/chain-realtime.test.js`
- [X] T009 [US1] [P] Add frontend integration test for chain panel realtime updates in `frontend/tests/integration/chain-panel-realtime.test.tsx`

### Implementation Tasks

- [X] T010 [US1] Implement chain snapshot handler in `backend/src/services/chain/chainSnapshotService.js`
- [X] T011 [US1] Implement chain snapshot API in `backend/src/api/chainRoutes.js`
- [X] T012 [US1] Implement chain realtime broadcaster in `backend/src/services/chain/chainRealtimeService.js`
- [X] T013 [US1] Implement chain updated event payload mapping in `backend/src/services/chain/chainEventMapper.js`
- [X] T014 [US1] Implement chain resync request handler in `backend/src/services/chain/chainResyncService.js`
- [X] T015 [US1] Implement chain panel data fetch in `frontend/src/services/chain/chainApi.ts`
- [X] T016 [US1] Implement chain realtime subscription in `frontend/src/services/chain/chainRealtime.ts`
- [X] T017 [US1] Implement chain resync workflow and error state in `frontend/src/services/chain/chainResync.ts`
- [X] T018 [US1] Implement chain panel component and layout in `frontend/src/components/chain-panel/ChainPanel.tsx`
- [X] T019 [US1] Implement chain entry list rendering in `frontend/src/components/chain-panel/ChainEntryList.tsx`
- [X] T020 [US1] Implement most-recent entry emphasis in `frontend/src/components/chain-panel/ChainEntryRow.tsx`
- [X] T021 [US1] Implement submitter metadata display in `frontend/src/components/chain-panel/ChainEntryRow.tsx`
- [X] T022 [US1] Implement validation detail tooltip/modal in `frontend/src/components/chain-panel/ChainValidationDetail.tsx`
- [X] T023 [US1] Implement “details unavailable” message state in `frontend/src/components/chain-panel/ChainValidationDetail.tsx`
- [X] T024 [US1] Implement long-chain collapse/pagination behavior in `frontend/src/components/chain-panel/ChainEntryList.tsx`
- [X] T025 [US1] Implement resync error banner and retry action in `frontend/src/components/chain-panel/ChainPanel.tsx`
- [X] T026 [US1] Implement spectator read-only guard in `frontend/src/components/chain-panel/ChainPanel.tsx`
- [X] T027 [US1] Update Storybook story for chain panel in `frontend/src/components/chain-panel/ChainPanel.stories.tsx`

## Phase 4: Polish & Cross-Cutting Concerns

- [X] T028 Add contract tests for chain snapshot endpoint in `backend/tests/contract/chain-snapshot.contract.test.js`
- [X] T029 Add contract tests for `chain.updated` realtime event in `backend/tests/contract/chain-realtime.contract.test.js`
- [X] T030 Add doc updates for chain panel messaging and behavior in `frontend/src/components/chain-panel/README.md`
- [X] T031 Add notes for traceability mapping in `specs/009-view-chain-history/quickstart.md`

## Phase 5: Compliance Remediation

**Purpose**: Close constitution and analysis gaps before implementation handoff.

- [X] T035 Implement explicit session/auth/RBAC enforcement for feature endpoints, subscriptions, and read paths in `backend/src/api/` and `backend/src/middleware/`
- [X] T036 [P] Add contract/integration coverage for unauthorized and forbidden access paths in `backend/tests/contract/` and `backend/tests/integration/`
- [X] T037 [P] Add CI workflow coverage for this feature's required build, lint, contract, and integration checks on `push` and `pull_request` in `.github/workflows/ci.yml`
- [X] T038 [P] Add source-file purpose comments and function-level documentation for changed feature files in `backend/src/` and `frontend/src/`
- [X] T039 [P] Validate the feature's success-criteria thresholds and record results in `specs/009-view-chain-history/quickstart.md`
- [X] T040 [P] Add component-level test coverage for ChainEntryList, ChainEntryRow, ChainPanel, ChainValidationDetail in `frontend/src/components/chain-panel/ChainEntryList.test.tsx` and `frontend/src/components/chain-panel/ChainEntryRow.test.tsx` and `frontend/src/components/chain-panel/ChainPanel.test.tsx` and `frontend/src/components/chain-panel/ChainValidationDetail.test.tsx`

## Phase 6: UC-39 Inline Explanation Integration

**Purpose**: Integrate UC-39 explanation context directly into UC-09 chain rows.

- [X] T041 Extend chain snapshot/realtime payload mapping to include inline explanation detail and supporting records in `backend/src/services/chain/chainSnapshotService.js` and `backend/src/services/chain/chainTypes.js`
- [X] T042 [P] Pass explanation and metadata services into chain snapshot composition in `backend/src/api/server.js`
- [X] T043 [P] Add unit/integration/contract assertions for inline chain explanation payload fields in `backend/tests/unit/uc09-chain-services.test.js` and `backend/tests/integration/chain-snapshot.test.js` and `backend/tests/integration/chain-realtime.test.js` and `backend/tests/contract/chain-snapshot.contract.test.js` and `backend/tests/contract/chain-realtime.contract.test.js`
- [X] T044 Render inline per-row explanation bundles (including supporting records and warnings) and suppress first-link explanation blocks in `frontend/src/components/chain-panel/ChainEntryRow.tsx` and `frontend/src/components/chain-panel/ChainEntryList.tsx` and `frontend/src/components/chain-panel/ChainPanel.tsx`
- [X] T045 [P] Update frontend chain types, stories, and tests for inline explanation bundles in `frontend/src/services/chain/chainViewState.ts` and `frontend/src/components/chain-panel/*.test.tsx` and `frontend/tests/integration/chain-panel-realtime.test.tsx` and `frontend/src/components/chain-panel/ChainPanel.stories.tsx`
- [X] T046 [P] Update UC-09 chain contracts and quickstart documentation for inline explanation payloads in `specs/009-view-chain-history/contracts/chain-state.openapi.yaml` and `specs/009-view-chain-history/contracts/realtime-events.md` and `specs/009-view-chain-history/quickstart.md`

## Dependencies

- User Story 1 depends on foundational chain types and API route stubs (T003-T006).

## Parallel Execution Examples

- [X] T032 [P] T007 + T008 + T009 can run in parallel after T003-T006
- [X] T033 [P] T012 + T013 + T014 can run in parallel after T003-T006
- [X] T034 [P] T018 + T019 + T020 + T021 can run in parallel after T015-T017

## Implementation Strategy

- MVP: Deliver ordered chain display, realtime updates, and resync (T010-T021, T025).
- Incremental: Add validation detail and long-chain behavior (T022-T024), then polish with docs/tests.
