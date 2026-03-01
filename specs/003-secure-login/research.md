# Phase 0 Research: Secure Player Login (UC-03)

## Decision 1: Explicit MFA retry semantics for FR-012b
- **Decision**: Define contract guarantee that players may retry MFA verification with a valid one-time code while the same challenge remains `pending` and unexpired.
- **Rationale**: Removes ambiguity where retry was implied but not contract-guaranteed.
- **Alternatives considered**:
  - Keep implicit endpoint reuse only: insufficient requirement congruence.
  - Force new challenge per failure: higher UX friction and outside current scope.

## Decision 2: Explicit profile-retrieval retry semantics for FR-016a
- **Decision**: Define contract guarantee that login remains retryable after profile-unavailable denial once required profile data is restored.
- **Rationale**: Converts implied retryability into machine-explicit interface behavior.
- **Alternatives considered**:
  - Keep generic 503 only: does not explicitly encode retry semantics.
  - Require manual unlock/admin action: unsupported by feature scope.

## Decision 3: Machine-explicit full-profile-availability boundary for FR-017a
- **Decision**: Model required profile field groups (`identity`, `progress`, `elo`) as normative completeness criteria in data model and profile-unavailable response payload.
- **Rationale**: Makes admission/denial decisions deterministic and reviewable.
- **Alternatives considered**:
  - Keep textual definition only in spec: insufficient contract/data-model congruence.
  - Use opaque completeness flag without field-group semantics: weak diagnosability.

## Decision 4: Preserve security and observability constraints
- **Decision**: Keep operational event coverage for login failures/retries/replacements while explicitly excluding plaintext credentials, MFA codes, tokens, and secrets.
- **Rationale**: Maintains constitutional security posture with actionable diagnostics.
- **Alternatives considered**:
  - Minimal logging: weak operational visibility.
  - Verbose raw payload logging: unacceptable secret leakage risk.

## Decision 5: No unresolved technical-context unknowns
- **Decision**: No `NEEDS CLARIFICATION` items remain after FR-semantic refinements.
- **Rationale**: All previously identified congruence gaps are now represented as explicit design tasks and constraints.
- **Alternatives considered**:
  - Defer refinements to task phase: would keep plan/design incongruent with spec.
