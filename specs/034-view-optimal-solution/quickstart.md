# Quickstart: View Optimal Solution (UC-34)

## Objective

Verify that completed solo games expose a valid minimum-length optimal solution for owned requests, with deterministic unavailable/cancel behavior, give-up reveal behavior, and measurable display-time performance.

## Preconditions

- Solo-player test sessions are available (`guest_user` and/or `registered_user`).
- Test data includes:
  - completed owned game with known optimal path
  - completed owned game with tied minimum-length optimal paths
  - active owned game that can be given up to reveal the optimal path
  - completed owned game where solution retrieval is unavailable
  - completed owned game with temporary retrieval interruption simulation
  - non-owned completed game id for access-control validation
- Test harness can capture solution display latency (`displayLatencyMs`).

## Validation Flow

### 1) Verify valid optimal solution display (AT-34-01)
1. Complete or select an owned completed solo game.
2. Request optimal solution.

Expected:
- Ordered optimal path is displayed.
- Start and end players are included.
- Path connects the same completed-game start/end pair.

### 2) Verify teammate validation correctness (AT-34-02)
1. Request optimal solution for known test case.
2. Validate each adjacent pair against teammate data.

Expected:
- Every adjacent pair is valid.
- No invalid teammate transitions appear.

### 3) Verify minimum-step optimality (AT-34-03)
1. Use controlled case with known minimum step count `L`.
2. Request optimal solution and count steps.

Expected:
- Displayed path uses exactly `L` steps.
- Longer-than-minimum path is never shown as optimal.

### 4) Verify tied optimal paths policy (AT-34-04)
1. Use case with multiple valid minimum-length paths.
2. Request optimal solution repeatedly.

Expected:
- Any returned path is valid and minimum-length.
- Non-optimal path is never returned.

### 5) Verify unavailable behavior (AT-34-05)
1. Simulate unavailable compute/retrieval condition.
2. Request optimal solution.

Expected:
- Unavailable feedback is shown.
- No partial/misleading optimal solution is displayed.
- Player remains in stable review flow.

### 6) Verify temporary-unavailable retry semantics
1. Simulate temporary retrieval interruption for eligible owned game.
2. Request optimal solution.

Expected:
- Distinct temporary-unavailable message appears.
- Manual retry path is presented.
- Retry can succeed after dependency recovery.

### 7) Verify cancel/close behavior (AT-34-06)
1. Initiate optimal-solution view and cancel before display.
2. Re-open and cancel during display.

Expected:
- Pre-display cancel shows no solution payload.
- During-display close returns to prior state.
- Completed-game result remains unchanged.

### 8) Verify give-up reveal behavior
1. Start an owned solo practice attempt.
2. Choose Give Up before reaching the end player.

Expected:
- The practice attempt ends immediately and no further submissions are accepted.
- The optimal solution view opens automatically.
- The ordered player chain is still numbered with clear start/end labels.

### 9) Verify clarity and completeness of presentation (AT-34-07)
1. Request optimal solution.
2. Inspect path presentation.

Expected:
- Ordered path presentation is clear.
- Start and end are identifiable.
- Player can interpret sequence without ambiguity.

### 10) Verify owner-only access control
1. Request optimal solution for owned completed game.
2. Request optimal solution for non-owned completed game.

Expected:
- Owned request succeeds when solution is available.
- Non-owned request is denied.
- Non-owned denial payload contains `solutionStatus = access_denied`, `errorCode = ownership_denied`, `pathContentDisclosed = false`, and `pathMetadataDisclosed = false`.
- Non-owned denial payload omits `optimalPath`, `minimumStepCount`, `startPlayer`, `endPlayer`, and `solutionId`.

### 11) Verify performance target (SC-007)
1. Execute at least 300 valid available-solution requests under normal operation.
2. Record `displayLatencyMs` for each request.

Expected:
- At least 95% of valid requests complete within 1 second.
- Conformance is evaluated only for owner-authorized existing completed-game requests returning `solutionStatus = available` under normal-operation scope.

## Traceability

- UC: `UCs/UC-34.md`
- SC: `SCs/SC-34.md`
- AT: `ATs/AT-34.md`
- Spec: `specs/034-view-optimal-solution/spec.md`
- Plan: `specs/034-view-optimal-solution/plan.md`
- Research: `specs/034-view-optimal-solution/research.md`
- Data model: `specs/034-view-optimal-solution/data-model.md`
- Contract: `specs/034-view-optimal-solution/contracts/optimal-solution-api.md`
