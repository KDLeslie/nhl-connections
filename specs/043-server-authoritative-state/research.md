# Phase 0 Research: Enforce Server-Authoritative Game State (UC-43)

## Decision 1: Authoritative apply/reject pipeline
- **Decision**: Use a strict server pipeline of receive -> validate against current authoritative state -> apply valid change OR reject invalid/suspicious/replay change -> broadcast authoritative state.
- **Rationale**: Ensures deterministic state transitions and prevents client-side authority drift or partial commit behavior.
- **Alternatives considered**:
  - Client-prevalidated optimistic apply: increases divergence and tamper risk.
  - Deferred validation after provisional apply: risks partial-state inconsistencies.

## Decision 2: Replay idempotency semantics
- **Decision**: Enforce action idempotency using action fingerprint and reject duplicate/replay submissions within a 100ms replay window from first accepted submission receipt.
- **Rationale**: Implements clarified FR-007a/FR-007b with deterministic and testable replay protection.
- **Alternatives considered**:
  - No replay window: high replay/spam risk.
  - Longer replay windows (>=10s): higher false-positive rejection risk during normal retries.

## Decision 3: Suspicious high-severity threshold policy
- **Decision**: Classify suspicious/tampered submissions as high-severity when 5 such submissions occur within 10 minutes for the same player/session.
- **Rationale**: Aligns with clarified FR-013a while balancing sensitivity and false-positive operational noise.
- **Alternatives considered**:
  - Immediate first-event high-severity classification: overly noisy.
  - Higher threshold with longer window: slower response to active abuse.

## Decision 4: No-partial-update rejection guarantee
- **Decision**: Invalid/tampered/replayed actions are atomic reject outcomes with no authoritative field mutations.
- **Rationale**: Directly satisfies AT-43-08 and avoids inconsistent intermediate states.
- **Alternatives considered**:
  - Partial rollback after attempted apply: increases complexity and race-condition risk.

## Decision 5: Disconnect continuity and reconnect resync
- **Decision**: Server authoritative state continues while client is disconnected; reconnecting clients must receive current authoritative snapshot before in-sync status restoration.
- **Rationale**: Matches AT-43-07 and maintains consistency for connected participants.
- **Alternatives considered**:
  - Pause progression for disconnected client: harms multiplayer continuity.
  - Best-effort incremental catch-up only: risks missed-state drift.

## Decision 6: Technical context completeness
- **Decision**: No unresolved NEEDS CLARIFICATION remain for planning/design.
- **Rationale**: Clarification loop resolved suspicious-event threshold and replay-window policy values.
- **Alternatives considered**:
  - Defer policy values to implementation: increases rework and acceptance mismatch risk.


## Decision 7: Deterministic concurrent submission ordering
- **Decision**: Apply a deterministic server ordering rule for near-simultaneous submissions: evaluate submissions in ascending `serverReceivedAt` order, and when timestamps match, break ties by monotonic `ingressSequence` for total ordering.
- **Rationale**: Satisfies FR-010a by guaranteeing per-submission determinism, allowing valid actions to commit while invalid actions are rejected without rollback side effects.
- **Alternatives considered**:
  - Non-deterministic parallel validation: risks race-driven divergence and rollback behavior ambiguity.
  - First-client-declared timestamp ordering: vulnerable to client tampering and clock skew.

## Decision 8: Rejection next-action guidance contract completeness
- **Decision**: Require every rejection response to include `nextActionGuidance` as an explicit actionable field (for example `retry_allowed`, `wait_for_turn`, `refresh_state`, `reauthenticate`, `blocked_for_security_review`).
- **Rationale**: Completes FR-009a by making rejection feedback operationally actionable and testable, not just descriptive.
- **Alternatives considered**:
  - Free-text guidance only: inconsistent and harder to validate.
  - Reason-code-only guidance: insufficient for clear next-step behavior.
