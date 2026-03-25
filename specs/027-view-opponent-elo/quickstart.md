# Quickstart: View Opponents' ELO in Match (UC-27)

## Objective

Verify that current match participants can load opponent rating context from the roster or participant panel, exact ELO appears only in ranked modes, restricted modes show only `rating hidden`, provisional or unrated opponents are labeled correctly, temporary retrieval failures keep the roster usable with both automatic and manual retry, and reconnect-triggered reload restores policy-compliant participant rating context.

## Preconditions

- A ranked match or pre-match room exists with at least two current participants who have established ELO values.
- A second match or pre-match room exists in a non-ranked or privacy-restricted mode with at least two current participants who would otherwise have established ELO values.
- A validation scenario exists with at least one participant who has no established ELO.
- The environment can observe:
  - pre-match roster view
  - in-game participant panel
  - reconnect or resync behavior for the active match
- The environment can simulate:
  - temporary rating retrieval outage
  - participant join or leave during a refresh cycle

## Validation Flow

### 1) Verify ranked-match exact opponent ELO display (AT-27-01)
1. Open the pre-match roster or in-game participant panel for a ranked match with established-rated opponents.

Expected:
- The system requests current rating context for all current participants in that match.
- Each eligible opponent shows exact ELO next to the correct participant name.
- The player can compare opponent rating context without leaving the match view.

### 2) Verify provisional or unrated labeling (AT-27-02)
1. Open a match roster that includes at least one participant without an established rating.

Expected:
- That participant is labeled provisional or unrated.
- No fabricated exact ELO is shown for that participant.
- Other participants still show their correct policy-permitted state.

### 3) Verify restricted-mode `rating hidden` display (AT-27-04 + clarification)
1. Open the roster or participant panel for a non-ranked or privacy-restricted match containing participants with established ratings.

Expected:
- The system does not show exact opponent ELO.
- Each affected opponent shows only `rating hidden`.
- No tiers, ranges, or masked numeric substitutes appear.

### 4) Verify temporary-unavailable handling and retry behavior (AT-27-03 + clarification)
1. Open the roster or participant panel while simulating a temporary rating retrieval outage.

Expected:
- The roster remains usable.
- A temporary-unavailable notice is shown.
- The system schedules an automatic retry.
- A manual retry action is visible to the player.

### 4a) Verify successful recovery after temporary failure
1. After the temporary failure scenario above, restore rating retrieval availability.
2. Wait for automatic retry or trigger manual retry.

Expected:
- The temporary-unavailable state is replaced with the correct current participant rating states.
- Ranked matches restore exact ELO for established-rated opponents.
- Restricted modes restore `rating hidden`.
- No participant is shown another participant's rating state.

### 5) Verify mixed-state roster handling (spec edge cases)
1. Open a roster containing a combination of:
   - established-rated opponents
   - provisional or unrated opponents
   - restricted-mode display
   - at least one temporarily unavailable participant state

Expected:
- Each participant shows the correct per-participant state.
- Temporary failure for one participant does not force exact ELO or provisional labels onto another participant.
- The roster remains readable and usable while retries continue.

### 6) Verify participant-identity alignment during roster changes (spec edge cases)
1. Open the roster.
2. While a refresh or retry is in progress, simulate a participant leaving or the roster order changing.

Expected:
- No departed participant remains visible in the active roster.
- Returned rating states remain attached to the correct current participant identities.
- No stale value appears under a different participant name.

### 7) Verify reconnect-triggered reload (spec clarification / CR-004)
1. Open the in-game participant panel.
2. Simulate a disconnect and then reconnect or resync the active match.

Expected:
- The client reloads participant rating context through the same match-scoped retrieval behavior.
- Returned display matches the current visibility policy and current roster membership.
- Turn state, timers, and gameplay validation remain unchanged by the rating-view reload.

### 8) Run automated validation and traceability checks
1. Execute the project checks:
   - `node --test tests/contract/match-participant-ratings/*.test.js`
   - `node --test tests/integration/match-participant-ratings/*.test.js`
   - `npm test`
   - `npm run lint`
   - `npm run prepush`
2. Confirm coverage against:
   - `AT-27-01` ranked exact display
   - `AT-27-02` provisional or unrated labeling
   - `AT-27-03` temporary-unavailable handling
   - `AT-27-04` restricted display policy
   - contract tests for match-scoped access, `rating hidden` suppression, retry semantics, and partial-success handling
   - participant-identity alignment and reconnect-reload validation

Expected:
- Automated checks pass.
- Traceability remains consistent across UC-27, SC-27, AT-27, the spec, and this plan.

## Request Matrix

### Registered participant request

```http
GET /api/matches/{matchId}/participants/ratings?phase=pre_match&source=roster_open
x-session-id: registered-session-id
x-match-participant-id: participant-registered
```

Expected:
- Ranked matches may return exact opponent ELO.
- Non-ranked or privacy-restricted matches return `rating_hidden`.

### Guest participant request

```http
GET /api/matches/{matchId}/participants/ratings?phase=in_match&source=panel_open
x-player-role: guest_user
x-guest-session-id: guest-session-id
x-match-participant-id: participant-guest
```

Expected:
- Guest participants can retrieve only the same match-scoped participant context permitted to them for that active match.
- Guest access remains denied when guest participation is not allowed or the guest session is invalid.

### Admin denial request

```http
GET /api/matches/{matchId}/participants/ratings?phase=in_match&source=panel_open
x-session-id: admin-session-id
x-match-participant-id: participant-admin
```

Expected:
- The request is rejected because UC-27 does not introduce an admin spectator override for live opponent-rating visibility.

## Traceability

- UC: `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/UCs/UC-27.md`
- SC: `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/SCs/SC-27.md`
- AT: `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/ATs/AT-27.md`
- Spec: `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/027-view-opponent-elo/spec.md`
- Plan: `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/027-view-opponent-elo/plan.md`
- Research: `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/027-view-opponent-elo/research.md`
- Data model: `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/027-view-opponent-elo/data-model.md`
- Contract: `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/027-view-opponent-elo/contracts/match-participant-rating-api.md`
