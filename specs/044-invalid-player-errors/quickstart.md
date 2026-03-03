# Quickstart: Clear Invalid Submission Errors (UC-44)

## Objective

Validate that invalid player submissions return clear, specific feedback quickly, preserve match integrity, and support recovery flows (corrected submit, temporary validation outage retry, cancellation).

## Preconditions

- Active game session exists (single-player and multiplayer scenarios where applicable).
- Submission interface is available for current turn.
- Validation dependencies are configurable for normal and unavailable states.
- Test harness can trigger invalid-connection, duplicate, blocked, and unknown-player outcomes.

## Validation Flow

### 1) Unknown player produces clear guidance (AT-44-01, AT-44-07)
1. Submit an unrecognized player value.
2. Observe rejection payload/UI feedback.

Expected:
- Submission rejected with player-not-found message.
- Guidance includes correction action (fix spelling or choose different player).

### 2) Prompt feedback timing (AT-44-02)
1. Submit invalid player.
2. Measure time until error appears.

Expected:
- Feedback visible within 2 seconds.
- No refresh or extra action required to reveal error.

### 3) State integrity on rejection (AT-44-03)
1. Capture current turn owner, chain progress, and counters.
2. Submit invalid player.
3. Re-check state.

Expected:
- State unchanged (`turnAdvanced=false`, no invalid chain/counter updates).
- Turn timer continues running (no pause/reset behavior).

### 4) Corrected submission continues flow (AT-44-04)
1. Trigger invalid rejection.
2. Submit valid corrected player during same turn context.

Expected:
- Corrected submission accepted.
- Gameplay progresses normally after acceptance.

### 5) Validation unavailable handling (AT-44-05)
1. Simulate temporary validation dependency outage.
2. Submit player.
3. Observe retry behavior and fallback prompt.

Expected:
- Validation-unavailable response returned with no state change.
- Auto-retry active for up to 30 seconds.
- If unresolved, explicit manual retry prompt displayed.

### 6) Cancel flow (AT-44-06)
1. Begin submission input.
2. Cancel before final submit.

Expected:
- No validation executed.
- No error shown.
- Match state unchanged.

### 7) Specific rejection reason coverage (AT-44-08, AT-44-09, AT-44-10)
1. Trigger invalid teammate connection.
2. Trigger duplicate player submission.
3. Trigger powerup-blocked submission.

Expected:
- Each reason appears in clear, specific message(s).
- Blocked-message includes blocking opponent display name.
- If multiple reasons apply, each reason appears as a separate message in same rejection.

### 8) Message dismissal behavior (clarified UC-44)
1. Trigger invalid rejection message.
2. Take no follow-up action.

Expected:
- Error message auto-dismisses after 3 seconds.
- Auto-dismiss does not change authoritative state.

### 9) Overlapping rejection group replacement (FR-017)
1. Trigger one invalid rejection and keep message visible.
2. Before 3-second dismissal, trigger a second invalid rejection.

Expected:
- Prior message group is replaced by the new rejection group.
- New group starts a fresh 3-second dismissal timer.
- Prior group does not remain concurrently visible.

### 10) Normalization and guidance-selection behavior (FR-018)
1. Submit value with leading/trailing spaces and case variation for a valid player.
2. Submit value that remains invalid after normalization.

Expected:
- Normalized valid submission path is evaluated correctly.
- Invalid normalized submission returns guidance classification indicating whether to correct input or choose different player.

### 11) Retry-boundary precision semantics (FR-019)
1. Trigger validation-unavailable flow and track elapsed retry time.
2. Observe behavior at exactly 30.000 seconds and just after boundary.

Expected:
- Auto-retry remains valid through exactly 30.000 seconds.
- Manual retry requirement starts immediately when elapsed time exceeds 30.000 seconds.

### 12) Operational signal availability (FR-020)
1. Trigger rejected submission and unavailable-retry terminal outcomes.
2. Query operational signal interface for submission.

Expected:
- Signals include rejection reason category.
- Signals include timer-integrity outcome (`unchanged`).
- Retry flow emits terminal signal (`recovered` or `manual_retry_required`).

## Traceability

- UC: `UCs/UC-44.md`
- SC: `SCs/SC-44.md`
- AT: `ATs/AT-44.md`
- Spec: `specs/044-invalid-player-errors/spec.md`
- Plan: `specs/044-invalid-player-errors/plan.md`
- Research: `specs/044-invalid-player-errors/research.md`
- Data model: `specs/044-invalid-player-errors/data-model.md`
- Contract: `specs/044-invalid-player-errors/contracts/invalid-player-errors-api.md`
