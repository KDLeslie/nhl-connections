# Quickstart: Take Turn Naming Valid Teammate

**Spec**: `C:\Users\Mohammad\Documents\ECE493\Project\ece493_2026w_group09\specs\006-name-valid-teammate\spec.md`

## Goal

Verify that a player can submit a valid teammate name on their turn, with correct validation, rejection reasons, idempotent retry handling, and turn advancement behavior.

## Preconditions

- Backend and frontend dev servers are running using the project-standard workflow.
- Realtime server is reachable.
- An active match session exists with at least one chain entry.

## Steps

1. Start an active match and wait for your turn.
2. Submit a valid teammate name with a new client submission identifier.
3. Verify chain update, move metadata record, and turn advancement.
4. Retry the same submission delivery with the same client submission identifier and verify the original outcome is returned without another chain entry.
5. Submit an ambiguous name and verify disambiguation options are presented.
6. Submit invalid input (empty or invalid characters) and verify rejection with reason and corrective guidance.
7. Submit a non-teammate name and verify no-link rejection.
8. Submit a duplicate name and verify duplicate rejection with priorChainEntryId and priorOrderIndex.
9. Simulate validation-unavailable and verify submissions are blocked while you remain on turn and recovery guidance is shown.
10. Simulate next-player disconnect and verify disconnected players are skipped in seating order and the match pauses only if no connected players remain.

## Validation Notes

- Date: 2026-03-17 (America/Edmonton)
- Backend UC-06 suites executed and passed:
  - `node --test backend/tests/unit/turn-submission-services.test.js backend/tests/contract/turnSubmission.openapi.test.js backend/tests/contract/turnDisambiguate.openapi.test.js backend/tests/contract/turnRealtimeEvents.test.js backend/tests/integration/turnSubmitValid.test.js backend/tests/integration/turnSubmitAmbiguous.test.js backend/tests/integration/turnSubmitInvalid.test.js backend/tests/integration/turnSubmitDuplicate.test.js backend/tests/integration/turnSubmitUnavailable.test.js backend/tests/integration/turnAdvanceDisconnect.test.js backend/tests/integration/turnPerformance.test.js backend/tests/acceptance/turn-submission.at-06.acceptance.test.js`
- Frontend UC-06 suites executed and passed:
  - `npm run test -w frontend -- src/constants/turnCopy.test.ts src/services/turnSubmission.test.ts src/services/turnRealtimeSync.test.ts src/components/TurnSubmissionPanel/TurnSubmissionPanel.test.tsx`
- Result summary:
  - All targeted UC-06 test files passed with no failures.
