# Realtime Events Contract: Turn Submission

## Channel

- **Channel**: `match/{matchId}/submission-feedback`
- **Client role**: `guest_user` or `registered_user`

## Events

### Server -> Client

- **submission_validation_result**
  - **Payload**: `submissionId`, `validationStatus`, `canonicalPlayerId` (optional), `chainEntryId` (optional), `stateChanged`, `turnAdvanced`, `nextParticipantId` (optional), `evidenceSummary` (optional), `errors` (optional), `retryContext` (optional), `disambiguation` (optional)
  - **When**: The authoritative submission pipeline resolves an accepted, ambiguous, rejected, canceled, or validation-unavailable outcome.

- **match.turn.state**
  - **Payload**: `currentParticipantId`, `mostRecentPlayer`, `timerRemainingSeconds`
  - **When**: Turn state is highlighted or updated.

- **match.turn.advance**
  - **Payload**: `nextParticipantId` (optional), `skippedParticipantIds` (optional), `paused` (`true|false`)
  - **When**: Turn advances after an accepted submission by skipping disconnected participants in seating order and pausing only if none remain connected.

### Client -> Server

- **match.turn.submit**
  - **Payload**: `submissionId`, `turnId`, `submittedPlayerText`
  - **When**: Player submits a candidate name through the shared submission endpoint.

- **match.turn.resolve_ambiguity**
  - **Payload**: `submissionId`, `candidateId`
  - **When**: Player selects a disambiguation option for a previously ambiguous submission.
