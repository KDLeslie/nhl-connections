# Research Decisions: Join Public Lobby

## Decision 1: Matchmaking Compatibility Criteria

- **Decision**: Matchmaking filters by region and lobby settings (rule variants, max players) before assignment.
- **Rationale**: Aligns with the spec assumption and avoids mismatched lobby experiences.
- **Alternatives considered**: Capacity-only matching (rejected due to high mismatch risk); cross-region matching (out of scope).

## Decision 2: Late-Join Policy

- **Decision**: Late-join is denied once a lobby transitions to in-progress; matchmaking resumes automatically.
- **Rationale**: Preserves fairness and aligns with the explicit out-of-scope requirement for late-join in this feature.
- **Alternatives considered**: Allow late-join within a grace window (rejected as out of scope).

## Decision 3: Duplicate Join Deduplication

- **Decision**: Deduplicate identical join requests within a 30-second idempotency window using Idempotency-Key or request hash.
- **Rationale**: Prevents duplicate lobby assignments during rapid retries while preserving fast re-entry.
- **Alternatives considered**: No deduplication (rejected due to ghost assignment risk); longer windows (rejected to avoid blocking legitimate retries).

## Decision 4: No-Lobby Outcome Options

- **Decision**: When no suitable lobby is found, return options to continue searching, create a new public lobby, or return to the main menu.
- **Rationale**: Matches the spec acceptance scenarios and keeps user control explicit.
- **Alternatives considered**: Auto-create lobby (rejected to honor explicit confirmation requirement).

## Decision 5: Connection Failure Cleanup

- **Decision**: On realtime connection failure, the assignment is marked failed and the player is not retained as a participant.
- **Rationale**: Satisfies the no-ghost-participant requirement and keeps lobby capacity accurate.
- **Alternatives considered**: Holding a temporary slot (rejected due to fairness and ghosting risk).
