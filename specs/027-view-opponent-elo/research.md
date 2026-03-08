# Phase 0 Research: View Opponents' ELO in Match (UC-27)

## Decision 1: Keep persistent rating ownership in SQLite-backed account/profile data
- **Decision**: Retrieve opponent ELO and provisional or unrated state only through the account/profile data boundary owned by SQLite, while using current match-session data only to determine which participants belong in the active roster.
- **Rationale**: UC-27 is about showing account-linked competitive rating context for current participants, not storing new live match state or NHL graph data. This preserves the constitution's data-ownership split and aligns with earlier ELO features.
- **Alternatives considered**:
  - Store or derive opponent rating visibility from Neo4j: rejected because Neo4j owns teammate graph validation, not account/profile rating state.
  - Copy opponent ratings into transient match-only storage as the source of truth: rejected because it risks stale duplication and breaks the single-owner model for persistent ELO.

## Decision 2: Use one match-scoped read operation for roster or panel opens and refreshes
- **Decision**: Model roster rating retrieval as a read-only match-scoped operation that returns participant rating context for the current pre-match room or active match when the player opens or refreshes the roster or participant panel.
- **Rationale**: UC-27's main flow is request, return, and display. A dedicated read path matches that sequence cleanly and keeps this feature from mutating rating records.
- **Alternatives considered**:
  - Mutate or cache participant ratings during match creation: rejected because UC-27 requires view-time retrieval and policy application, not eager persistence changes.
  - Fold rating context into unrelated match payloads only: rejected because it obscures the rating-view contract and complicates retry behavior.

## Decision 3: Show exact opponent ELO only in ranked modes
- **Decision**: Return exact numeric opponent ELO only for ranked modes; non-ranked or privacy-restricted modes must not expose exact values.
- **Rationale**: The clarification session resolved the UC's open issue around casual-mode visibility. Ranked-only exact display preserves competitive context where it matters most while avoiding broader exposure in casual or privacy-limited contexts.
- **Alternatives considered**:
  - Show exact ELO in all modes: rejected because it conflicts with the UC's mode-specific display extension and increases privacy risk.
  - Hide all opponent rating context outside ranked modes: rejected because the accepted clarification kept a restricted display instead of total removal.

## Decision 4: Use `rating hidden` as the only restricted display output
- **Decision**: In non-ranked or privacy-restricted modes, return a generic `rating hidden` status rather than a tier, range, or masked numeric value.
- **Rationale**: The clarification session selected one concrete restricted-display behavior. A single generic status is simple, testable, and avoids leaking more precision than policy allows.
- **Alternatives considered**:
  - Show a tier label: rejected because it still conveys competitive precision not selected in clarification.
  - Show a numeric range or masked value: rejected because it leaks more information than the approved restricted display.
  - Remove all rating-state feedback: rejected because the accepted clarification still requires a visible restricted state.

## Decision 5: Treat provisional or unrated state as a first-class participant outcome
- **Decision**: When a participant has no established ELO, return a participant-specific `provisional_unrated` display state instead of a numeric value or generic unavailable state.
- **Rationale**: UC-27 extension `3a` requires players to distinguish unrated opponents from hidden or temporarily unavailable data. This improves player understanding and keeps the roster honest.
- **Alternatives considered**:
  - Return `rating hidden` for unrated opponents: rejected because it conflates missing rating history with policy restriction.
  - Return `temporary_unavailable` for unrated opponents: rejected because it implies a service failure rather than a valid participant state.

## Decision 6: Temporary failures use both automatic and manual retry
- **Decision**: After a temporary retrieval failure, trigger a background automatic retry and also expose a manual retry action on the roster or participant panel.
- **Rationale**: The clarification session selected both paths. This improves resilience for transient outages while keeping the player in control if recovery is not immediate.
- **Alternatives considered**:
  - Automatic retry only: rejected because it leaves players without a visible recovery action if the automatic retry misses.
  - Manual retry only: rejected because it adds avoidable friction for transient backend failures.
  - No retry: rejected because it conflicts with UC-27 extension `2a`.

## Decision 7: Reconnect or resync reloads participant rating context through the same read contract
- **Decision**: On reconnect or active-match resynchronization, the client re-issues the same match-scoped rating-view request instead of introducing a separate source of truth for opponent rating context.
- **Rationale**: The constitution requires deterministic reconnect behavior, but UC-27 does not require a new authoritative real-time state machine. Reusing the same read contract keeps reconnect semantics simple and consistent.
- **Alternatives considered**:
  - Add a new dedicated WebSocket-only participant-rating stream: rejected because the feature only requires open, refresh, retry, and reconnect reload behavior.
  - Persist participant rating view state on the client across disconnects without reload: rejected because it risks stale or policy-inconsistent display after reconnection.

## Decision 8: Require participant-identity alignment on mixed-state rosters
- **Decision**: Treat participant identity alignment as a core requirement so rating states remain attached to the correct roster member across refreshes, retries, and participant list changes.
- **Rationale**: Mixed rosters can contain exact values, `rating hidden`, provisional or unrated labels, and temporary-unavailable states at the same time. Misalignment would be a serious trust and usability defect.
- **Alternatives considered**:
  - Accept best-effort positional alignment only: rejected because join, leave, or refresh timing could show the wrong rating state for the wrong participant.
  - Freeze the roster until rating data completes: rejected because UC-27 requires the roster to remain usable even during temporary retrieval issues.

## Decision 9: No unresolved technical-context clarifications remain
- **Decision**: The technical context is fully resolved for planning and design; no `NEEDS CLARIFICATION` items remain before task generation.
- **Rationale**: Architecture, visibility policy, restricted display behavior, retry approach, reconnect handling, participant scope, and storage ownership are explicit in the spec and research decisions.
- **Alternatives considered**:
  - Defer restricted-display or retry semantics to implementation: rejected because they materially change contracts, UI states, and acceptance coverage.
