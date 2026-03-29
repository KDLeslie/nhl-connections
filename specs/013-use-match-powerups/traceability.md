# UC-13 Traceability Snapshot

## Implemented Test Coverage

- **US1 contract**: `backend/tests/contract/matchPowerups.us1.contract.test.js`
- **US1 integration**: `backend/tests/integration/matchPowerups.us1.integration.test.js`
- **US1 frontend interaction**:
  - `frontend/src/components/matchPowerups/MatchPowerupTray/MatchPowerupTray.test.tsx`
  - `frontend/src/components/matchPowerups/PowerupTargetPicker/PowerupTargetPicker.test.tsx`

- **US2 contract**: `backend/tests/contract/matchPowerups.us2.contract.test.js`
- **US2 integration**: `backend/tests/integration/matchPowerups.us2.integration.test.js`
- **US2 frontend interaction**:
  - `frontend/src/components/matchPowerups/PowerupActivationBanner/PowerupActivationBanner.test.tsx`
  - `frontend/src/components/matchPowerups/MatchPowerupTray/MatchPowerupTray.test.tsx`

- **US3 contract**: `backend/tests/contract/matchPowerups.us3.contract.test.js`
- **US3 integration**:
  - `backend/tests/integration/matchPowerups.us3.integration.test.js`
  - `backend/tests/integration/matchPowerups.performance.integration.test.js`
- **US3 frontend state/realtime**:
  - `frontend/src/state/matchPowerupStore.test.ts`
  - `frontend/src/components/matchPowerups/PowerupActivationBanner/PowerupActivationBanner.test.tsx`

- **AT-13 automated acceptance suite**:
  - `backend/tests/acceptance/match-powerups.at-13.acceptance.test.js`

## FR Notes

- **FR-001 to FR-007**: Covered by list/activate contract tests and US1 integration/acceptance.
- **FR-008 to FR-012 + FR-016**: Covered by US2 contract/integration/acceptance rejection scenarios.
- **FR-013 to FR-015 + FR-017**: Covered by US3 contract/integration and AT-13 reconnect + conflict scenarios.
