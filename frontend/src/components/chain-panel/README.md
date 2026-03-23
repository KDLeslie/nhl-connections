# Chain Panel (UC-09)

## Purpose

Render the read-only chain history panel for active participants and spectators.

## Behavior

- Fetches authoritative chain snapshots from `GET /api/matches/:matchId/chain`
- Applies realtime `chain.updated` payloads in order
- Detects version mismatch and triggers a resync request
- Shows a retry banner if resync fails
- Collapses older entries when chain length exceeds `50`
- Highlights the newest entry with a `Newest` badge
- Displays submitter metadata when available
- Shows validation details when available, otherwise displays `Details unavailable for this link.`

## Accessibility Notes

- Status and error messaging use live regions (`role="alert"` and `role="note"`)
- Spectator context includes explicit `Read-only spectator view` messaging
