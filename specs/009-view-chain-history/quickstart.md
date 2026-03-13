# Quickstart: View Chain History

## Goal

Validate that the chain panel shows ordered history, updates in real time, supports long chains, and resyncs on mismatch without interrupting gameplay.

## Prerequisites

- Active match session with at least 3 chain entries
- Realtime updates enabled
- Ability to simulate a long chain (50+ entries)

## Steps

1. Open the match UI and reveal the chain panel.
2. Confirm entries are ordered from first to most recent and the most recent entry is highlighted.
3. Commit a valid move from another client and verify the chain updates without refresh.
4. Extend the chain past 50 entries and verify older items collapse/paginate while order remains correct.
5. Simulate a missed update and trigger resync; verify the chain matches the authoritative snapshot.
6. Open the chain panel as a spectator and confirm read-only access with live updates.

## Expected Results

- Chain order remains correct in all steps.
- Updates appear within 1 second of server confirmation.
- Resync completes within 2 seconds and removes stale state.
- Chain panel does not block turn interactions.
