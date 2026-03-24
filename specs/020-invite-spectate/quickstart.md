# Quickstart: Invite Friends to Spectate

## Preconditions

- User is a participant in an active match.
- User has `spectate_invite` permission.
- Friend is in the player's friends list.

## 1. Send a spectate invite

**Request**: `POST /matches/{matchId}/spectate-invites`

**Body**:
```json
{
  "friendUserIds": ["friend-123"]
}
```

**Expected**:
- Returns invite with `deliveryStatus` of `delivered` or `queued`.
- Invite expires 24 hours from creation.

## 2. Accept a spectate invite

**Request**: `POST /matches/{matchId}/spectate-invites/{inviteId}/accept`

**Expected**:
- Returns `status=accepted` and `connected=true`.
- Spectator receives match state and cannot submit gameplay inputs.

## 3. Offline invite delivery

- If friend is offline, invite is queued until expiry.
- On next login, friend receives invite and may accept.

## 4. Capacity reached

- If 10 spectators already active, acceptance returns `CAPACITY_REACHED`.

## 5. Match ended before acceptance

- Acceptance returns `MATCH_ENDED` and spectator is not added.

## 6. Realtime connection failure

- Acceptance returns `REALTIME_CONNECT_FAILED`.
- User may retry acceptance without creating duplicate invites.

## 7. Spectator input blocked

- Gameplay input events from spectators are rejected with a spectator-mode message.

## Traceability

- UC: `UCs/UC-20.md`
- SC: `SCs/SC-20.md`
- AT: `ATs/AT-20.md`

## Validation Results

Validated on March 24, 2026.

- `node --test backend/tests/unit/spectate-invite-services.test.js backend/tests/unit/spectate-invite-routes.test.js backend/tests/contract/spectate-invite-*.contract.test.js backend/tests/integration/spectate-invite-*.test.js` -> PASS
- `npm run test -w frontend -- src/services/spectateInviteClient.test.ts src/components/spectateInvite/SpectateInvitePanel.test.tsx src/components/spectateInvite/SpectatorModeBanner.test.tsx tests/integration/spectate-invite-ui.test.tsx` -> PASS
- `npm run lint` -> PASS
- `npm run test:coverage` -> PASS, repository coverage gates remained at 100% including branch coverage
