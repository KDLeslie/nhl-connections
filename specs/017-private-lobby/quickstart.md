# Quickstart: Create Private Lobby

**Spec**: `C:\Users\Mohammad\Documents\ECE493\Project\ece493_2026w_group09\specs\017-private-lobby\spec.md`

## Goal

Verify a player can create a private lobby, receive an invite, connect successfully, and enforce invite-only visibility and pre-match host controls.

## Prerequisites

- Backend and frontend dev servers running
- Realtime server reachable
- Authenticated registered user available for hosting

## Steps

1. Create a private lobby with valid settings and verify lobby ID + invite code/link are returned.
2. Confirm lobby is not visible in public matchmaking results.
3. Regenerate the invite code and confirm the previous invite is invalid.
4. Remove a participant before match start and confirm they are removed.
5. Simulate realtime connection failure and confirm retry without lobby re-creation.
6. Disconnect host before match start and verify lobby remains for the 10-minute grace window.
7. Attempt to exceed max player limit (4) and verify validation error.

## Expected Results

- Lobby creation succeeds with correct host assignment and invite details.
- Private lobbies remain invite-only and are not publicly listed.
- Host controls (remove participant, regenerate invite) work before match start.
- Connection retry works without creating duplicate lobbies.
