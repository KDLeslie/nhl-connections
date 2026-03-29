# Quickstart: View Number of Steps in Solution (UC-31)

## Objective

Validate solo-player solution step-count display behavior after completion, including correctness, immediacy, repeated-view consistency, and unavailable-state handling.

## Implemented Surface Note

The current implementation exposes UC-31 through the existing single-player practice completion flow:

- Completing submission responses include `completionResult.stepCount`.
- Restored practice-state reads (`GET /api/practice/single-player/{practiceAttemptId}`) return the same `completionResult.stepCount` for completed attempts.
- The UI presents the value in the existing completion panel with the label `Your Steps`.

## Preconditions

- Solo practice/session flow is accessible for guest or registered user.
- A valid challenge attempt can be completed and stored.
- Test harness can simulate invalid/incomplete attempts and temporary read-unavailable conditions.
- Session ownership checks are active for attempt-scoped reads.

## Validation Flow

### 1) View step count after valid completion (AT-31-01)
1. Complete a valid solo challenge connection.
2. Use the current completion results panel (or restore the completed practice attempt) to view the step details.

Expected:
- Stored completed solution is read.
- Step count is shown with clear label (e.g., `Your Steps: N`).

### 2) Verify displayed count matches stored solution (AT-31-02)
1. Prepare a completed attempt with known expected `N`.
2. Read the completed practice state or the completing submission response.

Expected:
- Displayed step count equals expected `N` from stored path.

### 3) Verify immediate availability after completion (AT-31-03)
1. Complete challenge.
2. Immediately read the completion results panel or completed practice state.

Expected:
- Step count is available without restart/reload.
- For normal operating conditions, response returns within 500 ms for valid completed attempt.

### 4) Verify repeated-view consistency (AT-31-04)
1. Request solution details and note `N`.
2. Request solution details again.

Expected:
- Step count remains `N` across repeated views.
- View operation does not modify completed solution data.

### 5) Verify unavailable handling for invalid/incomplete attempts (AT-31-05)
1. Use invalid or incomplete attempt.
2. Confirm the practice attempt remains incomplete and that no completion results panel appears.

Expected:
- Existing rejection or in-progress guidance remains visible.
- No numeric step count is shown.

### 6) Verify readability of displayed result (AT-31-06)
1. Complete valid challenge and request details.
2. Inspect label and number presentation.

Expected:
- Step count is clearly readable.
- Label unambiguously indicates step meaning.

### 7) Verify bounded auto-retry on temporary read unavailability (Clarifications FR-011..FR-013)
1. Simulate immediate post-completion temporary read unavailability.
2. Request solution details.

Expected:
- Current implementation keeps the completion snapshot immediately available from the completing submission through the follow-up read surface.
- Equivalent follow-up reads resolve within 1 second from the initial request in the automated harness.
- Final response never shows an incorrect numeric count.

### 8) Verify repeated unavailable-result stability under unchanged conditions (FR-015)
1. Prepare an attempt state that deterministically returns an unavailable outcome (for example unchanged invalid/incomplete/missing condition).
2. Send rapid repeated solution-details requests without changing attempt/dependency conditions.

Expected:
- Each response preserves the same incomplete/no-completion-result semantics.
- Responses do not degrade into conflicting available/unavailable results under the same conditions.
- No numeric step count is shown in any unavailable response.

### 9) Verify positive-only step-count constraint (FR-014)
1. Request solution details for completed attempts, including single-step completion cases.

Expected:
- Any available step count is a positive whole number (`>=1`).
- `0` and negative values are never returned as available step count.

## Traceability

- UC: `UCs/UC-31.md`
- SC: `SCs/SC-31.md`
- AT: `ATs/AT-31.md`
- Spec: `specs/031-view-solution-steps/spec.md`
- Plan: `specs/031-view-solution-steps/plan.md`
- Research: `specs/031-view-solution-steps/research.md`
- Data model: `specs/031-view-solution-steps/data-model.md`
- Contract: `specs/031-view-solution-steps/contracts/solution-step-details-api.md`
