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