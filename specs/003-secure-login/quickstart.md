# Quickstart: Implementing UC-03 Secure Player Login

## 1. Align Scope and Policies

- Confirm implementation aligns with:
  - `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/003-secure-login/spec.md`
  - `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/003-secure-login/plan.md`
  - `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/specs/003-secure-login/contracts/auth-login-api.md`

## 2. Implement Login and Security Flows

- Provide credential login entry and validation.
- Enforce lockout exactly at 10 consecutive failures for 15 minutes.
- Require one-time-code MFA for MFA-enabled accounts.
- Allow MFA retry with a valid one-time code while the challenge remains pending and unexpired.
- On successful second-device login, terminate prior active session and keep only the new session active.
- Retrieve profile data before granting gameplay access.
- Deny gameplay access and terminate login/session when profile retrieval is failed or partial.
- Keep login retryable after profile-unavailable denial once required profile fields (`identity`, `progress`, `elo`) are restored and complete.
- Keep authenticated sessions active during inactivity; end only on explicit logout or security revocation.

## 3. Add Required Automated Coverage

- Integration coverage mapped to AT-03:
  - `AT-03-01` valid login without remember-me
  - `AT-03-02` valid login with remember-me persistence behavior
  - `AT-03-03` invalid credentials + retry
  - `AT-03-04` lockout trigger after repeated failures
  - `AT-03-05` post-lockout recovery
  - `AT-03-06` MFA success
  - `AT-03-07` MFA invalid-factor handling
  - `AT-03-08` concurrent login terminates previous session
  - `AT-03-10` profile retrieval failure blocks access
  - `AT-03-11` partial profile retrieval blocks access
  - `AT-03-12` inactive session persists without timeout unless revoked/logout
- Contract tests for:
  - `/api/auth/login` success, invalid credentials, lockout, profile-unavailable responses
  - `/api/auth/login/mfa/verify` success, invalid code with retryable pending-challenge semantics, expired challenge behavior
  - `/api/auth/logout` explicit termination behavior
  - superseded session rejection after concurrent login replacement
  - profile-unavailable payload completeness semantics (`requiredFieldGroups`, `missingRequiredGroups`, `retryable`)

## 4. Validate Security and Operational Constraints

- Confirm RBAC behavior: authenticated access only as `registered_user`.
- Ensure failed-attempt counters and lockout windows are deterministic.
- Ensure observability captures lockout, MFA failure, session replacement, and profile-load failure/partial events.
- Ensure logs/telemetry exclude plaintext credentials, MFA codes, session tokens, and secrets.

## 5. Traceability Checklist

- Link implementation evidence to:
  - `UCs/UC-03.md`
  - `SCs/SC-03.md`
  - `ATs/AT-03.md`
  - `FR-001` through `FR-018`
  - `SC-001` through `SC-007`
- Verify evidence matches the spec `Traceability Matrix` before merge.
