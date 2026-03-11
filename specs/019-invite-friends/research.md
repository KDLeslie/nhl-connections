# Research Decisions: Invite Friends to Lobby

## Decision 1: Invite Delivery Channels

- **Decision**: Use in-app and push notifications when available.
- **Rationale**: Matches the clarified requirement and provides timely social coordination without email dependency.
- **Alternatives considered**: In-app only (rejected due to missed invites); email (out of scope).

## Decision 2: Invite Acceptance Slot Reservation

- **Decision**: Reserve a lobby slot for 2 minutes after invite acceptance.
- **Rationale**: Reduces race conditions while minimizing capacity lockout time.
- **Alternatives considered**: No reservation (rejected due to race failures); reserve on invite send (rejected due to long lockouts).

## Decision 3: Invite Expiration

- **Decision**: Invites expire after 24 hours and are invalid afterward.
- **Rationale**: Limits stale invites and aligns with acceptance scenarios.
- **Alternatives considered**: No expiration (rejected due to stale/abuse risk); shorter expiry (rejected due to offline friend use cases).

## Decision 4: Offline Invite Handling

- **Decision**: Offline invites are queued for next login within the invite expiry window.
- **Rationale**: Supports offline friends while keeping expiration enforced.
- **Alternatives considered**: Reject offline invites (rejected due to social play impact).

## Decision 5: Invite Permission Scope

- **Decision**: Host and members with explicit invite permission can send invites.
- **Rationale**: Balances host control and flexibility for team coordination.
- **Alternatives considered**: Host-only invites (rejected as too restrictive).
