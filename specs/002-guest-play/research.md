# Phase 0 Research: Guest Play Session (UC-02)

## Decision 1: Guest data retention boundary
- **Decision**: Delete all guest gameplay progress, guest identity state, and temporary guest credentials immediately at guest-session termination.
- **Rationale**: Enforces temporary-session semantics and prevents post-session reuse or privacy drift.
- **Alternatives considered**:
  - Persist guest progress between sessions: conflicts with temporary lifecycle requirement.
  - Partial retention: increases complexity without UC-02 value.

## Decision 2: Guest mode access scope
- **Decision**: Permit guest access to all gameplay modes, including ranked competitive modes.
- **Rationale**: Matches clarified feature scope and avoids hidden access constraints in implementation.
- **Alternatives considered**:
  - Casual-only guest access: better abuse control but not aligned with clarified requirement.
  - Offline-only guest access: too restrictive for intended guest value.

## Decision 3: Retry-window policy after game-start failure
- **Decision**: Define retry window as one retry attempt within 3 minutes after game-start failure detection.
- **Rationale**: Removes ambiguity, enables deterministic acceptance checks, and limits stale session risk.
- **Alternatives considered**:
  - Unquantified “one retry window”: non-testable and interpretation-prone.
  - Multiple retries in window: increases abuse and state complexity.

## Decision 4: Cooldown throttling policy for repeated guest-session creation failures
- **Decision**: Trigger cooldown after 3 failed guest-session creation attempts within 5 minutes; cooldown duration is 2 minutes.
- **Rationale**: Provides measurable anti-abuse controls with low-friction recovery for legitimate users.
- **Alternatives considered**:
  - No throttling: insufficient abuse resistance.
  - Strict lockout/CAPTCHA-first: high user friction for high-frequency guest flow.

## Decision 5: Safe retry state definition
- **Decision**: Safe retry state means non-playable state at guest entry/main menu, active guest session retained during retry window, and retry action available.
- **Rationale**: Prevents contradictory recovery behaviors and keeps user journey testable.
- **Alternatives considered**:
  - Implicit safe-state semantics: ambiguous UI/backend expectations.

## Decision 6: Observability and security logging requirements
- **Decision**: Record non-sensitive operational events for creation failures, cooldown triggers, retry-window expirations, and terminated-session reuse attempts; exclude plaintext credentials and secrets.
- **Rationale**: Supports operational diagnosis and security posture without violating secret-handling constraints.
- **Alternatives considered**:
  - No explicit observability requirement: weak operational readiness.

## Decision 7: Contract scope and dependency declaration
- **Decision**: Keep explicit interfaces for guest create, retry-start, and terminate operations, and declare dependencies on guest-session manager and game-session start capability.
- **Rationale**: Aligns requirement-level dependencies with contract testing and lifecycle guarantees.
- **Alternatives considered**:
  - Implicit dependency assumptions in plan only: weaker cross-artifact traceability.
