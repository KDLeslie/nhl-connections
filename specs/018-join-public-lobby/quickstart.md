# Quickstart: Join Public Lobby

## Goal

Allow a player to find and join an available public lobby quickly, with deterministic handling of no-availability, full-lobby races, connection failures, and authentication failures.

## Primary Flow

1. Player selects **Join Public Lobby** from the main menu.
2. Client submits `POST /lobbies/public/join` with matchmaking preferences (region, settings).
3. Server searches for an open lobby with capacity and compatible settings.
4. On success, server returns `assigned` with lobby assignment data and a state snapshot.
5. Client connects to realtime transport using the provided token and synchronizes lobby state.

## No-Lobby Flow

1. Server returns `result: no_lobby` with options:
   - Continue searching
   - Create a new public lobby
   - Return to the main menu
2. Client prompts the player to choose an option.

## Full-Lobby Race Flow

1. If the selected lobby becomes full before join completes, server returns `result: retrying`.
2. Client waits for the retry window or re-submits join as instructed.
3. If no lobby is found after retry, follow the no-lobby flow.

## Connection Failure Flow

1. If realtime connection fails after assignment, server marks the assignment as failed.
2. Client displays an error and offers to retry matchmaking.
3. No ghost participant remains in the lobby.

## Authentication Failure Flow

1. If session validation fails, server returns `401`.
2. Client offers login retry or guest continuation (if enabled).

## Late-Join Denied Flow

1. If lobby transitions to in-progress before join completes, server returns `result: late_join_denied`.
2. Client resumes matchmaking automatically or prompts the player to retry.

## Validation Checklist

- Join succeeds within 5 seconds in 95% of attempts.
- No ghost participants after connection failures.
- No duplicate lobby assignments during rapid retries.
- No late-join entry once a lobby is in progress.
