# Quickstart: Validate Each Step of Connection (UC-32)

## Objective

Verify that each solo challenge step is validated authoritatively, valid steps advance chain state, invalid/canceled/dependency-unavailable paths preserve state, and feedback behavior meets clarified timing and visibility constraints.

## Preconditions

- Active solo challenge exists with known current player `P`.
- Test dataset includes:
  - one valid teammate candidate `T` for `P`
  - one recognized invalid candidate `X` for `P`
  - one unrecognized input candidate
- Test harness can simulate teammate-data transient unavailability and capture response timings.
- Active teammate-rule profile is configured and observable.

## Validation Flow

### 1) Verify active rule-profile visibility (clarified policy)
1. Start or load an active challenge.
2. Observe challenge header/submission area.

Expected:
- Active teammate-rule profile is shown at challenge start.
- Active teammate-rule profile remains visible during submission flow.

### 2) Validate recognized-player-only submission gating (clarified policy)
1. Enter/select an unrecognized player input.
2. Observe submission control state.
3. Enter/select a recognized player identity.

Expected:
- Final submit remains unavailable for unrecognized input.
- Submit becomes available only after recognized player selection.

### 3) Validate accepted teammate step (AT-32-01)
1. Submit recognized valid teammate `T` from current player `P`.

Expected:
- Step is accepted.
- Current player updates to `T`.
- Accepted chain appends `T`.
- Clear positive feedback is shown.

### 4) Validate consecutive accepted steps (AT-32-02)
1. Submit valid `P1` then valid `P2` for an active chain.

Expected:
- Each step is validated independently.
- Chain updates one accepted step at a time.
- Player can continue after each accepted step.

### 5) Validate invalid teammate rejection (AT-32-03)
1. Submit recognized non-teammate `X` from current player `P`.

Expected:
- Step is rejected as invalid connection.
- Current player remains `P`.
- Accepted chain remains unchanged.
- Corrective feedback instructs player to submit a different player.

### 6) Validate invalid-then-valid progression (AT-32-04)
1. Submit invalid `X` and confirm rejection.
2. Submit valid teammate `T`.

Expected:
- Invalid submission does not change state.
- Subsequent valid submission advances state normally.

### 7) Validate cancel-before-submit behavior (AT-32-05)
1. Begin step entry.
2. Cancel before final submit.

Expected:
- Submission attempt ends as canceled.
- No validation outcome is produced.
- Current player and accepted chain remain unchanged.

### 8) Validate clear feedback for valid/invalid outcomes (AT-32-06)
1. Submit one valid step.
2. Submit one invalid step.

Expected:
- Valid step feedback is clearly positive.
- Invalid step feedback is clearly corrective.
- State changes only for valid step.

### 9) Validate authoritative teammate-data alignment (AT-32-07)
1. Submit known true teammate pair.
2. Submit known false teammate pair.

Expected:
- Accept/reject outcomes match authoritative teammate dataset under active rule profile.

### 10) Validate transient dependency retry behavior (clarified policy)
1. Simulate teammate-data outage < 2 seconds, then recovery.
2. Submit valid step during outage window.
3. Simulate outage > 2 seconds.
4. Submit step again.

Expected:
- Short outage path resolves automatically without manual resubmission.
- Long outage path returns temporary-unavailable outcome after retry window.
- Both outage paths keep chain/current player unchanged when not accepted.

### 11) Validate feedback latency target (clarified policy)
1. Run at least 300 finalized submissions in normal conditions.
2. Capture submit time and feedback display time.

Expected:
- At least 95% of finalized submissions show feedback within 1 second.

## Traceability

- UC: `UCs/UC-32.md`
- SC: `SCs/SC-32.md`
- AT: `ATs/AT-32.md`
- Spec: `specs/032-validate-connection-steps/spec.md`
- Plan: `specs/032-validate-connection-steps/plan.md`
- Research: `specs/032-validate-connection-steps/research.md`
- Data model: `specs/032-validate-connection-steps/data-model.md`
- Contract: `specs/032-validate-connection-steps/contracts/step-validation-api.md`
