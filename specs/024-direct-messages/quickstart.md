# Quickstart: Message Friends and View Chat History

## Purpose

Validate direct-message thread loading, friend-only access, persistent history, online and offline delivery behavior, moderation, storage failure handling, and local thread deletion for UC-24.

## Preconditions

- Two authenticated registered-player accounts exist.
- At least one confirmed friendship exists between the test accounts.
- Chat persistence and moderation services are available.
- Test environment can simulate an offline recipient, storage failure, and history-load failure.

## Local Checks

- Run `npm test` to execute automated tests.
- Run `npm run lint` to enforce style checks.

## Manual Verification Checklist

1. Open a direct-message thread with a confirmed friend and verify ordered history loads.
2. Send a valid message to an online friend and verify sender and recipient thread updates.
3. Send a valid message to an offline friend and verify pending delivery followed by correct thread availability on the recipient's next login.
4. Submit an empty or oversized message and verify validation failure without a new chat entry.
5. Trigger a moderation block and verify no new conversation entry is stored.
6. Simulate history retrieval failure and verify retry messaging while allowing sending if the write path still works.
7. Simulate storage failure and verify `Message not sent` with no partial chat entry.
8. Attempt to message a non-friend and verify the send is blocked and no new thread is created.
9. Hide a thread locally and verify it disappears only for the requesting player while remaining visible to the other participant.
10. Resend the same accepted payload with the same `clientMessageId` inside the 10-minute dedupe window and verify the API returns `409` with the original `existingMessageId` and no duplicate message entry.
11. Send more than 20 accepted messages from one sender inside 60 seconds and verify the API returns `429`, `Retry-After`, and `retryAfterSeconds` metadata without creating a new message.
12. Trigger a moderation block and verify the audit endpoint can retrieve the resulting moderation event by `eventId` without exposing blocked content as conversation history.
