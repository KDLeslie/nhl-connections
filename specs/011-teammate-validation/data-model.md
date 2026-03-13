# Data Model: Immediate Teammate Validation

## Entities

### ValidationRequest
- **Purpose**: Canonical validation stage within the shared submission pipeline.
- **Key attributes**: submissionId, matchId, turnId, submittedName, normalizedName, requesterParticipantId, submittedAt, idempotencyKey.

### ValidationOutcome
- **Purpose**: Deterministic validation result attached to one shared move submission.
- **Key attributes**: outcomeId, submissionId, status (`accepted` | `rejected` | `ambiguous` | `validation_unavailable` | `rate_limited`), reasonCode, retryable, nextAction, resolvedAt.
- **Relationships**: May include `TeammateEvidence`, `DisambiguationSession`, or `RateLimitSnapshot`.

### DisambiguationSession
- **Purpose**: Tracks ambiguous-name resolution until a unique identity is selected through the shared submission flow.
- **Key attributes**: disambiguationId, submissionId, matchId, turnId, submittedName, normalizedName, candidateCount, expiresAt, status (`pending` | `resolved` | `expired`).

### DisambiguationCandidate
- **Purpose**: Identity option presented for ambiguous names.
- **Key attributes**: candidateId, displayName, teamDisplayName, seasonLabel, position, birthYear.

### TeammateEvidenceSource
- **Purpose**: Internal game-level source evidence used to determine whether a connection qualifies.
- **Key attributes**: sourceRecordId, currentPlayerId, submittedCanonicalPlayerId, sourceGameId, teamId, seasonLabel, gameType (`regular_season` | `playoff`), sourceStatus (`candidate` | `qualifying` | `non_qualifying`).

### TeammateEvidence
- **Purpose**: Persisted gameplay evidence summary for accepted submissions.
- **Key attributes**: teamId, teamDisplayName, seasonLabel, gameType (`regular_season` | `playoff`), evidenceSource (`derived_from_nhl_game_records`).
- **Relationships**: Derived from one or more qualifying `TeammateEvidenceSource` records and reused by UC-35, UC-36, and UC-39.

### RateLimitPolicy
- **Purpose**: Declarative policy for submission throttling.
- **Key attributes**: scope (`participant_match`), limit, windowSeconds, cooldownSeconds, enforcement (`reject`), retryAfterSecondsBasis (`cooldownRemaining`).

### RateLimitState
- **Purpose**: Runtime counters enforcing policy.
- **Key attributes**: requesterParticipantId, matchId, windowStartedAt, submissionCount, cooldownUntil.

### RateLimitSnapshot
- **Purpose**: Response payload capturing applied throttling policy at decision time.
- **Key attributes**: scope, limit, windowSeconds, cooldownSeconds, retryAfterSeconds, currentCount, remainingInWindow.

### ValidationErrorCatalogEntry
- **Purpose**: Canonical documentation reference for shared submission-validation error branches.
- **Key attributes**: errorCode, httpStatus, reasonCode, defaultMessage, retryable, nextAction, documentationId.

## Validation Rules

- Normalize input (trim, case fold, remove diacritics if applicable) before identity resolution.
- Resolve to a unique player identity; if multiple matches exist, create a `DisambiguationSession` and return `status=ambiguous`.
- Enforce rule constraints (no duplicates, not same as last player, not banned) before teammate validation.
- Apply rate-limit policy before teammate query; if exceeded, return `status=rate_limited` with `RateLimitSnapshot`.
- Use NHL game-level source data to determine whether both players appeared in the same NHL game for the same team.
- Persist only the derived `team + season + gameType` evidence summary for accepted gameplay outcomes.
- If the validation dependency is unavailable or query exceeds 2 seconds, return `status=validation_unavailable`.
- Validation outcomes are deterministic and idempotent by `idempotencyKey`.

## State Transitions

- **ValidationRequest**: `created -> resolved`
- **DisambiguationSession**: `pending -> resolved | expired`
- **RateLimitState**: `active_window -> cooldown -> active_window`
