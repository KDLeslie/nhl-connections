# Quickstart: Create Private Lobby

**Spec**: `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/017-private-lobby/spec.md`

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

## Verification Notes

- Date: 2026-03-15
- Environment: `/home/kaidenleslie/ECE493Project/ece493_2026w_group09`
- Validation mode: automated contract, integration, unit, component, page, lint, build, and coverage checks
- Manual browser walkthrough: not run separately in this pass; the scenarios below were verified through the automated suites listed here

## Validation Results

- `npm run build` -> PASS
- `npm run lint` -> PASS
- `npm run test:coverage` -> PASS
- `node --test --test-concurrency=1 backend/tests/unit/private-lobby-services.test.js backend/tests/contract/private-lobby-*.contract.test.js backend/tests/integration/private-lobby-*.integration.test.js` -> PASS
- `npm run test -w frontend -- src/services/privateLobbyService.test.ts src/services/realtime/lobbyEvents.test.ts src/components/PrivateLobbyCreateForm/PrivateLobbyCreateForm.test.tsx src/components/PrivateLobbyInvitePanel/PrivateLobbyInvitePanel.test.tsx src/components/PrivateLobbyParticipants/PrivateLobbyParticipants.test.tsx src/components/PrivateLobbyStatusBanner/PrivateLobbyStatusBanner.test.tsx src/pages/PrivateLobbyPage.test.tsx src/App.test.tsx src/pages/page-exports.test.tsx` -> PASS

## Step Coverage Mapping

- Step 1: Covered by `backend/tests/contract/private-lobby-create.contract.test.js`, `backend/tests/integration/private-lobby-create.integration.test.js`, and `frontend/src/pages/PrivateLobbyPage.test.tsx`
- Step 2: Covered by `backend/tests/integration/private-lobby-create.integration.test.js`, which asserts private lobbies are excluded from public listings
- Step 3: Covered by `backend/tests/contract/private-lobby-invite-regenerate.contract.test.js`, `backend/tests/integration/private-lobby-invite-regenerate.integration.test.js`, and `frontend/src/pages/PrivateLobbyPage.test.tsx`
- Step 4: Covered by `backend/tests/contract/private-lobby-remove-participant.contract.test.js`, `backend/tests/integration/private-lobby-remove-participant.integration.test.js`, and `frontend/src/pages/PrivateLobbyPage.test.tsx`
- Step 5: Covered by `backend/tests/contract/private-lobby-connect.contract.test.js`, `backend/tests/integration/private-lobby-connection-retry.integration.test.js`, and `frontend/src/pages/PrivateLobbyPage.test.tsx`
- Step 6: Covered by `backend/tests/integration/private-lobby-grace-window.integration.test.js`
- Step 7: Covered by `backend/tests/integration/private-lobby-validation.integration.test.js` and `frontend/src/components/PrivateLobbyCreateForm/PrivateLobbyCreateForm.test.tsx`
