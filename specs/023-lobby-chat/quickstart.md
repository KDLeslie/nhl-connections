# Quickstart: Communicate with Players in Lobby

## Purpose

Validate real-time lobby chat delivery, validation, moderation, rate limiting, late-join history, idempotent resend behavior, and lobby-to-match chat locking for UC-23.

## Preconditions

- An authenticated lobby session exists with chat enabled.
- At least two participants are in the lobby for broadcast checks.
- Moderation and per-participant rate limiting are enabled.
- Test clients can send both HTTP and WebSocket chat requests with a `clientMessageId`.

## Local Checks

- Run `npm test` to execute automated tests.
- Run `npm run lint` to enforce style checks.

## Manual Verification Checklist

1. Send a valid message with a unique `clientMessageId` and confirm all participants receive the same message in the same server order.
2. Replay the same `clientMessageId` over the same interface and confirm no duplicate delivery occurs.
3. Submit an empty message, a message over 500 characters, and a message with unsupported characters; confirm structured validation errors are returned and no broadcast occurs.
4. Submit a message that violates moderation rules and confirm the structured moderation-block response and no delivery.
5. Simulate moderation service outage and confirm the fail-closed temporary-unavailable response contains `retryable` metadata.
6. Send more than 5 messages within 10 seconds from one participant and confirm the 15-second cooldown plus `retryAfterSeconds` metadata.
7. Verify another participant can still send allowed messages while the first participant is rate-limited.
8. Disconnect during send, reconnect once, and confirm the queued resend produces at most one delivered message.
9. Join as a late participant and confirm only the 50 most recent messages from the active session load in order.
10. Verify muted participants can read history but cannot send, and banned participants cannot send or load history.
11. Start the match and confirm the lobby chat becomes read-only and returns the locked-state message for new send attempts.

## Validation Record

- Date: 2026-03-16
- Automated backend contract/integration/performance validation: PASS
- Automated frontend client/component/integration validation: PASS
- Repository `npm test`: PASS
- Repository `npm run lint`: PASS
- Repository `npm run build`: PASS
- Repository `npm run test:coverage`: PASS
- Quickstart flow validation: satisfied by the automated UC-23 scenarios and repository gates above; no separate manual UI walkthrough was run in this session
