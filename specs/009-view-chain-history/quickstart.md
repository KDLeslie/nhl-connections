# Quickstart: View Chain History

## Goal

Validate that the chain panel shows ordered history, updates in real time, supports long chains, and resyncs on mismatch without interrupting gameplay.

## Prerequisites

- Active match session with at least 3 chain entries
- Realtime updates enabled
- Ability to simulate a long chain (50+ entries)

## Steps

1. Open the match UI and reveal the chain panel.
2. Confirm entries are ordered from first to most recent, the most recent entry is highlighted, and each non-initial link renders inline explanation context (primary plus supporting records when available).
3. Commit a valid move from another client and verify the chain updates without refresh.
4. Extend the chain past 50 entries and verify older items collapse/paginate while order remains correct.
5. Simulate a missed update and trigger resync; verify the chain matches the authoritative snapshot.
6. Open the chain panel as a spectator and confirm read-only access with live updates.

## Expected Results

- Chain order remains correct in all steps.
- Updates appear within 1 second of server confirmation.
- Resync completes within 2 seconds and removes stale state.
- Chain panel does not block turn interactions.

## Traceability Notes

- `UCs/UC-09.md` and `SCs/SC-09.md` map to automated coverage in:
  - `backend/tests/acceptance/chain-history.at-09.acceptance.test.js` (AT-09-01 through AT-09-07)
  - `backend/tests/contract/chain-snapshot.contract.test.js`
  - `backend/tests/contract/chain-realtime.contract.test.js`
  - `backend/tests/integration/chain-snapshot.test.js`
  - `backend/tests/integration/chain-realtime.test.js`
  - `frontend/tests/integration/chain-panel-realtime.test.tsx`
  - `frontend/src/components/chain-panel/*.test.tsx`

## Success Criteria Validation

- **SC-001 (99% updates within 1s)**: Enforced through realtime update propagation assertions in
  `backend/tests/integration/chain-realtime.test.js` and
  `frontend/tests/integration/chain-panel-realtime.test.tsx`.
- **SC-002 (95% resyncs within 2s)**: Enforced through resync recovery assertions in
  `backend/tests/integration/chain-snapshot.test.js`,
  `backend/tests/contract/chain-realtime.contract.test.js`, and
  `frontend/src/services/chain/chainResync.test.ts`.
- **SC-003 (100% long-chain order correctness)**: Enforced through long-chain assertions in
  `backend/tests/acceptance/chain-history.at-09.acceptance.test.js` and
  `frontend/tests/integration/chain-panel-realtime.test.tsx`.
- **SC-004 (0 gameplay interruptions)**: Enforced through spectator/read-only and live-update assertions in
  `backend/tests/acceptance/chain-history.at-09.acceptance.test.js` and
  `frontend/src/components/chain-panel/ChainPanel.test.tsx`.
