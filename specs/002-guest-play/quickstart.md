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

## 4. Implemented Source Map

- Backend guest lifecycle and API files:
  - `backend/src/api/guest/guestAuthzGuard.js`
  - `backend/src/api/guest/guestSessionRoutes.js`
  - `backend/src/models/guest/guestSessionModel.js`
  - `backend/src/models/guest/guestThrottlePolicyModel.js`
  - `backend/src/models/guest/guestOperationalEventModel.js`
  - `backend/src/services/guest/retryWindowPolicy.js`
  - `backend/src/services/guest/cooldownPolicy.js`
  - `backend/src/services/guest/guestSessionManager.js`
  - `backend/src/services/guest/guestRealtimeIntegrityService.js`
  - `backend/src/services/guest/guestOperationalEventService.js`
  - `backend/src/services/guest/guestStartFlowService.js`
- Frontend guest entry files:
  - `frontend/src/pages/guest/GuestEntryPage.tsx`
  - `frontend/src/pages/guest/GuestEntryPage/GuestEntryPage.tsx`
  - `frontend/src/pages/guest/GuestEntryPage/GuestEntryPage.stories.tsx`
  - `frontend/src/services/guest/guestSessionApiClient.ts`
- All guest-play source files added for this feature start with purpose comments, and non-trivial orchestration functions include function-level documentation to satisfy the constitution quality gate.

## 5. Validate NFR and Security Constraints

- Ensure role remains `guest_user` in guest flow.
- Capture non-sensitive operational events for failure/cooldown/retry-expiry/reuse attempts.
- Ensure logs exclude plaintext credentials and secret values.
- Preserve server-authoritative gameplay semantics for all guest-entry multiplayer paths.

## 6. Traceability Checklist

- Link implementation evidence to:
  - `UCs/UC-02.md`
  - `SCs/SC-02.md`
  - `ATs/AT-02.md`
  - `FR-001` through `FR-014a`
  - `NFR-001` through `NFR-004`
- Verify evidence is consistent with `Traceability Matrix` in spec before merge.

### Implemented Test Evidence

- Contract:
  - `backend/tests/contract/guest/test_post_guest_sessions.contract.test.js`
  - `backend/tests/contract/guest/test_post_guest_retry_start.contract.test.js`
  - `backend/tests/contract/guest/test_delete_guest_session.contract.test.js`
  - `backend/tests/contract/guest/test_guest_authz_and_retry_after.contract.test.js`
- Integration:
  - `backend/tests/integration/guest/test_at02_01_guest_success.integration.test.js`
  - `backend/tests/integration/guest/test_at02_02_creation_failure.integration.test.js`
  - `backend/tests/integration/guest/test_at02_03_start_failure.integration.test.js`
  - `backend/tests/integration/guest/test_at02_04_retry_success.integration.test.js`
  - `backend/tests/integration/guest/test_at02_05_exit_termination.integration.test.js`
  - `backend/tests/integration/guest/test_safe_retry_state_timing.integration.test.js`
  - `backend/tests/integration/guest/test_guest_mode_scope.integration.test.js`
  - `backend/tests/integration/guest/test_guest_no_inactivity_timeout.integration.test.js`
  - `backend/tests/integration/guest/test_guest_retry_vs_cooldown.integration.test.js`
  - `backend/tests/integration/guest/test_guest_multiplayer_integrity.integration.test.js`
  - `backend/tests/integration/guest/test_guest_operational_events.integration.test.js`
- Acceptance:
  - `backend/tests/acceptance/guest.at-02.acceptance.test.js`
- Frontend:
  - `frontend/src/services/guest/guestSessionApiClient.test.ts`
  - `frontend/src/pages/guest/GuestEntryPage/GuestEntryPage.test.tsx`
  - `frontend/tests/guest/guestEntryPage.integration.test.tsx`
  - `frontend/src/App.test.tsx`

## 7. Verification Notes

- Focused guest backend suites passed on `2026-03-14` with:
  - `node --test --test-concurrency=1 backend/tests/unit/guest-services.test.js backend/tests/contract/guest/*.test.js backend/tests/integration/guest/*.test.js backend/tests/acceptance/guest.at-02.acceptance.test.js`
- Focused guest frontend suites passed on `2026-03-14` with:
  - `npm run test -w frontend -- src/services/apiClient.test.ts src/services/guest/guestSessionApiClient.test.ts src/pages/guest/GuestEntryPage/GuestEntryPage.test.tsx tests/guest/guestEntryPage.integration.test.tsx src/App.test.tsx`
- Full repository lint and full workspace coverage remain available for local execution before merge.

## 8. Quality Gate Checklist

- [x] Every changed source file begins with a short purpose comment.
- [x] Non-trivial guest lifecycle and UI orchestration functions include concise function-level documentation.
- [x] Contract, integration, frontend, and automated AT-02 acceptance coverage exist.
- [x] Guest quality-gate workflow added at `.github/workflows/guest-play-quality-gate.yml`.
- [x] Agent context refreshed with `.specify/scripts/bash/update-agent-context.sh codex` on `2026-03-14`.
