# Turn Flow (UC-06)

## Overview

The `TurnSubmissionPanel` sends submissions to `POST /api/matches/{matchId}/submissions`.
If the result is ambiguous, it sends `POST /api/matches/{matchId}/submissions/{submissionId}/resolve-ambiguity`.

## Result States

- `accepted`: chain updates once and turn advances (or pauses when no connected players remain).
- `ambiguous`: user must pick one candidate identity.
- `rejected` / `rejected_no_evidence`: chain stays unchanged and player remains on turn.
- `validation_unavailable`: submissions are blocked until recovery is declared.

## Realtime Sync

The client listens for:

- `submission_validation_result`
- `match.turn.state`
- `match.turn.advance`

These events keep submission feedback and turn indicators synchronized for all participants.
