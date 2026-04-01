<!-- Purpose: Map UC-33 implementation and verification artifacts onto the repository's existing practice UI/service layout. -->
# UC-33 Traceability Map

## Repo Layout Adaptation

The UC-33 plan assumed new `results/` components and standalone full-path services. This repository already exposed completed practice chains through the existing solo-practice route, so the implementation landed in the established practice files instead:

- Backend path review API/service: `backend/src/practice/services/fullConnectionPathService.js`
- Backend route handlers: `backend/src/api/practice/getSinglePlayerPracticeFullPath.js`, `backend/src/api/practice/closeSinglePlayerPracticeFullPath.js`
- Frontend client/state wiring: `frontend/src/services/practice/singlePlayerPracticeClient.ts`, `frontend/src/pages/practice/SinglePlayerPracticePage.tsx`
- Frontend presentation: `frontend/src/components/practice/CompletionResultPanel/CompletionResultPanel.tsx`

## User Story Coverage

- US1 / FR-001 through FR-007:
  - Backend ordered-path retrieval and owner scoping: `backend/src/practice/services/fullConnectionPathService.js`
  - Endpoint wiring: `backend/src/api/practice/routes.js`
  - Frontend review trigger and ordered rendering: `frontend/src/pages/practice/SinglePlayerPracticePage.tsx`, `frontend/src/components/practice/CompletionResultPanel/CompletionResultPanel.tsx`
  - Verification: `tests/contract/uc33-full-connection-path.contract.test.js`, `tests/integration/uc33-full-connection-path.integration.test.js`, `frontend/src/components/practice/CompletionResultPanel/CompletionResultPanel.test.tsx`

- US2 / FR-008 through FR-009 and FR-014 through FR-014a:
  - Backend invalid/incomplete and temporary-unavailable classification: `backend/src/practice/services/fullConnectionPathService.js`
  - Frontend retry/unavailable rendering: `frontend/src/pages/practice/SinglePlayerPracticePage.tsx`, `frontend/src/components/practice/CompletionResultPanel/CompletionResultPanel.tsx`
  - Verification: `tests/contract/uc33-full-connection-path.contract.test.js`, `tests/integration/uc33-full-connection-path.integration.test.js`, `frontend/src/pages/practice/SinglePlayerPracticePage.test.tsx`

- US3 / FR-010 through FR-012:
  - Read-only close endpoint: `backend/src/api/practice/closeSinglePlayerPracticeFullPath.js`
  - Frontend cancel/close behavior for loading and visible states: `frontend/src/pages/practice/SinglePlayerPracticePage.tsx`, `frontend/src/components/practice/CompletionResultPanel/CompletionResultPanel.tsx`
  - Verification: `tests/contract/uc33-full-connection-path.contract.test.js`, `tests/integration/uc33-full-connection-path.integration.test.js`, `frontend/src/pages/practice/SinglePlayerPracticePage.test.tsx`

## Success Criteria and AT Coverage

- AT-33-01 / SC-001: valid completed attempt returns full path with endpoints.
- AT-33-02 / SC-002: strict order and explicit sequence indices are verified in backend contract/integration and component tests.
- AT-33-03: team and overlap-season context are rendered in the review panel.
- AT-33-04 / SC-003: repeated retrieval consistency is verified in `tests/integration/uc33-full-connection-path.integration.test.js`.
- AT-33-05 / SC-004: invalid/incomplete requests return `showPath=false` with no partial payload.
- AT-33-06 / SC-005: loading cancel and visible close keep practice state unchanged.

SC-006 usability-study evidence and SC-007 300-request performance evidence remain tracked separately from this implementation traceability note.
