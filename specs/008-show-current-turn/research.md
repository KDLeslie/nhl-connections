# Research: See Whose Turn It Is

**Spec**: `C:\Users\Mohammad\Documents\ECE493\Project\ece493_2026w_group09\specs\008-show-current-turn\spec.md`

## Decisions

### Decision 1: Active player disconnect policy display
- **Decision**: Pause the turn and show a waiting-for-reconnect message until reconnect or timeout.
- **Rationale**: Aligns with clarified UX and avoids unfair skips while keeping players informed.
- **Alternatives considered**: Immediate skip; short pause then auto-skip.

### Decision 2: Desync UX behavior
- **Decision**: Show a visible resyncing state while requesting the authoritative snapshot.
- **Rationale**: Prevents stale-state confusion and provides feedback during recovery.
- **Alternatives considered**: Keep last known state until snapshot arrives.

### Decision 3: Spectator visibility
- **Decision**: Spectators see the current turn indicator and timer, with gameplay inputs disabled.
- **Rationale**: Matches UC-08 extension 1a while preserving non-participation.
- **Alternatives considered**: Hide indicator for spectators; show indicator but allow inputs.