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
- Shows inline per-link explanation bundles (primary + supporting records) for each non-initial chain link
- Omits link explanations for the starting player and surfaces transparency warnings when explanation detail is incomplete

## Accessibility Notes

- Status and error messaging use live regions (`role="alert"` and `role="note"`)
- Spectator context includes explicit `Read-only spectator view` messaging
