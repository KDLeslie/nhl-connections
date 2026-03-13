# Data Model: Immediate Teammate Validation

**Spec**: `C:\Users\Mohammad\Documents\ECE493\Project\ece493_2026w_group09\specs\011-teammate-validation\spec.md`

## Entities

### ValidationRequest
- **Purpose**: Canonical record of a teammate validation attempt.
- **Key attributes**: requestId, matchId, turnId, submittedName, normalizedName, requesterParticipantId, submittedAt, idempotencyKey, clientRequestId (optional).

### ValidationOutcome
- **Purpose**: Deterministic validation result for a request.
- **Key attributes**: outcomeId, requestId, status (`valid` | `invalid` | `ambiguous` | `unavailable` | `rate_limited`), reasonCode, errorCode, retryable, nextAction, resolvedAt.
- **Relationships**: May include TeammateEvidence, DisambiguationSession reference, or RateLimitSnapshot.

### DisambiguationSession
- **Purpose**: Tracks ambiguous-name resolution until a unique identity is selected.
- **Key attributes**: disambiguationId, matchId, turnId, submittedName, normalizedName, candidateCount, expiresAt, status (`pending` | `resolved` | `expired`).
- **Relationships**: Owns DisambiguationCandidate list; referenced by ValidationOutcome when status is `ambiguous`.

### DisambiguationCandidate
- **Purpose**: Identity option presented for ambiguous names.
- **Key attributes**: candidateId, displayName, team, season, position, birthYear, league.
- **Relationships**: Belongs to DisambiguationSession.

### TeammateEvidence
- **Purpose**: Evidence metadata for a valid teammate link.
- **Key attributes**: teamName, seasonRange, league (`NHL`), dataSource.

### RateLimitPolicy
- **Purpose**: Declarative policy for submission throttling.
- **Key attributes**: scope (`player_match`), limit, windowSeconds, cooldownSeconds, enforcement (`reject`), retryAfterSecondsBasis (`cooldownRemaining`).

### RateLimitState
- **Purpose**: Runtime counters enforcing policy.
- **Key attributes**: requesterParticipantId, matchId, windowStartedAt, submissionCount, cooldownUntil.

### RateLimitSnapshot
- **Purpose**: Response payload capturing applied throttling policy at decision time.
- **Key attributes**: scope, limit, windowSeconds, cooldownSeconds, retryAfterSeconds, currentCount, remainingInWindow.

### ValidationErrorCatalogEntry
- **Purpose**: Canonical error documentation reference.
- **Key attributes**: errorCode, httpStatus, reasonCode, defaultMessage, retryable, nextAction, documentationId.

## Validation Rules

- Normalize input (trim, case fold, remove diacritics if applicable) before identity resolution.
- Resolve to a unique player identity; if multiple matches exist, create a DisambiguationSession and return `status = ambiguous`.
- Enforce rule constraints (no duplicates, not same as last player, not banned) before teammate validation.
- Apply rate limit policy before teammate query; if exceeded, return `status = rate_limited` with RateLimitSnapshot.
- If dataset is unavailable or query exceeds 2 seconds, return `status = unavailable` with `reasonCode = validation_unavailable`.
- If relationship exists only in unsupported leagues, return `status = invalid` with `reasonCode = unsupported_league`.
- Validation outcomes are deterministic and idempotent by idempotencyKey.
- All error responses must map to a ValidationErrorCatalogEntry.

## State Transitions

- **ValidationRequest**: created -> resolved (via ValidationOutcome).
- **DisambiguationSession**: pending -> resolved | expired.
- **RateLimitState**: active window -> cooldown (on violation) -> active window.
