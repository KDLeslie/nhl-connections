# Phase 0 Research: Maintain Player ELO Rating (UC-25)

## Decision 1: Keep persistent ELO ownership in SQLite-backed account/profile data
- **Decision**: Store and retrieve the player's persistent ELO only through the account/profile data boundary owned by SQLite.
- **Rationale**: UC-25 is about account-linked competitive rating, not NHL relationship validation or transient match state. This preserves the constitution's data ownership split and matches the existing profile-oriented ELO behavior already described in related features.
- **Alternatives considered**:
  - Store ELO in Neo4j: rejected because Neo4j owns teammate graph validation, not account profile state.
  - Treat ELO as transient session data: rejected because the use case requires persistence across matches.

## Decision 2: Use lazy, idempotent ELO initialization on first competitive access
- **Decision**: When a registered player enters ranked play for the first time or opens the competitive profile for the first time, use an idempotent ensure flow that creates a baseline ELO only if one does not already exist.
- **Rationale**: UC-25 explicitly allows either trigger path to begin the flow. An idempotent ensure model also resolves the duplicate-init edge case where multiple eligible entry points are hit close together.
- **Alternatives considered**:
  - Initialize ELO only during registration: rejected because UC-25 requires competitive access to ensure a usable ELO record, and some accounts may already exist without a persisted rating.
  - Create a new baseline on every eligible context entry: rejected because it would overwrite valid existing ratings and break ranking continuity.

## Decision 3: Separate the write-capable ensure operation from read-only retrieval
- **Decision**: Model one write-capable contract for "ensure competitive rating exists" and a separate read-only contract for retrieving an already initialized rating.
- **Rationale**: First-time initialization mutates persistent state, so it should not be hidden inside a purely read-only interface. Splitting these behaviors keeps the external contract explicit and easier to test.
- **Alternatives considered**:
  - Perform initialization inside a plain `GET` request: rejected because it obscures state-changing behavior behind a read.
  - Expose only a write-capable ensure operation for every view: rejected because already-initialized contexts still benefit from a simple read-only retrieval path.

## Decision 4: Temporary storage failure warns the player and blocks ranked entry
- **Decision**: If first-time ELO persistence is temporarily unavailable, show a ranking-availability warning in the requested context and block ranked queue or ranked match entry until persistence succeeds.
- **Rationale**: The clarification session selected ranked-entry blocking to avoid ambiguous competitive standing. This still stays congruent with UC-25's storage-failure extension by surfacing a temporary warning and retryable failure state.
- **Alternatives considered**:
  - Allow ranked entry without a persisted ELO: rejected because it creates unclear ranking integrity and delayed repair work.
  - Block all competitive-profile access during outage: rejected because the player can still be informed of the temporary issue without being let into ranked play.

## Decision 5: Guest users receive account-required outcomes and never persist ELO
- **Decision**: Treat `guest_user` access as a read-only restriction path that returns an account-required message and never creates a persistent ELO record.
- **Rationale**: UC-25 extension `1a` requires clear communication that ranked tracking needs an account. This keeps guest and registered flows cleanly separated.
- **Alternatives considered**:
  - Create temporary guest ELO and migrate later: rejected because the use case explicitly denies persistent ELO creation for guests.
  - Silently hide ranking features from guests: rejected because the use case requires explicit player feedback.

## Decision 6: Display scope is limited to three player-owned competitive contexts
- **Decision**: Show the current ELO only in competitive profile, ranked queue, and active ranked match context.
- **Rationale**: The clarification session resolved the display scope, which removes uncertainty from frontend work and acceptance coverage while keeping visibility limited to the player's own competitive surfaces.
- **Alternatives considered**:
  - Restrict display to profile only: rejected because UC-25 says ELO should appear when relevant, including queue or match context.
  - Expand to public profiles or opponent views: rejected because the spec explicitly keeps those exposures out of scope.

## Decision 7: Reuse existing ELO created by upstream account/profile flows
- **Decision**: If registration or another upstream account flow already created a valid ELO value, UC-25 reuses it as the existing-rating path and never re-baselines the account.
- **Rationale**: Related specs already treat ELO as part of the account/profile experience. UC-25 should ensure continued availability and consistency, not create conflicting initialization rules.
- **Alternatives considered**:
  - Force every account through a new UC-25-only baseline assignment: rejected because it could overwrite a valid existing rating.
  - Ignore upstream ELO state and start from temporary in-memory values: rejected because it would break persistence and cross-feature consistency.

## Decision 8: No unresolved technical-context clarifications remain
- **Decision**: The technical context is fully resolved for planning and design; no `NEEDS CLARIFICATION` items remain before task generation.
- **Rationale**: Architecture, ownership, roles, display scope, initialization behavior, outage handling, and interface shape are explicit in the spec and research decisions.
- **Alternatives considered**:
  - Defer initialization and outage semantics to implementation: rejected because they materially change contracts, data modeling, and test design.
