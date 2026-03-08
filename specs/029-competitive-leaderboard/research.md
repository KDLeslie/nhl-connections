# Phase 0 Research: View Competitive Leaderboard (UC-29)

## Decision 1: Keep persistent leaderboard and player-rating ownership in SQLite-backed account/profile data
- **Decision**: Retrieve leaderboard rows, ELO values, win-loss records, and signed-in own-rank context only through the SQLite-owned identity/profile/leaderboard boundary, while leaving Neo4j ownership unchanged for NHL gameplay graph validation.
- **Rationale**: UC-29 is a read-only competitive standings feature. It depends on persistent account-linked ranking data, not on teammate-graph traversal or live multiplayer state ownership.
- **Alternatives considered**:
  - Derive leaderboard standings from Neo4j: rejected because Neo4j owns NHL relationship validation rather than account/profile leaderboard data.
  - Copy leaderboard state into a separate transient source of truth: rejected because it risks stale duplication and weakens the constitution's single-owner data boundary.

## Decision 2: Use one read-only leaderboard-view retrieval contract for initial load, filter switching, and retry
- **Decision**: Model leaderboard interaction as a read-only retrieval operation for one active leaderboard view at a time, reused for page open, filter switches, automatic retry, and manual retry.
- **Rationale**: UC-29's flows are retrieve, display, retry, and switch views. One canonical read contract reduces stale-state risk and makes overlapping requests easier to reason about.
- **Alternatives considered**:
  - Separate endpoints for initial load and filter change: rejected because both operations return the same underlying leaderboard-view shape.
  - Push-only leaderboard updates without a request contract: rejected because the use case is request-driven and does not require live streaming.

## Decision 3: Show rank, player name, ELO, and win-loss record on every visible leaderboard row
- **Decision**: Each visible leaderboard row includes exactly four player-facing values: rank, player name, current ELO, and win-loss record.
- **Rationale**: The clarification session selected one concrete summary-stat set. These fields are enough to compare standings while keeping the leaderboard readable.
- **Alternatives considered**:
  - Rank and name only: rejected because it omits core competitive comparison context.
  - Add streak or richer profile stats: rejected because the clarification session did not choose a denser row layout.
  - Rank and ELO only: rejected because win-loss context was explicitly selected.

## Decision 4: Own-rank context is available only to signed-in recognized players
- **Decision**: `registered_user` and `guest_user` may view leaderboard content, but only a signed-in recognized player may receive personalized own-rank highlighting, separate-rank context, or explicit unranked status tied to the viewer.
- **Rationale**: The clarification session selected public read access with signed-in personalization. This preserves open leaderboard viewing while preventing identity-dependent UI from being attached to anonymous or ambiguous sessions.
- **Alternatives considered**:
  - Require sign-in for all leaderboard visibility: rejected because it over-restricts a read-only feature.
  - Make personalized own-rank context available to any viewer: rejected because anonymous sessions lack stable player identity.
  - Give `admin` a broader leaderboard surface here: rejected because UC-29 defines a player-facing view, not an administrative console.

## Decision 5: Temporary retrieval failures expose both automatic and manual retry
- **Decision**: When leaderboard retrieval fails temporarily, the player sees a temporary-unavailable state with both scheduled automatic retry and a manual retry action.
- **Rationale**: The clarification session selected both retry paths. This covers short backend disruptions without forcing player action while still preserving user control.
- **Alternatives considered**:
  - Manual retry only: rejected because it adds avoidable friction during transient outages.
  - Automatic retry only: rejected because it hides the recovery path from the player during longer failures.
  - No retry support: rejected because it conflicts with UC-29 extension `2a`.

## Decision 5a: First automatic retry occurs within 5 seconds and uses the same active-view contract
- **Decision**: The first automatic retry after a temporary leaderboard failure is scheduled within 5 seconds and reuses the same active-view request contract, qualifier rules, and stale-result suppression behavior as the failed request.
- **Rationale**: This removes ambiguity from "both automatic and manual retry" and gives reviewers an objective timing rule for temporary failure recovery.
- **Alternatives considered**:
  - Leave retry timing unspecified: rejected because review and acceptance interpretation would depend on implementation guesswork.
  - Retry immediately with no delay: rejected because a short delay is more resilient for transient backend faults and easier to review objectively.

## Decision 6: Only the newest selected leaderboard view may be treated as current
- **Decision**: If the player switches views or triggers overlapping retries while an earlier request is unresolved, the system treats only the latest selected view as current and suppresses stale earlier results.
- **Rationale**: UC-29 explicitly includes browsing and filtering across leaderboard views. Without a latest-request-wins rule, the UI can display the wrong view or wrong retry outcome.
- **Alternatives considered**:
  - Allow the earliest response to win: rejected because it can display stale data for the wrong view.
  - Block filter changes during load: rejected because it unnecessarily restricts the browsing flow.

## Decision 7: Ranking-policy ties stay stable within the same returned data set
- **Decision**: When multiple players tie on the primary ranking metric, the returned order follows the approved ranking policy and remains stable for the same response data set.
- **Rationale**: UC-29's open issues mention tie-breaker hierarchy. Planning can proceed without redefining that hierarchy as long as the feature preserves the approved policy and does not reorder identical results unpredictably.
- **Alternatives considered**:
  - Recompute or reinterpret tie-breakers in this feature: rejected because tie-breaker definition is an upstream policy input, not a new responsibility of the leaderboard view.
  - Permit unstable tie ordering between refreshes of the same result set: rejected because it undermines trust in standings.

## Decision 8: Empty filters remain recoverable from the same leaderboard surface
- **Decision**: When a selected leaderboard view has no qualified entries, the system shows an explicit empty-state message for that view and keeps other available views accessible from the same screen.
- **Rationale**: UC-29 extension `5a` requires empty-state handling without trapping the player. Keeping navigation available preserves continuity and reduces abandonment.
- **Alternatives considered**:
  - Hide empty views entirely: rejected because the UC explicitly allows selecting filters that can have no data.
  - Force navigation back to a default view automatically: rejected because it obscures the meaning of the selected empty filter.

## Decision 8a: Canonical wording and observability are explicit requirements for degraded leaderboard states
- **Decision**: Loaded, empty, and temporary-unavailable leaderboard states use canonical wording keys suitable for accessibility and localization review, and temporary failures plus stale-result suppression generate reviewable operational events without exposing secrets or moderation-only data.
- **Rationale**: The PR-review checklist surfaced a requirement-quality gap around accessible wording and observability. Making those expectations explicit improves implementation consistency and reviewability.
- **Alternatives considered**:
  - Leave message wording implicit: rejected because accessibility and localization review would depend on downstream interpretation.
  - Treat operational signals as implementation detail only: rejected because the plan and data model already depend on explicit observability for review readiness.

## Decision 9: No unresolved technical-context clarifications remain
- **Decision**: Technical context is fully resolved for planning and design; no `NEEDS CLARIFICATION` items remain before task generation.
- **Rationale**: Storage ownership, access scope, visible row content, retry behavior, overlapping-request handling, and empty-state policy are explicit in the spec and clarification session.
- **Alternatives considered**:
  - Defer retry, access, or summary-stat behavior to implementation: rejected because those decisions materially affect API shape, UI states, and test coverage.
