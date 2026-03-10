# Research: Join Real-Time Multiplayer Match

**Date**: 2026-03-10  
**Spec**: `C:\Users\Mohammad\Documents\ECE493\Project\ece493_2026w_group09\specs\005-join-realtime-match\spec.md`

## Decisions

### 1) Random Match timeout
- **Decision**: Treat “no suitable match found” after 60 seconds as a timeout.
- **Rationale**: Balances player wait time with giving matchmaking enough opportunity to find a session.
- **Alternatives considered**: 30 seconds (too short), 120–300 seconds (too long for live entry).

### 2) Join performance targets
- **Decision**: 95% of successful joins show synchronized state within 10 seconds; 99% of failed joins show actionable feedback within 3 seconds.
- **Rationale**: Aligns with user expectations for immediate feedback in a live multiplayer entry flow.
- **Alternatives considered**: Slower targets were rejected as they degrade perceived responsiveness.

### 3) Concurrency assumption
- **Decision**: Plan for classroom-scale concurrency (up to ~200 concurrent players).
- **Rationale**: Consistent with course project deployments while remaining feasible for student infrastructure.
- **Alternatives considered**: Higher-scale targets (1k+) are not required for course scope.

### 4) Realtime join synchronization
- **Decision**: Use the existing realtime session channel to deliver an initial state snapshot on join acceptance.
- **Rationale**: Matches UC-05/AT-05 expectations for immediate state visibility after placement.
- **Alternatives considered**: Polling-based synchronization was rejected due to staleness and increased join latency.
