# Quickstart: Take Turn Naming Valid Teammate

**Spec**: `C:\Users\Mohammad\Documents\ECE493\Project\ece493_2026w_group09\specs\006-name-valid-teammate\spec.md`

## Goal

Verify that a player can submit a valid teammate name on their turn, with correct validation, rejection reasons, and turn advancement behavior.

## Preconditions

- Backend and frontend dev servers are running using the project-standard workflow.
- Realtime server is reachable.
- An active match session exists with at least one chain entry.

## Steps

1. Start an active match and wait for your turn.
2. Submit a valid teammate name not yet used in the chain.
3. Verify chain update, move metadata record, and turn advancement.
4. Submit an ambiguous name and verify disambiguation options are presented.
5. Submit invalid input (empty or invalid characters) and verify rejection with reason.
6. Submit a non-teammate name and verify no-link rejection.
7. Submit a duplicate name and verify duplicate rejection with earlier occurrence reference.
8. Simulate validation-unavailable and verify submissions are blocked while you remain on turn.
9. Simulate next-player disconnect and verify skip or pause behavior.
