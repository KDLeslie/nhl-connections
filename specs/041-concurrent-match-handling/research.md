# Phase 0 Research: Handle Many Concurrent Matches (UC-41)

## Decision 1: Quantified capacity entry/exit policy (FR-005b, FR-005c)
- **Decision**: Capacity mode enters at >=85% average resource utilization for two consecutive 1-minute windows and exits only after <70% for two consecutive 1-minute windows.
- **Rationale**: Explicit hysteresis prevents mode flapping and gives deterministic queue-control behavior.
- **Alternatives considered**:
  - Hard-limit-only trigger: too reactive and unstable at peaks.
  - Single-threshold/no hysteresis: high oscillation risk.

## Decision 2: Terminal duplicate behavior semantics (FR-001b)
- **Decision**: Duplicate submissions observed while the original request is terminalizing must return the same terminal result and must not reopen processing.
- **Rationale**: Preserves at-most-once outcome semantics under race conditions.
- **Alternatives considered**:
  - Requeue duplicate: breaks idempotency/fairness guarantees.
  - Generic error only: poor determinism and user feedback quality.

## Decision 3: Operational envelope as explicit policy (FR-004a)
- **Decision**: Declare and surface envelope limits of up to 100 simultaneous matchmaking requests and up to 100 active matches before overload handling applies.
- **Rationale**: Converts implicit scale assumptions into verifiable requirement-level limits.
- **Alternatives considered**:
  - Keep as informal assumption only: weakens contract/test traceability.

## Decision 4: Expiry-versus-assignment precedence (FR-008b)
- **Decision**: In same-cycle boundary cases, assignment takes precedence only when assignment selection occurs before expiry evaluation within that cycle.
- **Rationale**: Creates deterministic tie-breaking for timestamp-boundary races.
- **Alternatives considered**:
  - Expiry always first: can violate fair queued progression.
  - Assignment always first: can violate expiry policy semantics.

## Decision 5: Retry-guidance payload requirements (FR-010b)
- **Decision**: Retry guidance must explicitly include service-restored state, required user action (retry matchmaking), and prior-request eligibility state.
- **Rationale**: Makes recovery UX and behavior reviewable and non-ambiguous.
- **Alternatives considered**:
  - Free-form message only: insufficiently testable and inconsistent.

## Decision 6: Non-retry timeout closure (FR-010c)
- **Decision**: If no retry occurs within 5 minutes after recovery notice, delayed requests transition to closed/expired and require fresh request submission.
- **Rationale**: Prevents indefinite stale waiting states and clarifies recovery boundaries.
- **Alternatives considered**:
  - Keep request indefinitely: poor lifecycle hygiene.
  - Immediate closure: too aggressive for user recovery.

## Decision 7: Quantified reliability/failure guarantee (FR-011a)
- **Decision**: Contract-level quality output includes normal-load request failure-rate guarantee <=1% excluding planned temporary-unavailability intervals.
- **Rationale**: Converts qualitative stability language to measurable reviewer-visible criteria.
- **Alternatives considered**:
  - No explicit failure-rate metric: weak non-functional verifiability.

## Decision 8: Explicit requirement precedence policy (FR-014)
- **Decision**: Contract/data-model policy semantics explicitly prioritize correctness/fairness (idempotency, FIFO, terminal integrity) over speed goals; retry eligibility applies only to non-terminal requests.
- **Rationale**: Removes interpretation conflicts between performance and correctness policies.
- **Alternatives considered**:
  - Implicit precedence via implementation notes: ambiguous for review/testing.

## Decision 9: Technical context completeness
- **Decision**: No unresolved NEEDS CLARIFICATION remain.
- **Rationale**: Updated spec and policy decisions fully define required behavior for planning/design.
- **Alternatives considered**:
  - Defer precedence/policy boundaries to implementation: increases rework risk.
