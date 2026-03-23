# UI Messaging Notes

## UC-07 Unlimited Turn Guesses

- `Validating...` appears when guess validation exceeds 500 ms.
- Invalid guesses keep the player on turn and show a rejection reason.
- Repeated invalid guesses use compact warning copy: `Still invalid. Try a different teammate.`
- Rate limiting uses cooldown copy: `Too many guesses in a short time.` with remaining seconds.
- Accepted guess copy: `Accepted. The chain advances to the next player.`

## UC-08 Show Current Turn

- Current-turn banner copy uses `Current Turn` with active player identity and countdown timer.
- Active participant row must show `On Turn` while inactive participants do not show this label.
- Resync progress copy: `Resyncing turn state...`
- Resync failure copy uses explicit retry guidance so stale state is not silently shown.
- Disconnect pause copy: `Waiting for the active player to reconnect.`
- Spectator lockout copy: `Spectator mode: gameplay input is disabled.`
