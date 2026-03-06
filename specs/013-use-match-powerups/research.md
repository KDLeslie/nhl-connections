# Phase 0 Research: Use Powerups During a Match (UC-13)

## Decision 1: Use a participant-scoped activation interface plus live match updates
- **Decision**: Model in-match powerup use as a participant-scoped activation request submitted to the backend, with resulting authoritative state changes distributed over the existing live match channel.
- **Rationale**: This keeps selection and validation semantics explicit, matches the server-authoritative constitution, and cleanly separates player intent submission from resulting state propagation.
- **Alternatives considered**:
  - Client-only activation handling: rejected because it breaks authoritative gameplay integrity.
  - Powerup-specific ad hoc endpoints per effect type: rejected because it fragments validation and increases contract drift risk.

## Decision 2: Keep activation state in session-domain runtime scope
- **Decision**: Treat in-match powerup availability, activation attempts, accepted/rejected outcomes, and reconnect synchronization state as session-domain runtime data; SQLite and Neo4j ownership remain unchanged.
- **Rationale**: UC-13 concerns live match behavior, not durable identity/profile storage or canonical NHL graph ownership. Keeping the feature runtime-scoped preserves the constitution’s data boundaries.
- **Alternatives considered**:
  - Persist activation state in SQLite: rejected because it would mix live match behavior into identity/account storage.
  - Persist activation state in Neo4j: rejected because Neo4j remains responsible for NHL graph validation, not transient match runtime state.

## Decision 3: Reconnect resynchronization uses the latest authoritative snapshot only
- **Decision**: A reconnecting affected client receives the latest authoritative match snapshot needed to resume play, not a replay of missed powerup events.
- **Rationale**: This is the smallest design that fully satisfies UC-13 extension 5a, avoids dragging later feedback/history concerns into this feature, and reduces resync complexity.
- **Alternatives considered**:
  - Replay all missed powerup events: rejected because it broadens scope into event-history behavior.
  - Snapshot plus event digest: rejected because UC-13 only requires authoritative resynchronization, not history reconstruction.

## Decision 4: Participant roles may activate; admin has no gameplay bypass
- **Decision**: Only `registered_user` and `guest_user` participants in the active match may activate powerups or receive participant-scoped activation responses; `admin` may observe or review system behavior only where broader platform policy already allows it, but cannot activate on behalf of a player.
- **Rationale**: This preserves competitive integrity and aligns the feature with the constitution’s explicit RBAC model and the spec’s no-bypass gameplay rule.
- **Alternatives considered**:
  - Allow admin-triggered activation for moderation: rejected because it would create a privileged gameplay path not supported by the use case.
  - Restrict activation to registered users only: rejected because the platform must support guest-player flows.

## Decision 5: Default timing and conflict rules come from clarified spec policy
- **Decision**: If a powerup does not define a custom timing window, it is usable only during the requesting player’s active turn before timer expiry; when conflicting requests arrive nearly simultaneously, the first valid server-received request wins.
- **Rationale**: These clarified rules remove ambiguity from validation design and give implementation and testing a deterministic baseline.
- **Alternatives considered**:
  - Allow use at any time in an active match: rejected because it increases timing disputes and weakens turn-based integrity.
  - Cancel all conflicting requests: rejected because it creates unnecessary deadlock and diverges from the clarified spec.

## Decision 6: Canonical NHL graph validation applies only to graph-sensitive powerups
- **Decision**: Canonical NHL player/teammate relationship validation is required only for powerups whose effects or target rules depend on NHL relationship data; utility powerups that do not depend on that data are validated against current authoritative match state only.
- **Rationale**: This preserves Neo4j’s role without inventing unnecessary graph lookups for every powerup and removes ambiguity from the contract and data model.
- **Alternatives considered**:
  - Require graph validation for every powerup: rejected because many utility powerups do not need NHL relationship data.
  - Omit graph-validation scope entirely: rejected because reviewers would have to infer whether Neo4j participation is mandatory.

## Decision 7: No unresolved technical-context clarifications remain
- **Decision**: The technical context is fully resolved for planning and design; no remaining `NEEDS CLARIFICATION` items are required before task generation.
- **Rationale**: Architecture, security, real-time behavior, storage boundaries, and contract direction are all now explicit.
- **Alternatives considered**:
  - Defer reconnect or RBAC decisions to implementation tasks: rejected because they materially affect the data model and contracts.
