# Phase 0 Research: Synchronize Turns and Timers via WebSocket (UC-42)

## Decision 1: Reconnect retry-window policy
- **Decision**: Reconnect attempts use exponential backoff for up to 30 seconds from disconnect detection.
- **Rationale**: Provides deterministic recovery boundaries and aligns with clarified reconnect semantics.
- **Alternatives considered**:
  - Indefinite retries: obscures terminal disconnected-state boundary.
  - Immediate manual reconnect: weak resilience for transient outages.

## Decision 2: Update ordering and stale-message guard
- **Decision**: Apply updates only when incoming authoritative version is newer than the last applied version.
- **Rationale**: Prevents state regression and persistent desync under delayed/out-of-order delivery.
- **Alternatives considered**:
  - Arrival-order application: vulnerable to stale overwrite.
  - Periodic full-resync-only correction: slower convergence, unnecessary traffic.

## Decision 3: Timer-governed disconnect turn outcome
- **Decision**: If turn timer expires before reconnect, disconnected player loses that turn.
- **Rationale**: Keeps turn resolution deterministic and fair without additional exception rules.
- **Alternatives considered**:
  - Pause timer on disconnect: fairness and abuse risk.
  - Immediate forfeit on disconnect: too punitive for brief outages.

## Decision 4: FR-009b persistent-desync policy constant
- **Decision**: Model persistent desynchronization threshold as explicit normative policy value `persistentDesyncThresholdMs = 3000` within `DesynchronizationIncident` semantics and validation rules.
- **Rationale**: Closes spec-to-data-model congruence gap and enables unambiguous diagnostics queries and policy auditing.
- **Alternatives considered**:
  - Keep threshold only in spec text: weakens model-level traceability.
  - Infer threshold from ad hoc query logic: inconsistent policy interpretation risk.

## Decision 5: Synchronization observability baseline
- **Decision**: Diagnostics must capture desync incidents, reconnect outcomes, and time-to-resynchronization with match-level context, including policy threshold reference.
- **Rationale**: Makes reliability behavior measurable and reviewable.
- **Alternatives considered**:
  - Reconnect counts only: insufficient quality visibility.
  - No explicit diagnostics requirement: poor operational verifiability.

## Decision 6: Technical context completeness
- **Decision**: No unresolved NEEDS CLARIFICATION remain for planning/design.
- **Rationale**: FR-009b congruence gap is resolved by explicit policy-constant modeling.
- **Alternatives considered**:
  - Defer threshold policy to implementation phase: increases rework risk.
