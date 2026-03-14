# Traceability: UC-01 Optional Player Account

## Artifact Links

- Use case: `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/UCs/UC-01.md`
- Scenario: `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/SCs/SC-01.md`
- Acceptance suite: `/home/jason/Winter2026/ECE493/project/ece493_2026w_group09/ATs/AT-01.md`

## Requirement Coverage

| Requirement | Automated Coverage |
|-------------|--------------------|
| FR-001, FR-002, FR-006, FR-007, FR-010, FR-013, FR-016, FR-019 | `backend/tests/contract/registration.success.contract.test.js`, `backend/tests/integration/registration.success.integration.test.js`, `backend/tests/integration/registration.password-hashing.integration.test.js`, `backend/tests/acceptance/registration.at-01.acceptance.test.js` |
| FR-003, FR-004, FR-005, FR-020 | `backend/tests/contract/registration.validation.contract.test.js`, `backend/tests/contract/registration.validation-codes.contract.test.js`, `backend/tests/integration/registration.validation.integration.test.js`, `backend/tests/integration/registration.password-policy.integration.test.js`, `backend/tests/acceptance/registration.at-01.acceptance.test.js` |
| FR-008, FR-009 | `backend/tests/contract/registration.failure.contract.test.js`, `backend/tests/integration/registration.failure.integration.test.js`, `backend/tests/integration/registration.recovery.integration.test.js`, `backend/tests/acceptance/registration.at-01.acceptance.test.js` |
| FR-011, FR-021, NFR-003 | `backend/tests/contract/registration.throttle.contract.test.js`, `backend/tests/integration/registration.throttle.integration.test.js`, `backend/tests/acceptance/registration.at-01.acceptance.test.js` |
| FR-012 | `backend/tests/integration/registration.password-policy.integration.test.js`, `backend/tests/acceptance/registration.at-01.acceptance.test.js` |
| FR-014 | `backend/tests/contract/registration.validation.contract.test.js`, `backend/tests/acceptance/registration.at-01.acceptance.test.js` |
| FR-015, FR-017, NFR-004 | `backend/tests/contract/registration.idempotency.contract.test.js`, `backend/tests/integration/registration.concurrent.integration.test.js`, `backend/tests/integration/registration.concurrent-load.integration.test.js`, `backend/tests/acceptance/registration.at-01.acceptance.test.js` |
| FR-018 | `backend/tests/integration/registration.kpi-policy.integration.test.js`, `backend/tests/integration/registration.metrics-aggregation.integration.test.js` |
| NFR-001 | `backend/tests/integration/registration.security-redaction.integration.test.js`, `backend/tests/unit/security-events.test.js` |
| NFR-002 | `backend/tests/integration/registration.metrics-aggregation.integration.test.js`, `backend/tests/unit/registration-metrics.test.js` |

## Frontend Coverage

- UI flow and active-account state transition: `frontend/src/components/RegisterPage/RegisterPage.test.tsx`
- Field-level and submission-level validation states: `frontend/src/components/RegistrationForm/RegistrationForm.test.tsx`
- Throttle notice rendering: `frontend/src/components/RegistrationForm/ThrottleNotice.test.tsx`
- Retryable failure notice rendering: `frontend/src/components/RegistrationForm/CreationFailureNotice.test.tsx`
- Service response mapping: `frontend/src/services/registrationService.test.ts`

## Notes

- The automated acceptance suite for `AT-01` lives in `backend/tests/acceptance/registration.at-01.acceptance.test.js`.
- The test files above are implemented in this branch; execute the workspace test commands from the repository root to collect fresh pass/fail evidence.
