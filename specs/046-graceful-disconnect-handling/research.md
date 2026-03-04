# Phase 0 Research: Graceful Disconnect Handling (UC-46)

## Decision 1: Disconnect detection and fallback strategy
- **Decision**: Use explicit disconnect detection when available, but always preserve timer-driven fallback for unresponsive players when explicit detection is absent.
- **Rationale**: Meets both UC-46 main flow and extension 4b while preventing indefinite match stalls.
- **Alternatives considered**:
  - Explicit detection only: fails extension 4b and risks non-terminating matches.
  - Timeout-only with no explicit detection path: weaker user feedback and slower operational response.

## Decision 2: Turn behavior during disconnect
- **Decision**: Keep turn timing unchanged during disconnect; if disconnected player's turn timer expires, that turn is lost and progression continues.
- **Rationale**: Preserves fairness and deterministic pacing without giving disconnected players extra advantage.
- **Alternatives considered**:
  - Pause turn progression: allows abuse and blocks active participants.
  - Immediate forfeit on disconnect: too punitive for transient network issues.

## Decision 3: Both-players-disconnected outcome
- **Decision**: If both players remain disconnected, assign timeout loss to the player whose active turn timer expires first.
- **Rationale**: Maintains deterministic server-authoritative outcome consistent with normal timer rules.
- **Alternatives considered**:
  - No-contest draw: weakens deterministic win/loss semantics.
  - Double-loss/no-winner model: less intuitive and harder to communicate.

## Decision 4: Reconnect restoration contract
- **Decision**: Reconnecting players must receive authoritative snapshot state (turn owner, timer remaining, progression summary) before action submission is re-enabled.
- **Rationale**: Prevents stale-state actions and ensures consistent player view alignment.
- **Alternatives considered**:
  - Partial restore with delayed sync: increases desync and invalid action risk.
  - Immediate action enable pre-sync: violates authoritative integrity.

## Decision 5: Reconnect identity mismatch policy
- **Decision**: Reject reconnect attempts when identity does not match original participant and keep requester out of active participation.
- **Rationale**: Prevents session hijack and preserves competitive integrity.
- **Alternatives considered**:
  - Spectator downgrade on mismatch: adds scope and potential leakage.
  - Opponent manual approval: introduces abuse and UX burden.

## Decision 6: Connection-status user feedback policy
- **Decision**: Connected players receive explicit status updates for both opponent disconnect and reconnect events.
- **Rationale**: Improves clarity during transient network disruption and supports acceptance verification.
- **Alternatives considered**:
  - Silent state changes only: confusing and hard to validate.
  - Blocking modal pause: unnecessary interruption to active players.

## Decision 7: Reliability measurement basis
- **Decision**: Set reconnect success reliability target to at least 95% for reconnect attempts made within active timer window; measure success as restored synchronized participation.
- **Rationale**: Provides measurable and achievable quality threshold aligned with clarified requirement SC-005.
- **Alternatives considered**:
  - No explicit target: weak acceptance criteria.
  - 99% threshold: may be unrealistic under unstable network test conditions.

## Decision 8: FR-007 timeout-result dissemination policy
- **Decision**: Model timeout-result delivery as an explicit dissemination policy with per-recipient delivery records and a hard upper bound of 2000 ms from timeout finalization to player-visible final-result delivery.
- **Rationale**: FR-007 is quantified and requires normative, auditable timing semantics in both model and contract artifacts.
- **Alternatives considered**:
  - Keep timing requirement only in spec text: insufficient for cross-artifact congruence and contract-testability.
  - Use a soft best-effort latency target: does not satisfy FR-007 MUST-level deadline.

## Resolution Status

All Technical Context clarifications resolved. No `NEEDS CLARIFICATION` items remain.
