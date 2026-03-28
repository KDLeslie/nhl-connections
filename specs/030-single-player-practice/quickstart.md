# Quickstart: Connect Two Random NHL Players in Single-Player Practice (UC-30)

## Objective

Validate the full single-player practice flow: random challenge startup, teammate-chain progression, deterministic rejection behavior, completion metrics, and graceful startup/exit failures.

## Preconditions

- Single-player practice entry point is accessible.
- NHL player graph data is available for teammate/path validation.
- Test harness can simulate generation failures and startup timeout behavior.
- Session context exists for guest or registered user.

## Validation Flow

### 1) Start practice challenge (AT-30-01)
1. Navigate to landing page.
2. Select `Single-Player Practice`.

Expected:
- New practice attempt starts.
- Start Player and End Player are shown.
- Input/progress area is enabled.

### 2) First valid connection (AT-30-02)
1. Submit a known teammate of Start Player.

Expected:
- Submission accepted.
- Current player advances.
- Chain updates in order.
- Step count increments by one.

### 3) Complete chain to End Player (AT-30-03, AT-30-04)
1. Continue valid teammate submissions until End Player is submitted.

Expected:
- Attempt transitions to completed.
- Further submissions are blocked.
- Results show total step count and known shortest-path length.
- Shortest-path length is not visible before completion.

### 4) Invalid teammate rejection (AT-30-05)
1. Submit recognized NHL player who is not a teammate of current player.

Expected:
- Submission rejected with invalid-connection message.
- Current player/chain/step count unchanged.

### 5) Unrecognized player rejection (AT-30-06)
1. Submit unrecognized or invalid player text.

Expected:
- Submission rejected with unrecognized-player message.
- Current player/chain/step count unchanged.

### 6) Exit active attempt (AT-30-07)
1. Start a challenge.
2. Use exit/cancel action.

Expected:
- Attempt ends as abandoned.
- No completion confirmation shown.
- Player returns to prior menu/state.

### 7) Generation unavailable handling (AT-30-08)
1. Simulate pair-generation incapability.
2. Start practice.

Expected:
- System performs up to 3 automatic retries.
- If retries fail, startup does not enter broken active state.
- User sees stable failure message and manual `Try Again` option.

### 8) Chain display accuracy (AT-30-09)
1. Submit two valid players with one rejected attempt in between.

Expected:
- Displayed chain reflects only accepted submissions in order.
- Rejected attempts do not appear in chain.

### 9) Step count immutability on rejections (AT-30-10)
1. Capture current step count `N`.
2. Submit invalid teammate.
3. Submit unrecognized player.
4. Submit valid teammate.

Expected:
- Step count remains `N` after both rejections.
- Step count becomes `N+1` after accepted submission.

### 10) Repeated-player rejection (Clarification FR-016)
1. Submit a valid player already present in chain.

Expected:
- Submission rejected as repeated player.
- Current player/chain/step count unchanged.

### 11) Startup timeout handling (Clarification FR-017)
1. Simulate startup generation/validation taking longer than 15 seconds.

Expected:
- Startup fails gracefully with retry flow.
- No hanging startup state.
- No active attempt is created.

### 12) Structured rejection payload validation (FR-008a)
1. Trigger each rejection class: invalid player, non-teammate, repeated player, dependency unavailable.

Expected:
- Every rejection includes `reasonCategory`.
- Every rejection includes immediate corrective `nextStep`.
- Every rejection includes explicit unchanged-progress confirmation.

### 13) In-progress initialization fields (FR-018)
1. Start a new practice attempt and inspect startup success payload.

Expected:
- Payload includes Start Player, End Player, current player, accepted chain sequence, and step count.
- `currentPlayer` equals Start Player at initialization.

## Traceability

- UC: `UCs/UC-30.md`
- SC: `SCs/SC-30.md`
- AT: `ATs/AT-30.md`
- Spec: `specs/030-single-player-practice/spec.md`
- Plan: `specs/030-single-player-practice/plan.md`
- Research: `specs/030-single-player-practice/research.md`
- Data model: `specs/030-single-player-practice/data-model.md`
- Contract: `specs/030-single-player-practice/contracts/single-player-practice-api.md`

## Final Validation Commands

Use the following repo-root commands to validate the implemented UC-30 flow and final workspace gate:

```bash
node --test tests/contract/uc30/*.test.js
node --test tests/integration/uc30/*.test.js
npm run coverage -w backend
npm run coverage -w frontend
npm run prepush
```

Verified on 2026-03-27:

- `node --test tests/contract/uc30/*.test.js` exited `0` with 6 passing contract suites.
- `node --test tests/integration/uc30/*.test.js` exited `0` with 4 passing integration suites.
- `npm run prepush` exited `0`, including successful build, lint, backend coverage, and frontend coverage at 100%.
