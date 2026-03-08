# Phase 0 Research: Update ELO After Match Outcomes (UC-26)

## Decision 1: Keep persistent ELO ownership in SQLite-backed account/profile data
- **Decision**: Store pre-match and post-match persistent ELO values only through the account/profile data boundary owned by SQLite.
- **Rationale**: UC-26 changes persistent competitive rating, not NHL relationship validation or transient live-match authority. This keeps the constitution's data-ownership split intact and stays aligned with UC-25.
- **Alternatives considered**:
  - Store ELO updates in Neo4j: rejected because Neo4j owns NHL teammate graph validation, not account/profile rating state.
  - Treat post-match ELO deltas as session-only data: rejected because UC-26 requires durable persisted rating changes.

## Decision 2: Use match-scoped idempotent rating processing keyed to the finalized result
- **Decision**: Model rating processing as one match-linked operation that may be retried safely but must apply at most one persistent rating change per participant for a given finalized ranked result.
- **Rationale**: UC-26 requires outcome-driven persistence plus duplicate-application prevention. A match-scoped idempotent processing record is the simplest way to satisfy retries, recovery, and acceptance coverage without double-applying deltas.
- **Alternatives considered**:
  - Recompute and write blindly on every retry: rejected because duplicate rating application would corrupt rankings.
  - Store only final player ELO values with no match-linked processing record: rejected because reconciliation and failure recovery would be harder to audit and validate.

## Decision 3: Trigger rating updates only from authoritative post-match finalization
- **Decision**: Expose rating processing as a backend orchestration action that begins only after the authoritative match service has finalized one canonical ranked result.
- **Rationale**: The constitution requires server-authoritative gameplay integrity, and UC-26 explicitly starts from an authoritative final result. Rating updates must never be player-submitted or client-timed.
- **Alternatives considered**:
  - Let clients request rating finalization directly: rejected because it weakens authority and introduces race or tampering risks.
  - Delay rating processing to an unrelated batch job by default: rejected because UC-26 expects immediate post-match rating visibility under normal operation.

## Decision 4: Hold the entire match's ELO update if any participant rating state is unavailable
- **Decision**: If any participant's current rating state cannot be retrieved or validated at finalization time, hold the entire match's rating update in a non-final state until all participant rating states are available.
- **Rationale**: The clarification session selected whole-match hold behavior. This avoids a split outcome where one player is finalized and another remains unresolved from the same match result.
- **Alternatives considered**:
  - Finalize only players with available rating state: rejected because it creates partial match resolution and complicates fairness.
  - Discard the entire match from ranking permanently: rejected because temporary retrieval issues should remain recoverable.

## Decision 5: Undo or neutralize already-applied writes if invalidation occurs mid-processing
- **Decision**: If invalidation or adjudication begins after one or more rating writes have already occurred, reverse or neutralize those writes so the whole match returns to a non-final pending or adjudication state.
- **Rationale**: The clarification session selected rollback-or-neutralization behavior, and UC-26 requires withholding incorrect final ELO changes during invalidation. This keeps player-visible and persisted state consistent.
- **Alternatives considered**:
  - Keep already-applied writes and mark only unfinished players pending: rejected because it leaves an unfair split result.
  - Let processing finish, then reconcile later: rejected because it exposes wrong final outcomes while the result is under review.

## Decision 6: Keep post-match visibility limited to the requesting player's own rating outcome
- **Decision**: Player-facing result retrieval returns only the requesting participant's own rating delta, updated ELO, and pending or adjudication status.
- **Rationale**: The clarification session narrowed visibility to self-only outcomes. This aligns with account-scoped access rules and reduces unnecessary exposure of another player's rating details.
- **Alternatives considered**:
  - Show both players' numeric outcomes to each participant: rejected because it expands rating visibility beyond what this feature needs.
  - Show only a generic changed/not-changed status: rejected because UC-26 expects players to see rating change and new ELO.

## Decision 7: Handle persistence failure with pending reconciliation rather than silent retry-only behavior
- **Decision**: When one or more rating writes fail after valid deltas are computed, record a pending reconciliation item, surface a pending player-visible status, and retry according to policy until the update completes or requires intervention.
- **Rationale**: UC-26 extension `5a` requires retry and pending visibility. Persisting the pending state makes silent data loss detectable and recoverable.
- **Alternatives considered**:
  - Retry entirely in memory with no durable pending marker: rejected because crashes or restarts could lose the update.
  - Fail the whole result immediately with no retry path: rejected because the use case explicitly calls for retryable reconciliation.

## Decision 8: Apply provisional and standard policies in one shared processing flow
- **Decision**: Use one match-processing flow that branches per participant between standard and provisional rating policy while still producing one match-scoped completion state.
- **Rationale**: UC-26 extension `2a` requires provisional handling without breaking established-player updates in the same match. A shared orchestration flow keeps match outcome processing consistent.
- **Alternatives considered**:
  - Run a separate provisional-only processing pipeline: rejected because it adds complexity and creates cross-participant coordination risk.
  - Force provisional players into the standard policy: rejected because it conflicts with the use case.

## Decision 9: Scope the feature to two-player ranked matches and bound upstream result-policy dependencies
- **Decision**: Treat UC-26 as applying to head-to-head ranked matches with exactly two participants in this iteration; allow draw processing only if upstream competitive policy already produces a finalized valid draw, and keep contested or abandoned result policy out of scope unless upstream finalization normalizes those outcomes first.
- **Rationale**: The current game flow is head-to-head, and the checklist highlighted that participant-count and contested-result scope must be explicit to avoid hidden obligations. This keeps the feature bounded while still allowing compatibility with an upstream draw policy if one already exists.
- **Alternatives considered**:
  - Generalize immediately to any participant count: rejected because the spec and current game context read as two-player and do not define broader ranked-match semantics.
  - Define contested or abandoned result policy inside UC-26: rejected because the use case already flags that policy as open and upstream-authority dependent.

## Decision 10: Use canonical FR IDs as the cross-document traceability anchor
- **Decision**: Treat the FR and CR IDs in `spec.md` as the canonical identifiers and require both the data model and contract documents to map their sections back to those IDs.
- **Rationale**: The checklist flagged narrative-only traceability as too weak for PR review. Reusing the spec's requirement IDs makes cross-document review deterministic without inventing a second identifier scheme.
- **Alternatives considered**:
  - Keep only narrative cross-references: rejected because reviewers cannot reliably map design artifacts back to source requirements.
  - Introduce a separate contract/data-model ID namespace: rejected because it adds unnecessary indirection for this feature.

## Decision 11: No unresolved technical-context clarifications remain
- **Decision**: The technical context is fully resolved for planning and design; no `NEEDS CLARIFICATION` items remain before task generation.
- **Rationale**: Architecture boundaries, storage ownership, visibility scope, invalidation behavior, retry semantics, and participant-state handling are explicit in the spec and clarification session.
- **Alternatives considered**:
  - Defer hold, rollback, or visibility semantics to implementation: rejected because they materially change contracts, data modeling, and test design.
