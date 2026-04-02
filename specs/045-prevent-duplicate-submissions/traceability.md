# UC-45 Traceability Matrix

## Coverage Summary

| Requirement | Tests |
| --- | --- |
| FR-001 / FR-002 / FR-006 | `tests/integration/uc45-duplicate-rejection.int.test.js`, `tests/integration/uc45-non-duplicate-accept.int.test.js`, `backend/tests/acceptance/prevent-duplicate-submissions.at-45.acceptance.test.js` |
| FR-003 / FR-003a | `tests/contract/uc45-duplicate-rejection.contract.test.js`, `backend/tests/acceptance/prevent-duplicate-submissions.at-45.acceptance.test.js` |
| FR-004 / FR-008 | `tests/integration/uc45-duplicate-rejection.int.test.js`, `backend/tests/acceptance/prevent-duplicate-submissions.at-45.acceptance.test.js` |
| FR-007 / FR-014 / FR-016 | `tests/contract/uc45-unavailable-guidance.contract.test.js`, `tests/integration/uc45-fallback.int.test.js`, `backend/tests/acceptance/prevent-duplicate-submissions.at-45.acceptance.test.js` |
| FR-009 | `tests/integration/uc45-cancel.int.test.js`, `backend/tests/acceptance/prevent-duplicate-submissions.at-45.acceptance.test.js` |
| FR-010 / FR-011 / FR-012 | `tests/integration/uc45-non-duplicate-accept.int.test.js`, `backend/tests/acceptance/prevent-duplicate-submissions.at-45.acceptance.test.js` |
| FR-013 / FR-015 | `tests/integration/uc45-conflict-tiebreak.int.test.js` |
| NFR-001 / SC-006 | `tests/integration/uc45-duplicate-latency.int.test.js` |

## Contract References

- `specs/045-prevent-duplicate-submissions/contracts/duplicate-player-submission-api.md`
- `tests/contract/uc45-*.contract.test.js`

## Acceptance References

- `ATs/AT-45.md`
- `backend/tests/acceptance/prevent-duplicate-submissions.at-45.acceptance.test.js`
