# Data Model: Take Turn Naming Valid Teammate

**Spec**: `C:\Users\Mohammad\Documents\ECE493\Project\ece493_2026w_group09\specs\006-name-valid-teammate\spec.md`

## Entities

### TurnSubmission
- **Purpose**: Player's attempt to add a name on their active turn.
- **Key attributes**: submissionId, clientSubmissionId, matchId, playerId, inputText, resolvedPlayerId (optional), createdAt, status (pending|accepted|rejected), rejectReason (optional).
- **Relationships**: On acceptance, results in a ChainEntry. Repeated deliveries with the same clientSubmissionId during the same active turn resolve to the same stored outcome.

### ChainEntry
- **Purpose**: Validated player identity appended to the chain.
- **Key attributes**: entryId, matchId, playerId, submittedByPlayerId, timestamp, orderIndex.
- **Relationships**: Belongs to a MatchSession; referenced by duplicate checks.

### DisambiguationCandidate
- **Purpose**: Identity options presented when a name is ambiguous.
- **Key attributes**: candidateId, displayName, team, season, position, birthYear.
- **Relationships**: Derived from authoritative teammate dataset.

### ValidationResult
- **Purpose**: Outcome of validation checks.
- **Key attributes**: resultId, submissionId, inputValid (true|false), teammateValid (true|false), duplicate (true|false), unavailable (true|false), reason, priorEntryId (optional), priorOrderIndex (optional).
- **Relationships**: Tied to a TurnSubmission and, when duplicate, references a ChainEntry by canonical resolved player identity.

## Validation Rules

- Input text must be non-empty, 1-60 characters, and only contain letters, spaces, hyphen, or apostrophe.
- Disambiguation is required when multiple candidates match the input name.
- Duplicate check is global across the chain and compares canonical resolved player identity rather than raw submitted text.
- Validation unavailable blocks further submissions until the service recovers.
- Same-turn retries that reuse the same clientSubmissionId must return the original outcome without creating another ChainEntry.

## State Transitions

- **TurnSubmission**: pending -> accepted | rejected
- **MatchSession**: in_progress -> paused (when no connected players remain)