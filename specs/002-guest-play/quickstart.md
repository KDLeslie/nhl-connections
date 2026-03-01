# Quickstart: Implementing UC-02 Guest Play Session

## 1. Align Scope and Rules

- Confirm implementation aligns with:
  - `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/002-guest-play/spec.md`
  - `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/002-guest-play/plan.md`
  - `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/002-guest-play/contracts/guest-session-api.md`

## 2. Implement Lifecycle Behavior

- Provide guest entry option and create temporary guest session.
- Start gameplay only on successful guest-session creation.
- Enforce quantified policies:
  - cooldown trigger: 3 failed creations in 5 minutes
  - cooldown duration: 2 minutes with `retryAfterSeconds`
  - retry window: one retry attempt within 3 minutes after game-start failure
- Enforce safe retry state definition (`FR-009a`).
- Keep active sessions free of inactivity timeout (`FR-012`) while still enforcing retry-window termination (`FR-013a`).
- Terminate on explicit exit and delete guest state/credentials (`FR-005`, `FR-006a`).
- Block terminated-session reuse (`FR-006`).

## 3. Add Required Automated Coverage

- Integration coverage mapped to AT-02:
  - `AT-02-01` success start/play/exit
  - `AT-02-02` creation failure
  - `AT-02-03` game-start failure after creation
  - `AT-02-04` retry-after-failure recovery
  - `AT-02-05` termination and non-reuse behavior
- Contract tests for:
  - start/session-creation success/failure/throttle responses
  - retry window success/failure/termination rules
  - termination endpoint and invalid-reuse behavior
  - required `retryAfterSeconds` field during cooldown

## 4. Validate NFR and Security Constraints

- Ensure role remains `guest_user` in guest flow.
- Capture non-sensitive operational events for failure/cooldown/retry-expiry/reuse attempts.
- Ensure logs exclude plaintext credentials and secret values.
- Preserve server-authoritative gameplay semantics for all guest-entry multiplayer paths.

## 5. Traceability Checklist

- Link implementation evidence to:
  - `UCs/UC-02.md`
  - `SCs/SC-02.md`
  - `ATs/AT-02.md`
  - `FR-001` through `FR-014a`
  - `NFR-001` through `NFR-004`
- Verify evidence is consistent with `Traceability Matrix` in spec before merge.
