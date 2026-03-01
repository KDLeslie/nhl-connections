# Phase 0 Research: View Player Profile (UC-04)

## Decision 1: Registered profile summary shows fixed 5-game snapshot
- **Decision**: The profile summary for registered players exposes exactly the 5 most recent games.
- **Rationale**: A fixed snapshot keeps the summary compact, consistent, and directly aligned with clarification outcomes and testability.
- **Alternatives considered**:
  - Show all games in summary: increases UI/response variability and conflicts with snapshot intent.
  - Make count configurable per view: adds scope and ambiguity not required by UC-04.

## Decision 2: Full match history remains available in main full profile view
- **Decision**: Complete historical game records are available through the main full profile experience, not the summary snapshot view.
- **Rationale**: Preserves concise summary behavior while supporting full-history access requirement (FR-011).
- **Alternatives considered**:
  - Keep full history unavailable in this feature: conflicts with clarified scope.
  - Merge full history into summary page: violates no-filter/no-sort lightweight summary constraint.

## Decision 3: Invalid/expired session handling is access-deny with clear recovery
- **Decision**: If registered or guest session is invalid/expired, deny profile access and present explicit recovery guidance (re-login or start new guest session).
- **Rationale**: Prevents stale/unauthorized data exposure and creates deterministic UX behavior.
- **Alternatives considered**:
  - Auto-fallback to guest defaults: risks masking auth/session issues.
  - Show last known cached profile: may expose stale or unauthorized data.

## Decision 4: Session expiry while profile is open uses explicit boundary behavior
- **Decision**: If session expires while the profile snapshot is already visible, the current snapshot remains unchanged; the next explicit refresh/revisit is denied with recovery guidance.
- **Rationale**: Resolves boundary ambiguity between static snapshot behavior and session validity enforcement.
- **Alternatives considered**:
  - Auto-close profile view on expiry: introduces implicit refresh/state mutation not required by scope.
  - Keep allowing refresh after expiry: violates session access control requirements.

## Decision 5: Profile summary remains static while open
- **Decision**: No polling or automatic refresh occurs while profile page remains open; data only updates on explicit refresh/revisit.
- **Rationale**: Directly implements UC-04 main scenario step 5 and AT-04-03/04 behavior.
- **Alternatives considered**:
  - Auto-refresh/polling: contradicts explicit acceptance requirements.
  - Real-time push updates: out of scope and increases complexity.

## Decision 6: Distinct retrieval outcomes are required for complete/partial/unavailable data
- **Decision**: Retrieval outcomes must distinguish complete data, partial data, and total unavailability with explicit user-facing states.
- **Rationale**: Supports UC-04 extensions 2c and 3a with consistent behavior and testability.
- **Alternatives considered**:
  - Single generic error state only: loses partial-data visibility and reduces user clarity.
  - Fail closed on all missing fields: over-restrictive vs specified partial-data display behavior.

## Decision 7: Explicit FR-to-scenario/test traceability is required
- **Decision**: Maintain an explicit traceability matrix mapping each FR to acceptance scenarios and AT-04 coverage.
- **Rationale**: Closes reviewer ambiguity and ensures no requirement remains untestably implicit.
- **Alternatives considered**:
  - Keep only high-level traceability statement: insufficient for PR review rigor.

## Decision 8: No unresolved technical-context clarifications remain
- **Decision**: All UC-04 high-impact ambiguities are resolved, including session-expiry boundary and traceability mapping depth.
- **Rationale**: Enables downstream planning/tasks without requirement-level ambiguity.
- **Alternatives considered**:
  - Defer to tasks phase: increases rework risk.
