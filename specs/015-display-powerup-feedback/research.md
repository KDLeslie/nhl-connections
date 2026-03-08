# Phase 0 Research: Display Clear Feedback for Powerup Usage (UC-15)

## Decision 1: Use one authoritative feedback outcome to drive live messaging, UI updates, and history
- **Decision**: Treat each successful powerup use as one server-authoritative feedback outcome that emits a structured event, updates affected live match state, and creates the reviewable history entry from the same runtime record.
- **Rationale**: UC-15 requires players to understand exactly what changed. A single authoritative outcome prevents the feedback message, affected UI, and history from drifting apart under real-time delivery pressure.
- **Alternatives considered**:
  - Build the live message separately from the history entry: rejected because it risks wording and state mismatches across views.
  - Let the frontend infer the feedback text from generic state diffs alone: rejected because partial effects and malformed payload recovery need explicit server-owned meaning.

## Decision 2: Reconnect with a current authoritative summary instead of replaying the original live message
- **Decision**: When a player misses a live powerup feedback event due to temporary disconnect, restore the outcome through a reconnect-time authoritative summary plus the current authoritative match snapshot.
- **Rationale**: The clarification session selected reconnect summaries over replay. This is the safer real-time pattern because it avoids duplicate or stale live-message playback and guarantees the player rejoins from current server truth.
- **Alternatives considered**:
  - Replay the original missed live message verbatim: rejected because it can appear stale or duplicate after later state changes.
  - Deliver both the original message and a reconnect summary: rejected because it adds message noise without improving correctness.

## Decision 3: Limit explicit live feedback to the initiating player and directly affected participants
- **Decision**: Deliver the explicit powerup feedback message only to the initiating player and any directly affected participant whose live match state changed because of the outcome; unaffected participants receive only the shared state update they need.
- **Rationale**: This matches the clarification session and keeps the feedback signal high without flooding every participant with unnecessary message banners. It also preserves fairness by ensuring anyone whose state changed gets the same explanation.
- **Alternatives considered**:
  - Show the explicit message only to the initiating player: rejected because directly affected participants would see unexplained state changes.
  - Show the explicit message to all participants in the match: rejected because it creates unnecessary UI noise for unaffected participants.

## Decision 4: Recover malformed payloads with fallback notice plus authoritative refresh
- **Decision**: If a client cannot safely render the structured powerup feedback payload, show a fallback notice that a powerup event occurred and immediately reconcile from authoritative match state and summary data.
- **Rationale**: UC-15 extension 2a requires the client to avoid silent failure and restore clarity. A fallback notice plus refresh is the most reliable way to preserve play continuity without trusting corrupted event details.
- **Alternatives considered**:
  - Drop the malformed event and rely on later incidental state changes: rejected because players could remain confused indefinitely.
  - Retry rendering the same malformed payload repeatedly: rejected because it does not guarantee recovery or clarity.

## Decision 5: Represent partial effects as explicit applied and unapplied effect details
- **Decision**: Model partial-effect feedback as one outcome containing explicit applied-effect and unapplied-effect details rather than a generic “partial success” label only.
- **Rationale**: UC-15 extension 4a requires the player to distinguish what happened from what did not. Explicit detail fields make the feedback testable, reusable in history, and consistent across live and reconnect views.
- **Alternatives considered**:
  - Use only a generic partial-success banner: rejected because it is too ambiguous for player comprehension and acceptance testing.
  - Split one partial effect into multiple unrelated messages: rejected because it weakens clarity and ordering.

## Decision 6: Keep feedback runtime state outside SQLite and Neo4j
- **Decision**: Store powerup feedback outcomes, participant-targeted deliveries, reconnect summaries, fallback-recovery state, and in-match history entries as session-domain runtime data; SQLite and Neo4j ownership remain unchanged.
- **Rationale**: UC-15 is about live multiplayer feedback behavior, not durable identity or graph-validation changes. Keeping runtime feedback state separate preserves the constitution’s data boundaries.
- **Alternatives considered**:
  - Persist feedback state in SQLite: rejected because it mixes transient live-match behavior into account/profile storage.
  - Persist feedback state in Neo4j: rejected because Neo4j owns NHL relationship validation rather than transient match-feedback delivery.

## Decision 7: No unresolved technical-context clarifications remain
- **Decision**: The technical context is fully resolved for planning and design; no `NEEDS CLARIFICATION` items remain before task generation.
- **Rationale**: Architecture, role behavior, reconnect policy, visibility scope, malformed-payload recovery, and data ownership are explicit in the spec and research decisions.
- **Alternatives considered**:
  - Defer reconnect-summary behavior to implementation: rejected because it materially changes contracts and test design.
