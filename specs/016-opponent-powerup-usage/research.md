# Phase 0 Research: Show Opponent Powerup Usage (UC-16)

## Decision 1: Emit opponent usage visibility only from successful authoritative outcomes
- **Decision**: Create opponent powerup visibility from one server-authoritative usage outcome that exists only after powerup validation succeeds and the gameplay effect is applied.
- **Rationale**: UC-16 requires opponents to see actual successful use, not attempts. Anchoring visibility to the accepted outcome prevents false notices and keeps the displayed effect aligned with authoritative match state.
- **Alternatives considered**:
  - Emit a notice when activation is requested: rejected because rejected attempts would appear as successful opponent use.
  - Let clients infer usage only from changed shared state: rejected because opponents need explicit actor-and-effect clarity, not guesswork.

## Decision 2: Use reconnect-time summaries rather than replaying missed live notices
- **Decision**: When a participant misses an opponent usage notice due to temporary disconnect, restore awareness through a reconnect-time summary paired with current authoritative match state.
- **Rationale**: The clarification session selected reconnect summaries over replay. This avoids stale or duplicated live messaging after later turns or powerup uses have already changed the match.
- **Alternatives considered**:
  - Replay the original live notice verbatim: rejected because it can misrepresent current context after subsequent updates.
  - Show no separate recovery notice and rely only on the state snapshot: rejected because the player may not know which opponent powerup caused the change.

## Decision 3: Keep rapid-sequence successful uses as separate ordered notices
- **Decision**: Represent close-together successful opponent powerup uses as separate ordered notices tied to ascending authoritative state versions.
- **Rationale**: The clarification session selected separate notices in accepted-outcome order. This preserves strategic readability and gives tests a clean ordering rule for back-to-back updates.
- **Alternatives considered**:
  - Replace earlier notices with the latest one: rejected because one valid use could become invisible.
  - Merge close-together uses into a combined summary: rejected because separate actor/effect outcomes become ambiguous.

## Decision 4: Provide text fallback when richer presentation cannot render
- **Decision**: If a receiving client cannot render the richer opponent-usage presentation, degrade to a text-only notice containing the opponent identity and gameplay effect.
- **Rationale**: UC-16 extension 4a requires usage to remain visible even when animation or rich presentation fails. Text fallback preserves the required gameplay meaning with the lowest rendering dependency.
- **Alternatives considered**:
  - Drop the notice and rely on changed state only: rejected because the cause of the change becomes unclear.
  - Retry richer rendering until success: rejected because the player may miss timely information during active play.

## Decision 5: Restrict live visibility to active participants and keep admin access non-live only
- **Decision**: Deliver live opponent usage notices only to active match participants, while `admin` access is limited to approved non-live review records.
- **Rationale**: The clarification session selected non-live-only admin access. This keeps gameplay information scoped to current participants and avoids creating privileged live-observer paths that bypass player-facing rules.
- **Alternatives considered**:
  - Allow admins to receive live notices: rejected because it expands live gameplay visibility beyond match participants.
  - Deny admins any review access: rejected because operational review and dispute investigation may still need non-live records.

## Decision 6: Keep exact opponent inventory undisclosed in this feature
- **Decision**: Opponent usage notices disclose who used a powerup and what it did, but they do not reveal an exact remaining opponent inventory count.
- **Rationale**: UC-16’s open issue is resolved in the spec by allowing inference from visible use events without introducing a new exact-count disclosure rule. This keeps the feature focused on transparency of usage, not full inventory revelation.
- **Alternatives considered**:
  - Show exact remaining opponent counts in each notice: rejected because it expands scope into inventory disclosure and changes match information balance.
  - Hide all opponent use information beyond generic state changes: rejected because it violates the use case’s transparency goal.

## Decision 7: Keep runtime visibility state outside SQLite and Neo4j
- **Decision**: Store opponent usage outcomes, delivery ordering metadata, reconnect summaries, and non-live review records as session-domain runtime data while leaving SQLite and Neo4j ownership unchanged.
- **Rationale**: UC-16 changes live multiplayer visibility behavior, not identity/profile persistence or NHL graph validation ownership. Keeping this state runtime-scoped preserves the constitution’s data-boundary rules.
- **Alternatives considered**:
  - Persist notices in SQLite: rejected because it mixes transient match-visibility behavior into account and leaderboard storage.
  - Persist notices in Neo4j: rejected because Neo4j owns NHL relationship validation, not live multiplayer message delivery.

## Decision 8: No unresolved technical-context clarifications remain
- **Decision**: The technical context is fully resolved for planning and design; no `NEEDS CLARIFICATION` items remain before task generation.
- **Rationale**: Architecture, role behavior, reconnect policy, ordering, fallback behavior, and data ownership are explicit in the spec and research decisions.
- **Alternatives considered**:
  - Defer ordering and reconnect policy to implementation: rejected because they materially change contracts, data model, and test design.
