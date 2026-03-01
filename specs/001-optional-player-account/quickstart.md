# Quickstart: Implementing UC-01

## 1. Build Scope Alignment

- Confirm implementation aligns with:
  - `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/001-optional-player-account/spec.md`
  - `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/001-optional-player-account/plan.md`
  - `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/001-optional-player-account/contracts/registration-api.md`

## 2. Implement Registration Flow Rules

- Add guest-accessible registration entry point in frontend.
- Enforce backend validation and identity rules:
  - password baseline (FR-012)
  - case-insensitive email uniqueness (FR-014)
  - throttle trigger: 5 failures / 10 minutes, 15-minute cooldown (FR-011)
  - required `retryAfterSeconds` in throttled responses (FR-021)
  - idempotency matching: username + email(case-insensitive) + password within 10 minutes (FR-015)
  - concurrent duplicate submissions create at most one account (FR-017)
  - security controls override speed KPI accounting (FR-018)
- On success, create active account and initialize competitive profile.
- On failure, keep role as `guest_user` and ensure no partial usable account.

## 3. Add Automated Coverage

- Integration tests mapped to AT-01 flows, plus explicit duplicate/concurrency and throttling threshold tests.
- Contract tests for:
  - throttle trigger conditions and `retryAfterSeconds`
  - idempotent replay behavior
  - concurrent duplicate at-most-once creation
  - precedence rule behavior for KPI exclusion semantics

## 4. Validate Constitution Alignment

- Enforce RBAC transition (`guest_user` -> `registered_user`) only on success.
- Keep identity data in SQLite domain; no Neo4j ownership changes.
- Ensure registration flow does not impact real-time gameplay authority.
- Ensure security event logs never include plaintext credential values.

## 5. Traceability Checklist

- Link implementation evidence to:
  - `UCs/UC-01.md`
  - `SCs/SC-01.md`
  - `ATs/AT-01.md`
  - `FR-011`, `FR-015`, `FR-017`, `FR-018`, `FR-021`
- Include evidence of passing integration and contract tests before merge.
