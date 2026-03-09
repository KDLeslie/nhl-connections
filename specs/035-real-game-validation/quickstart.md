# Quickstart: Validate Real NHL Connections (UC-35)

## Objective

Validate that active-match connection submissions are accepted only with real NHL game evidence, rejected when no qualifying overlap exists, blocked when player identity is ambiguous, and failed closed when validation access is unavailable.

## Preconditions

- Active match session exists.
- Submission controls are available to an active participant.
- Test data includes:
  - one player pair with qualifying regular season or playoff NHL overlap for the same team
  - one player pair with no qualifying overlap
  - one submitted name that maps to multiple player identities
  - one environment path that can simulate NHL validation-source unavailability

## Validation Flow

### 1) Accept evidence-backed connection (AT-35-01)
1. Start from an active turn with current player `A`.
2. Submit player `B` where `A` and `B` appeared in the same regular season or playoff NHL game for the same team.

Expected:
- Submission is accepted.
- System retrieves candidate evidence and checks NHL game records before acceptance.
- Chain advances to `B`.
- Evidence reference is recorded.

### 2) Verify accepted evidence rule
1. Inspect the accepted submission's evidence reference.

Expected:
- Evidence points to one NHL game and one team.
- Recorded game type is `regular_season` or `playoff`.
- Acceptance is not based on roster-only or non-NHL overlap.

### 3) Reject unsupported connection (AT-35-02)
1. Submit player `C` where the current player and `C` have no qualifying overlap.

Expected:
- Submission is rejected as invalid.
- Clear invalid-connection feedback is shown.
- Chain does not advance.

### 4) Resolve ambiguous player identity (AT-35-03)
1. Submit a displayed player name that matches multiple player identities.
2. Allow canonical identity resolution to run.

Expected:
- Validation proceeds only if one canonical identity is resolved safely.
- No incorrect acceptance or rejection occurs while identity remains unresolved.

### 5) Block unresolved ambiguous identity
1. Submit an ambiguous name that cannot be resolved to one canonical player.

Expected:
- Submission is blocked.
- Match state remains unchanged.
- Feedback explains that validation cannot continue until identity is unambiguous.

### 6) Fail closed when validation source is unavailable (AT-35-04)
1. Simulate temporary NHL validation-source outage.
2. Submit any connection requiring validation.

Expected:
- Submission returns temporary-unavailable outcome.
- Match state remains stable and unadvanced.
- Retry is allowed after service recovery.

### 7) Retry after recovery
1. Restore validation-source availability.
2. Resubmit the previously unavailable move.

Expected:
- Submission is evaluated normally under the same evidence rules.
- Prior unavailable result is not treated as accepted.

### 8) SC-006 latency verification
1. Execute at least 300 validation attempts under normal operation with evidence access available.
2. Measure elapsed time from authoritative submission receipt to final accepted or rejected outcome.

Expected:
- At least 95% of attempts complete within 2 seconds.

## Traceability

- UC: `UCs/UC-35.md`
- SC: `SCs/SC-35.md`
- AT: `ATs/AT-35.md`
- Spec: `specs/035-real-game-validation/spec.md`
- Plan: `specs/035-real-game-validation/plan.md`
- Research: `specs/035-real-game-validation/research.md`
- Data model: `specs/035-real-game-validation/data-model.md`
- Contract: `specs/035-real-game-validation/contracts/real-game-validation-api.md`
