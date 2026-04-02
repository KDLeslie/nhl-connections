# Quickstart: Prevent Duplicate Player Submissions (UC-45)

## Objective

Validate deterministic duplicate prevention behavior, including FR-015 tie-break policy, FR-016 structured temporary-unavailable guidance semantics, and D-001..D-003 dependency-trigger fallback behavior.

## Preconditions

- Active game session exists.
- Submission controls are available.
- Test data includes canonical player identities already used in the same match.
- Harness can simulate dependency unavailability for canonical identity resolution and used-player record availability.

## Validation Flow

### 1) Reject duplicate submission (AT-45-01)
1. Use a match where canonical player `P` has already been accepted.
2. Submit `P` again.

Expected:
- Submission rejected as duplicate.
- Message says duplicates are not allowed and instructs submitting a different player.
- Turn/progress remains unchanged.

### 2) Accept non-duplicate submission (AT-45-02)
1. Submit canonical player `Q` not in match used-player reservation set.

Expected:
- Submission accepted.
- Progress advances normally.
- `Q` reservation is created.

### 3) Preserve state on rejection (AT-45-03)
1. Capture chain/current-player/progression state.
2. Submit duplicate.
3. Compare post-rejection state.

Expected:
- Captured progression fields are unchanged.

### 4) Duplicate message clarity (AT-45-04)
1. Submit duplicate.
2. Inspect player-facing rejection text.

Expected:
- Non-technical wording and explicit corrective guidance.

### 5) Fail closed on dependency unavailability (AT-45-05)
1. Simulate unavailability of canonical identity dependency (D-001) or used-player record dependency (D-002).
2. Submit any player.

Expected:
- Submission rejected as unavailable (`503` contract path).
- D-003 fallback policy applies.
- Structured FR-016 guidance is present with all required fields.

### 6) Cancel before validation (AT-45-06)
1. Start a submission.
2. Cancel before finalize.

Expected:
- No duplicate validation runs.
- No duplicate-related error is shown.
- State remains unchanged.

### 7) Duplicate persistence across multiple moves (AT-45-07)
1. Accept `A`.
2. Accept `B`.
3. Submit `A` again.

Expected:
- Third submission rejected as duplicate.

### 8) FR-015 deterministic tie-break verification
1. Two participants submit same unused canonical player near-simultaneously.
2. Capture `serverAcceptedAt`, `submissionId`, and rejection metadata.

Expected:
- Winner determined by earliest `serverAcceptedAt`.
- If timestamp granularity ties, lexicographically smaller `submissionId` wins.
- Losing submission(s) rejected as duplicate with tie-break metadata.

### 9) FR-016 structured unavailable guidance verification
1. Trigger unavailable rejection.
2. Inspect response payload `guidance` object.

Expected:
- `reasonCode/reasonText` present.
- `nextStepCode/nextStepText` present and indicates immediate retry.
- `stateExpectationCode/stateExpectationText` present and indicates unchanged match progress.

### 10) D-001..D-003 dependency/fallback visibility verification
1. Query dependency evaluation for a submission.
2. Compare dependency statuses and fallback outcomes.

Expected:
- Dependency statuses are explicit.
- Fallback applied whenever any required dependency is unavailable.
- Fallback policy is fail-closed and aligns with unavailable rejection outcome.

Implementation hint:
- Use `GET /api/matches/{matchId}/submissions/{submissionId}/dependency-evaluation` to read the dependency record.

### 11) SC-006 latency verification
1. Collect at least 200 duplicate rejection events in normal operation.
2. Measure elapsed time from finalized submission receipt to first visible rejection feedback.

Expected:
- At least 95% of events are under 100 ms.

## Traceability

- UC: `UCs/UC-45.md`
- SC: `SCs/SC-45.md`
- AT: `ATs/AT-45.md`
- Spec: `specs/045-prevent-duplicate-submissions/spec.md`
- Plan: `specs/045-prevent-duplicate-submissions/plan.md`
- Research: `specs/045-prevent-duplicate-submissions/research.md`
- Data model: `specs/045-prevent-duplicate-submissions/data-model.md`
- Contract: `specs/045-prevent-duplicate-submissions/contracts/duplicate-player-submission-api.md`
