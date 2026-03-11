# Research Decisions: Immediate Teammate Validation

## Decision 1: Teammate Criteria Scope

- **Decision**: NHL-only roster overlap (team + season) defines valid teammate relationship.
- **Rationale**: Aligns with current dataset and avoids cross-league ambiguity.
- **Alternatives considered**: NHL + AHL (rejected due to data consistency risk); multi-league/global (rejected due to unclear validation rules).

## Decision 2: Evidence Storage + Display

- **Decision**: Store team + season evidence and display on demand via tooltip.
- **Rationale**: Supports integrity transparency without cluttering UI.
- **Alternatives considered**: No evidence display (rejected due to transparency loss); always display (rejected due to UI noise).

## Decision 3: Latency Target and Timeout

- **Decision**: 95% of validations within 1s; enforce 2s timeout returning "validation unavailable."
- **Rationale**: Balances responsiveness and backend query limits.
- **Alternatives considered**: 500ms target (rejected as too strict); 2s+ target (rejected as too slow for gameplay).

## Decision 4: Idempotency Key

- **Decision**: Use matchId + turnId + normalizedPlayerId as validation idempotency key.
- **Rationale**: Ensures deterministic results for identical submissions in the same turn.
- **Alternatives considered**: Client-generated request IDs (rejected due to trust boundary).

## Decision 5: Ambiguous Response Contract

- **Decision**: Return `status = ambiguous` with a disambiguation session (candidate list + expiry) and require an explicit follow-up selection call.
- **Rationale**: Prevents implicit or incorrect identity selection and keeps teammate validation deferred until a unique identity is chosen.
- **Alternatives considered**: Auto-select first candidate (rejected due to correctness risk); require client-side identity resolution only (rejected due to inconsistent results).

## Decision 6: Rate Limiting Policy Exposure

- **Decision**: Enforce per-player-per-match rate limiting before teammate lookup and surface the applied policy in responses (`limit`, `windowSeconds`, `cooldownSeconds`, `retryAfterSeconds`).
- **Rationale**: Supports integrity monitoring and gives the client deterministic backoff guidance.
- **Alternatives considered**: Server-only throttling with no explicit response (rejected due to ambiguous client behavior); global rate limits (rejected as too coarse).

## Decision 7: Error Documentation Standard

- **Decision**: Standardize error responses using an explicit error catalog with `errorCode`, `documentationId`, `retryable`, and `nextAction` fields.
- **Rationale**: Eliminates ambiguous errors, supports observability, and ensures client behavior is consistent across validation outcomes.
- **Alternatives considered**: Free-form error strings only (rejected due to inconsistent client handling).
