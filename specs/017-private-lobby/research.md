# Research Decisions: Create Private Lobby

## Decision 1: Lobby ID & Invite Code Generation

- **Decision**: Use server-generated unique lobby IDs and invite codes with collision detection and regeneration on conflict.
- **Rationale**: Ensures uniqueness without client trust and supports retryable collision handling.
- **Alternatives considered**: Client-generated IDs (rejected due to trust); deterministic hash from settings (rejected due to collision risk).

## Decision 2: Invite Regeneration Semantics

- **Decision**: Allow host to regenerate invite code/link before match start; regeneration invalidates the previous invite.
- **Rationale**: Enables recovery from accidental sharing while keeping scope pre-match.
- **Alternatives considered**: No regeneration (rejected due to poor recovery); regeneration during match (rejected as out-of-scope).

## Decision 3: Host Disconnect Grace Window

- **Decision**: Retain lobby for a 10-minute grace window when host disconnects before match start; expire after window if no reconnection.
- **Rationale**: Balances recovery with cleanup of abandoned lobbies.
- **Alternatives considered**: Immediate close (rejected as too strict); indefinite keep (rejected due to resource leakage).

## Decision 4: Private Lobby Visibility

- **Decision**: Private lobbies never appear in public matchmaking lists and require a valid invite code/link to access.
- **Rationale**: Enforces privacy and aligns with acceptance tests.
- **Alternatives considered**: Optional public listing (rejected as conflicting with private-only intent).
