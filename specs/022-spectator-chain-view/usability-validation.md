# Usability Validation: SC-004 Endpoint Clarity

## Goal

Validate that spectators can quickly identify the current chain endpoint while using the UC-22 spectator shell.

## Success Threshold

- At least 90% of participants identify the most recent chain entry without assistance.
- At least 90% of participants correctly explain that spectator mode is read-only.

## Method

1. Recruit 10 internal participants who have not worked on the spectator-chain implementation.
2. Seed a spectate session with:
   - one short chain,
   - one 50+ entry chain,
   - one restricted-live chain,
   - one guest spectator session.
3. Ask each participant to complete these tasks without guidance:
   - identify the latest accepted player,
   - expand one older chain link and explain the evidence shown,
   - describe what actions are disabled in spectator mode,
   - recover after a simulated resync/loading message.
4. Record:
   - whether the participant identified the latest link correctly,
   - time to identify the latest link,
   - whether the participant recognized the read-only state,
   - any confusion around the collapse toggle or restricted-mode message.

## Evidence To Capture

- Screen recording or live observer notes for each task.
- Per-participant yes/no success outcomes for endpoint identification.
- Aggregated confusion themes, especially around:
  - the "Most recent" badge,
  - the read-only submission panel copy,
  - the "Show earlier connections" toggle,
  - the restricted-mode message.

## Follow-Up Rule

- If fewer than 9 of 10 participants identify the latest link correctly, revisit the endpoint emphasis in `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/components/spectator/SpectatorChainEntry/SpectatorChainEntry.tsx` and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/frontend/src/app.css` before closing UC-22.
