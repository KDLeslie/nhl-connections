# Quickstart: View Full Connection Path (UC-33)

## Objective

Verify that completed solo attempts can expose a full ordered connection path with explicit step-order readability, preserved full-sequence visibility, deterministic unavailable/cancel behavior, owned-attempt access control, and required display-time performance.

## Preconditions

- A solo-player test account/session is available (`guest_user` and/or `registered_user`).
- Test data includes:
  - one valid completed attempt with known stored path `P0 -> ... -> Pn`
  - one invalid/incomplete completed attempt
  - one valid completed attempt with temporarily unavailable retrieval dependency simulation
- Test harness can capture path display latency (`displayLatencyMs`).

## Validation Flow

### 1) Verify valid full-path display (AT-33-01)
1. Select an owned valid completed attempt.
2. Request full connection path.

Suggested commands:
- Backend targeted checks: `node --test backend/tests/unit/uc33-full-connection-path-services.test.js tests/contract/uc33-full-connection-path.contract.test.js tests/integration/uc33-full-connection-path.integration.test.js`
- Frontend targeted checks: `npm run test -w frontend -- src/services/practice/singlePlayerPracticeClient.test.ts src/components/practice/CompletionResultPanel/CompletionResultPanel.test.tsx src/pages/practice/SinglePlayerPracticePage.test.tsx`
- Full verification: `npm run test:coverage && npm run prepush`

Expected:
- Full ordered path is displayed.
- Start and end players are included.
- No extra or missing players appear.

### 2) Verify strict order preservation and full-sequence visibility (AT-33-02 + FR-005b)
1. Compare displayed sequence against stored authoritative path.
2. Confirm explicit step-order indicators are present.
3. Confirm entire sequence is visible in baseline full-path view (no hidden middle segments).

Expected:
- Display order matches stored path exactly.
- Step order indicators are explicit.
- Full sequence remains visible.

### 3) Verify readability and context detail (AT-33-03 + clarification)
1. Inspect path presentation.

Expected:
- Each step shows player name + teammate context (team and overlap season).
- Start/end are clearly identifiable.
- Long paths remain readable and are not misleadingly truncated.

### 4) Verify repeated-view consistency (AT-33-04)
1. View full path, close view, and view again.

Expected:
- Path content is identical across views.
- View actions do not modify stored attempt/path data.

### 5) Verify invalid/incomplete unavailable behavior (AT-33-05)
1. Request full path for invalid/incomplete attempt.

Expected:
- Player sees unavailable-invalid/incomplete feedback.
- No partial or misleading full path is displayed.

### 6) Verify temporary retrieval failure eligibility semantics (FR-014a)
1. Simulate temporary retrieval interruption for an otherwise valid owned attempt.
2. Request full path.

Expected:
- Player sees distinct temporary-unavailable feedback.
- Outcome indicates unchanged attempt eligibility and manual retry guidance.
- Result is not mislabeled as invalid/incomplete.
- Retry can succeed after interruption recovery.

### 7) Verify close/cancel behavior (AT-33-06)
1. Initiate full-path view and cancel before display completes.
2. Reopen and cancel during display.

Expected:
- Pre-display cancel returns to prior state with no path payload shown.
- During-display cancel closes view and keeps stored data unchanged.

### 8) Verify owned-attempt scope (clarification)
1. Request full path for another owned completed attempt (not most recent).
2. Attempt access to a non-owned attempt.

Expected:
- Any owned completed attempt is viewable.
- Non-owned attempt access is denied.

### 9) Verify performance target (SC-007)
1. Execute at least 300 valid full-path requests under normal operation.
2. Record display latency for each request.

Expected:
- At least 95% of valid full-path requests complete within 1 second.

## Traceability

- UC: `UCs/UC-33.md`
- SC: `SCs/SC-33.md`
- AT: `ATs/AT-33.md`
- Spec: `specs/033-view-connection-path/spec.md`
- Plan: `specs/033-view-connection-path/plan.md`
- Research: `specs/033-view-connection-path/research.md`
- Data model: `specs/033-view-connection-path/data-model.md`
- Contract: `specs/033-view-connection-path/contracts/full-connection-path-api.md`
- Validation results: `validations/test-results/uc33-full-connection-path.md`
