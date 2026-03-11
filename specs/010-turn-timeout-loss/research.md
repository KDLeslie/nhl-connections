# Research Decisions: Turn Timeout Loss

## Decision 1: Timeout Outcome Model

- **Decision**: Use elimination model (remove timed-out player and continue; end match when winner remains).
- **Rationale**: Matches UC-10 and preserves match continuity unless a winner is determined.
- **Alternatives considered**: Immediate match end on any timeout (rejected as too abrupt for multi-player matches); manual adjudication (rejected due to operational overhead).

## Decision 2: Disconnect Grace Period

- **Decision**: No grace period; timer continues during disconnect.
- **Rationale**: Deterministic, prevents abuse, aligns with default policy in UC-10.
- **Alternatives considered**: Fixed grace period (rejected due to added complexity and potential abuse).

## Decision 3: Idempotent Timeout Resolution

- **Decision**: Use a single timeout resolution per turn with a server-side idempotency key.
- **Rationale**: Prevents duplicate eliminations under race conditions.
- **Alternatives considered**: Client-side dedupe only (rejected due to non-authoritative risk).
