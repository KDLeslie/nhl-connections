# Research: Take Turn Naming Valid Teammate

**Date**: 2026-03-10  
**Spec**: `C:\Users\Mohammad\Documents\ECE493\Project\ece493_2026w_group09\specs\006-name-valid-teammate\spec.md`

## Decisions

### 1) Disambiguation identifiers
- **Decision**: Use team, season, position, and birth year as selectable identifiers when names are ambiguous.
- **Rationale**: These identifiers are commonly available in hockey datasets and are sufficient to resolve same-name collisions.
- **Alternatives considered**: Jersey number only (not stable across teams/seasons), or full career history (too verbose for turn flow).

### 2) Duplicate rule
- **Decision**: Global duplicate rule (no player may appear more than once in the chain).
- **Rationale**: Aligns with UC-06 and acceptance tests; keeps chain integrity simple and consistent.
- **Alternatives considered**: Allow duplicate after N moves (adds policy complexity not in scope).

### 3) Validation-unavailable behavior
- **Decision**: Block submissions and keep the player on turn until validation recovers.
- **Rationale**: Preserves server-authoritative integrity and avoids invalid chain updates.
- **Alternatives considered**: Provisional submissions or auto-skip (risk inconsistent or unfair outcomes).

### 4) Turn-advance on disconnect
- **Decision**: Skip disconnected players; if none connected, pause match.
- **Rationale**: Keeps matches progressing without violating fairness while preserving a deterministic fallback.
- **Alternatives considered**: Always pause (slows gameplay), auto-forfeit (not specified in UC-06).
