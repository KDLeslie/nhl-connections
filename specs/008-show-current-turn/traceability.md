# UC-08 Traceability Matrix

## User Story Coverage

- **US1** maps to **UCs/UC-08.md** main flow and extensions.
- **US1** validates **SC-001**, **SC-002**, **SC-003**, and **SC-004** from `spec.md` success criteria.

## Requirement to Test Mapping

- **FR-001, FR-002** -> `AT-08-01`, integration `turnIndicator.display.test.js`
- **FR-003, FR-009** -> `AT-08-02`, integration `turnIndicator.advance.test.js`
- **FR-004, FR-008, FR-009** -> `AT-08-03`, integration `turnIndicator.reconnect.test.js`
- **FR-005, FR-008** -> `AT-08-04`, integration `turnIndicator.resync.test.js`
- **FR-006** -> `AT-08-05`, integration `turnIndicator.disconnect.test.js`
- **FR-007** -> `AT-08-06`, integration `turnIndicator.spectator.test.js`

## Contract Coverage

- HTTP snapshot contract: `backend/tests/contract/turnStateSnapshot.contract.test.js`
- Realtime turn-state event contract: `backend/tests/contract/turnStateEvents.contract.test.js`

## Acceptance Automation

- Acceptance suite: `backend/tests/acceptance/turn-state.at-08.acceptance.test.js`
