# Quickstart: Invite Friends to Lobby

## Goal

Allow a player to invite friends from within a lobby and handle delivery, acceptance, capacity, and realtime join outcomes deterministically.

## Primary Flow

1. Player opens lobby and selects **Invite Friends**.
2. Client fetches and displays friends list with online/offline status.
3. Player selects friends and confirms invites.
4. Server creates invites, triggers in-app/push notifications, and returns invite statuses.
5. Invited friend accepts invite within 24 hours.
6. Server reserves a slot for 2 minutes and validates lobby capacity and session state.
7. Server connects invited friend to realtime server and adds them to the lobby.

## Offline Friend Flow

1. Player selects an offline friend.
2. Server queues invite until the friend’s next login (within expiry window).
3. If invite expires before login, friend receives expiration notice on next visit.

## Duplicate Invite Flow

1. Player selects a friend already invited or already in lobby.
2. Server blocks duplicate invite and returns an explanatory message.

## Delivery Failure Flow

1. Notification delivery fails.
2. Server marks delivery as failed and allows retry without duplicate invites.

## Capacity/Late-Join Failure Flow

1. Lobby becomes full or transitions to in-progress.
2. Friend accepts invite.
3. Server rejects join and returns the appropriate error (`LOBBY_FULL` or `LATE_JOIN_DENIED`).

## Realtime Failure Flow

1. Friend accepts invite and join begins.
2. Realtime connection fails.
3. Friend receives error and may retry acceptance within the reservation window.

## Validation Checklist

- Invite delivery/queue completes within 5 seconds for 95% of attempts.
- Invite acceptance resolves within 5 seconds for 95% of attempts.
- No duplicate invites for the same friend in a lobby session.
- Unauthorized invite attempts are always rejected.
