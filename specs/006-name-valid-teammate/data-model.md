# Data Model: Take Turn Naming Valid Teammate

## Entities

### SubmissionAttempt
- **Purpose**: Canonical public move-submission record for the active turn.
- **Key attributes**: submissionId, matchId, turnId, participantId, submittedPlayerText, normalizedPlayerText, canonicalPlayerId (optional), submittedAt, status (`pending` | `ambiguous` | `accepted` | `rejected` | `validation_unavailable` | `canceled`).
- **Relationships**: Repeated deliveries of the same `submissionId` during the same active turn resolve to the same authoritative outcome.

### ChainEntry
- **Purpose**: Validated player identity appended to the chain after an accepted submission.
- **Key attributes**: entryId, matchId, canonicalPlayerId, submittedByParticipantId, acceptedAt, orderIndex.
- **Relationships**: Belongs to the authoritative match session and is referenced by duplicate-rejection branches.

### DisambiguationCandidate
- **Purpose**: Identity option returned when the shared submission endpoint cannot safely resolve a unique player.
- **Key attributes**: candidateId, displayName, teamDisplayName, seasonLabel, position, birthYear.
- **Relationships**: Derived from canonical player resolution and returned as part of the `ambiguous` submission outcome.

### EvidenceSummary
- **Purpose**: Stored-and-displayed validation evidence for an accepted connection.
- **Key attributes**: teamId, teamDisplayName, seasonLabel, gameType (`regular_season` | `playoff`), evidenceSource (`derived_from_nhl_game_records`).
- **Relationships**: Derived from game-level NHL source data, but persisted and exposed as the accepted team/season/game-type context for gameplay, metadata, and explanation features.

### SubmissionValidationOutcome
- **Purpose**: Authoritative result for one move submission.
- **Key attributes**: outcomeId, submissionId, validationStatus (`accepted` | `ambiguous` | `rejected` | `validation_unavailable` | `canceled`), stateChanged, turnAdvanced, reasonCategories (array), retryMode (optional).
- **Relationships**: Tied to a `SubmissionAttempt`; accepted outcomes reference one `ChainEntry` and one `EvidenceSummary`.

## Validation Rules

- Input text must be non-empty, 1-60 characters, and only contain letters, spaces, hyphen, or apostrophe before normalization.
- The shared public submission endpoint for multiplayer turn entry is `/api/matches/{matchId}/submissions`.
- Ambiguous identity resolution is handled through the same submission flow; it does not introduce a second independent turn-submission API.
- Duplicate checks compare canonical resolved player identity rather than raw submitted text.
- Accepted validation evidence is derived from NHL game-level source data, but the persisted gameplay evidence shape is `team + season + gameType`.
- Same-turn retries that reuse the same `submissionId` must return the original outcome without creating another `ChainEntry`.

## State Transitions

- **SubmissionAttempt**: `pending -> ambiguous -> accepted|rejected|validation_unavailable` or `pending -> accepted|rejected|validation_unavailable|canceled`
- **MatchSession**: `active -> paused` only when no connected participants remain eligible to continue play
