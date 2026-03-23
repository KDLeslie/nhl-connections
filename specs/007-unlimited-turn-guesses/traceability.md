# Traceability Map: UC-07 Unlimited Turn Guesses

## User Story to Artifact Mapping

| Scope | Source | Automated Coverage |
|-------|--------|--------------------|
| Unlimited invalid guesses keep turn active | `UCs/UC-07.md` main scenario, FR-001/FR-004 | `backend/tests/integration/turnGuesses.invalid.test.js`, `backend/tests/acceptance/turn-guesses.at-07.acceptance.test.js` (AT-07-01) |
| Valid guess ends turn before expiry | `UCs/UC-07.md` step 7, FR-005 | `backend/tests/integration/turnGuesses.valid.test.js`, `backend/tests/acceptance/turn-guesses.at-07.acceptance.test.js` (AT-07-02) |
| Validating indicator when validation is slow | `SCs/SC-07.md` path 3a, FR-003 | `backend/tests/integration/turnGuesses.validating.test.js`, `backend/tests/contract/turnEvents.contract.test.js`, `backend/tests/acceptance/turn-guesses.at-07.acceptance.test.js` (AT-07-03) |
| Rate limit with cooldown | `SCs/SC-07.md` path 4a, FR-006 | `backend/tests/integration/turnGuesses.rateLimit.test.js`, `backend/tests/contract/turnGuesses.contract.test.js`, `backend/tests/acceptance/turn-guesses.at-07.acceptance.test.js` (AT-07-04) |
| Repeated invalid guess compact warning | `SCs/SC-07.md` path 6a, FR-007 | `backend/tests/integration/turnGuesses.invalid.test.js`, `backend/tests/acceptance/turn-guesses.at-07.acceptance.test.js` (AT-07-05), `frontend/src/components/TurnValidationFeedback/TurnValidationFeedback.test.tsx` |
| Near-expiry ordering by server timestamp | `SCs/SC-07.md` path 7a, FR-008 | `backend/tests/integration/turnGuesses.expiry.test.js`, `backend/tests/acceptance/turn-guesses.at-07.acceptance.test.js` (AT-07-06) |
| Operational observability signals | FR-009 | `backend/tests/unit/turn-guesses-services.test.js`, `backend/tests/contract/turnEvents.contract.test.js`, docs in `docs/observability.md` |
