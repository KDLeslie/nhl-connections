# UI Messaging Notes

## UC-07 Unlimited Turn Guesses

- `Validating...` appears when guess validation exceeds 500 ms.
- Invalid guesses keep the player on turn and show a rejection reason.
- Repeated invalid guesses use compact warning copy: `Still invalid. Try a different teammate.`
- Rate limiting uses cooldown copy: `Too many guesses in a short time.` with remaining seconds.
- Accepted guess copy: `Accepted. The chain advances to the next player.`
