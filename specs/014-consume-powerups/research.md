# Phase 0 Research: Consume Powerups on Use (UC-14)

## Decision 1: Finalize accepted powerup use as one authoritative server-side boundary
- **Decision**: Treat a successful powerup use as one server-authoritative finalization boundary that verifies remaining uses, applies the effect, decrements inventory exactly once, records the match-log event, and then publishes the updated count.
- **Rationale**: UC-14's main flow requires these steps to succeed together as one authoritative outcome so players never observe a granted effect without the corresponding consumption record and count change.
- **Alternatives considered**:
  - Client-side decrement after receiving the effect: rejected because it weakens authoritative integrity and risks divergent counts.
  - Deferred background decrement after effect application: rejected because it creates an avoidable mismatch window and complicates fairness guarantees.

## Decision 2: Roll back tentative effects when post-application finalization fails
- **Decision**: If finalization fails after a tentative effect is applied, roll back the tentative effect, leave the remaining count unchanged, record a recovery incident, and alert operations.
- **Rationale**: The clarification session for UC-14 selected rollback as the preferred consistency policy. This preserves fairness by avoiding any unearned gameplay advantage when consumption cannot be completed cleanly.
- **Alternatives considered**:
  - Keep the effect and force consumption: rejected because it exposes players to hidden state correction risk if later recording/logging still fails.
  - Pause the match until manual resolution: rejected because it adds operational coupling and user-facing disruption beyond UC-14 scope.

## Decision 3: Use activation outcome identity as the exact-once decrement guard
- **Decision**: Bind decrement finalization to a single authoritative activation/consumption outcome identity so duplicate delivery, reconnect, or client retry cannot decrement the same accepted use more than once.
- **Rationale**: UC-14 explicitly requires at-most-once consumption behavior. An authoritative finalization identity keeps retry behavior safe without relying on clients to suppress duplicates correctly.
- **Alternatives considered**:
  - Trust the client not to resubmit accepted actions: rejected because reconnects and transport retries are expected in live multiplayer systems.
  - Compare only timestamps to detect duplicates: rejected because ordering alone does not prove semantic uniqueness of a finalized use.

## Decision 4: Keep counts, outcomes, and incidents in session-domain runtime scope
- **Decision**: Store in-match remaining counts, finalized outcomes, match-log references, and recovery incidents as session-domain runtime data; SQLite and Neo4j ownership remain unchanged.
- **Rationale**: UC-14 is about live match behavior. Durable identity/profile concerns remain in SQLite and canonical NHL relationship data remains in Neo4j. The feature does not justify moving runtime inventory finalization into either store.
- **Alternatives considered**:
  - Persist consumption state in SQLite: rejected because it mixes transient live-match behavior into account/profile storage.
  - Persist consumption state in Neo4j: rejected because Neo4j owns graph validation, not transient match runtime state.

## Decision 5: Surface finalized inventory outcomes through the existing activation interface plus live updates
- **Decision**: Represent UC-14 externally by extending the participant-scoped activation interface to return finalized consumption outcomes and by publishing live inventory update or rollback-recovery events to affected participants.
- **Rationale**: The user action in scope is still "activate a powerup." Extending the same participant-scoped surface keeps contracts coherent with UC-13 while making UC-14's consumption semantics explicit.
- **Alternatives considered**:
  - Introduce a separate client-triggered "consume now" endpoint: rejected because consumption is not a second user action; it is part of activation finalization.
  - Hide rollback outcome in server logs only: rejected because FR-009 requires a player-visible final outcome after recovery handling.

## Decision 6: Participant roles may trigger powerup consumption; admin may review incidents only outside gameplay paths
- **Decision**: Only `registered_user` and `guest_user` match participants can trigger player-scoped powerup consumption through activation. `admin` may review alerts or incidents through broader platform tooling outside this gameplay interface, but cannot force or bypass consumption.
- **Rationale**: This preserves competitive integrity and aligns UC-14 to the constitution's RBAC model without inventing a privileged gameplay path.
- **Alternatives considered**:
  - Allow `admin` to finalize or override consumption during live play: rejected because it creates an out-of-scope privileged gameplay action.
  - Restrict powerup consumption to registered players only: rejected because the platform must support guest-player flows.

## Decision 7: No unresolved technical-context clarifications remain
- **Decision**: The technical context is fully resolved for planning and design; no unresolved clarification items remain before task generation.
- **Rationale**: Architecture, data ownership, finalization policy, role behavior, and interface direction are explicit in the spec and research decisions.
- **Alternatives considered**:
  - Defer exact-once decrement semantics to implementation: rejected because it materially affects the contract and data model.
