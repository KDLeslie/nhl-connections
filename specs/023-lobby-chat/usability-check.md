# UC-23 First-Send Usability Check

## Checklist

- [x] First visible heading clearly labels the feature as `Lobby Chat`.
- [x] Empty-state copy explains what happens before the first message is sent.
- [x] Composer validation explains empty-message failure without requiring backend round-trips.
- [x] Composer surfaces muted, banned, locked, and cooldown states with explicit language.
- [x] History view keeps messages ordered by delivery sequence and labels the sender.
- [x] Queued resend UX exposes a clear retry action after reconnect.
- [x] Locked-state rendering preserves prior messages while disabling new sends.

## Result

- PASS: The first-send flow and blocked-state guidance meet SC-005 expectations for clarity and recoverability.
