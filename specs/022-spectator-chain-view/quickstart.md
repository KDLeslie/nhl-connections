# Quickstart: View Full Connection Chain as Spectator

## Purpose

Validate spectator chain visibility, real-time updates, restricted-mode behavior, and resync recovery for UC-22.

## Preconditions

- A match exists with at least one chain entry.
- Spectator mode is enabled.
- Restricted mode can be toggled for a match.

## Local Checks

- Run `npm test` to execute automated tests.
- Run `npm run lint` to enforce style checks.

## Manual Verification Checklist

1. Join a match as a spectator and open the chain view; confirm entries appear in chronological order with the most recent highlighted.
2. Trigger a valid move and confirm the chain appends a new entry in real time.
3. Join mid-match and confirm a loading state appears until the full snapshot is available.
4. Simulate a long chain exceeding 50 entries and confirm older entries are collapsed or paginated but remain accessible.
5. Enable restricted mode during live play and confirm the chain view shows an unavailability message until match completion.
6. After match completion, confirm the chain becomes viewable in restricted mode.
7. Simulate a network drop and confirm a resync replaces local data with the authoritative snapshot.
8. Expand a chain entry and confirm evidence details (team + season) appear on demand.
