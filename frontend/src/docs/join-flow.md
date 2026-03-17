/* Purpose: Describe the UC-05 frontend join flow states, API contract mapping, and recovery actions. */

# Join Flow (UC-05)

## Entry Paths

- Random Match: sends `matchType=random` to `/api/matches/join`
- Private Lobby: sends `matchType=private` and a validated `lobbyCode`

## Result Handling

- `status=accepted`: render match id, slot id, status, and session type
- `status=rejected`: render rejection reason and available follow-up actions

## Retry + Recovery

- `connection_failed`: allow retry
- `timeout`: offer keep searching, change parameters, or create new lobby
- `lobby_full` or `late_join_disallowed`: offer alternative match/menu actions
- `invalid_code`: return to code entry
