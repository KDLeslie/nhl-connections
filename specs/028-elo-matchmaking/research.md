# Phase 0 Research: Match Players Using ELO (UC-28)

## Decision 1: Keep persistent rating ownership in SQLite-backed account or profile data
- **Decision**: Retrieve established, provisional, or unrated competitive rating context only through the account or profile boundary owned by SQLite, while treating queue state, search widening, reservations, and assignment attempts as session-domain runtime data.
- **Rationale**: UC-28 is about using existing competitive ratings to choose fair matches, not creating new persistent rating records during match formation. This preserves the constitution's data-ownership split and aligns with earlier ELO features.
- **Alternatives considered**:
  - Copy current ELO into match runtime state as a new source of truth: rejected because it risks stale duplication and breaks single-owner persistence for ratings.
  - Derive rating context from Neo4j data: rejected because Neo4j owns teammate graph validation, not competitive account rating state.

## Decision 2: Use one ranked queue request as the canonical matchmaking entry point
- **Decision**: Model ELO matchmaking as an explicit ranked queue request that captures player eligibility, rating context, and queue constraints, then progresses through search, selection, assignment, timeout, or recovery states.
- **Rationale**: UC-28's main flow begins when the player enters ranked matchmaking and ends when a match is created or no suitable opponent is found. A canonical request object matches that lifecycle cleanly and supports traceable status updates.
- **Alternatives considered**:
  - Hide queue state entirely behind fire-and-forget matchmaking: rejected because timeout, widening, and recovery behavior would be harder to communicate and test.
  - Treat every search cycle as a new request: rejected because it breaks preserved wait-progress recovery and complicates timeout handling.

## Decision 3: Require candidates to satisfy the active ELO band before any tie-breaker is applied
- **Decision**: The active ELO band is the primary eligibility gate; only candidates who satisfy the current band and connection constraints can be considered for selection.
- **Rationale**: UC-28 defines ELO-informed matchmaking as the core fairness rule. This keeps connection quality from overriding the requirement that the opponent remains inside the current acceptable rating range.
- **Alternatives considered**:
  - Allow connection quality to override the active ELO band: rejected because it would undermine the core ranked-balance promise of the use case.
  - Ignore connection constraints entirely once ELO matches: rejected because SC-28 includes compatible session parameters and live-match playability matters.

## Decision 4: Prefer best connection quality when multiple candidates are inside the active ELO band
- **Decision**: When more than one opponent satisfies the active ELO band and compatibility rules, pick the opponent with the best available connection quality.
- **Rationale**: The clarification session resolved the latency-versus-skill tradeoff. This keeps matches playable while preserving fairness by limiting the tie-breaker to already eligible in-band candidates.
- **Alternatives considered**:
  - Always prefer the closest ELO value: rejected because a slightly closer rating with materially worse connection quality can produce a worse multiplayer experience.
  - Use an unspecified mixed tradeoff: rejected because it would leave acceptance tests and implementation policy ambiguous.

## Decision 4a: Break equal top connection-quality ties by closest ELO difference
- **Decision**: If multiple eligible opponents share the same top connection-quality outcome inside the active ELO band, select the opponent with the smallest ELO difference among those tied candidates.
- **Rationale**: This removes the final ambiguity from the selection policy without allowing ELO closeness to override connection quality for candidates with weaker connection outcomes.
- **Alternatives considered**:
  - Random selection among tied top connection-quality candidates: rejected because it weakens fairness reviewability.
  - Keep tie handling unspecified: rejected because reviewers could not evaluate requirement quality objectively.

## Decision 5: Widen the ELO search band over time, but never force a match after timeout
- **Decision**: If no suitable opponent exists in the initial band, the system keeps the player queued and widens the allowed ELO band over time according to configured policy until a match is found or the queue request times out.
- **Rationale**: This mirrors UC-28 extension `3a` and SC-28 Alternative Scenario `3a`, while protecting players from being placed into obviously poor matches after the acceptable search window ends.
- **Alternatives considered**:
  - Keep the initial band fixed forever: rejected because it would strand players in quieter periods.
  - Guarantee a match eventually regardless of widening outcome: rejected because the use case explicitly allows no-match timeout outcomes.

## Decision 6: Prefer provisional or unrated opponents first, then allow established opponents when provisional rules permit
- **Decision**: For provisional or unrated players, prefer a suitable provisional or unrated opponent first, but allow established-rated opponents when the provisional matchmaking rules permit it.
- **Rationale**: The clarification session chose a middle ground between isolation and unrestricted mixing. This supports fair competitive onboarding without excluding newer players from ranked play when the queue is sparse.
- **Alternatives considered**:
  - Require provisional-only pairing until exhaustion: rejected because it can make ranked onboarding too brittle at low concurrency.
  - Treat provisional players the same as established players immediately: rejected because it ignores the use case's explicit provisional-matchmaking extension.

## Decision 7: Match-creation failure returns selected players to queue with preserved wait progress
- **Decision**: If match creation fails after selection, automatically return the selected players to the same queue request with their current wait progress preserved, keep the existing timeout window unchanged, and resume search on the next matchmaking cycle without manual rejoin.
- **Rationale**: The clarification session selected preserved wait progress, and UC-28 extension `5a1` requires players to be returned to queue and retried rather than stranded or forced to restart.
- **Alternatives considered**:
  - Reset wait progress on failure: rejected because it penalizes players for a server-side failure.
  - Require manual rejoin: rejected because it adds unnecessary friction and conflicts with the use-case recovery intent.

## Decision 8: Prevent duplicate assignment through explicit reservation and assignment-attempt state
- **Decision**: Once a player is selected for a match candidate, the player enters a reserved assignment-attempt state and cannot be selected into any other active assignment attempt until that attempt resolves.
- **Rationale**: UC-28 includes a duplicate-assignment edge case, and server-authoritative matchmaking requires deterministic at-most-one active assignment for each player.
- **Alternatives considered**:
  - Best-effort duplicate suppression only at match creation time: rejected because parallel selection could still expose race conditions and inconsistent player feedback.
  - Allow overlapping assignment attempts and resolve later: rejected because it weakens fairness and complicates recovery.

## Decision 9: Expose ranked queue state through a small REST contract plus server-push notifications
- **Decision**: Use a REST queue-entry and queue-status contract as the authoritative status snapshot, complemented by server-push matchmaking events for assignment, delay, timeout, and recovery notifications.
- **Rationale**: Ranked queue entry is a discrete request-response action, but matchmaking outcomes are asynchronous. This combination fits the constitution's real-time expectations without requiring the client to own matchmaking authority.
- **Alternatives considered**:
  - Poll-only status updates: rejected because assignment and recovery feedback would be slower and noisier.
  - Push-only matchmaking control: rejected because explicit queue creation and status inspection still benefit from stable request-response semantics.

## Decision 10: No unresolved technical-context clarifications remain
- **Decision**: The technical context is fully resolved for planning and design; no `NEEDS CLARIFICATION` items remain before task generation.
- **Rationale**: Architecture, storage ownership, queue entry semantics, tie-break policy, widening behavior, provisional handling, recovery behavior, duplicate-assignment rules, and interface shape are explicit in the spec and research decisions.
- **Alternatives considered**:
  - Defer tie-break or recovery policy to implementation: rejected because those decisions materially affect contracts, state models, and test design.
