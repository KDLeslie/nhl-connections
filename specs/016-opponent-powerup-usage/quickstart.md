# Quickstart: Show Opponent Powerup Usage (UC-16)

## Objective

Verify that successful opponent powerup use becomes visible to connected players, rapid-sequence uses remain separately ordered, reconnecting players recover missed visibility through reconnect-time summaries, text fallback preserves meaning when richer rendering fails, and rejected activations produce no false successful-use notice.

## Preconditions

- An active multiplayer match exists with at least two participants.
- Test sessions cover both `guest_user` and `registered_user` participant roles.
- The environment can observe:
  - one opponent who activates the powerup
  - at least one connected non-activating participant
  - a reconnecting participant
  - non-live review access for authorized participant or `admin`
- The environment can simulate:
  - a successful powerup activation with an observable state change
  - two close-together successful opponent activations
  - a temporary disconnect for a receiving participant
  - inability to render the richer opponent usage presentation
  - a rejected powerup activation attempt

## Validation Flow

### 1) Verify live opponent usage visibility for successful use (AT-16-01)
1. Open the live match as a non-activating participant.
2. Have another participant successfully activate a valid powerup.

Expected:
- The system emits one authoritative opponent-usage outcome after the successful activation is accepted.
- Connected non-activating participants see who used the powerup and what effect occurred.
- The visible live match state matches the same accepted outcome.

### 2) Verify rapid-sequence opponent usage ordering (clarification)
1. Trigger two successful opponent powerup uses in close succession.
2. Observe receiving participants.

Expected:
- Each successful use appears as a separate notice.
- Notices remain in accepted-outcome order.
- No valid notice is replaced or merged incorrectly.

### 3) Verify reconnect-time recovery for missed opponent usage (AT-16-02 + clarification)
1. Disconnect a receiving participant before a successful opponent powerup use is delivered.
2. Trigger the successful opponent powerup use.
3. Reconnect the participant.

Expected:
- The reconnecting participant receives a reconnect-time summary rather than a replay of the original live notice.
- The reconnect summary identifies the opponent and final effect.
- The reconnecting participant resumes from the same authoritative state as connected participants.
- If multiple successful opponent usages were missed during the disconnect, the participant receives one reconnect summary per missed usage in authoritative order.

### 4) Verify text fallback when richer rendering fails (AT-16-03)
1. Force the richer opponent-usage presentation to fail for a receiving participant.
2. Trigger a successful opponent powerup use.

Expected:
- The participant still sees a text-based opponent usage notice.
- The fallback preserves the opponent identity and gameplay effect.
- Gameplay can continue without losing critical visibility.

### 5) Verify rejected activation suppression (AT-16-04)
1. Attempt an opponent powerup activation that server rules reject.
2. Observe other participants.

Expected:
- No successful opponent-usage notice is shown.
- Shared visible match state remains unchanged by the rejected attempt.
- Opponents are not misled into believing a successful use occurred.

### 6) Verify admin review remains non-live only (clarification)
1. Observe a successful opponent powerup use during an active match.
2. Confirm that an `admin` session does not subscribe to or receive the live opponent notice.
3. Query the authorized non-live review path after or outside the live flow.

Expected:
- `admin` receives no live opponent-usage notice.
- The same successful use is available through approved non-live review records only.
- The review record identifies who used the powerup, which powerup was used, what effect occurred, and the authoritative outcome order/version without recreating a live notice.

### 7) Run the moderated comprehension evaluation (SC-006)
1. Recruit at least 20 players who will observe opponent powerup usage notices or reconnect summaries.
2. Show each participant at least one successful live opponent usage notice or reconnect-time summary in a controlled validation session.
3. Ask each participant to explain what changed in the match without facilitator help.

Expected:
- At least 90% of participants correctly explain the actor and resulting gameplay change.
- The evaluation notes distinguish live-notice comprehension from reconnect-summary comprehension when both are used.
- Results are recorded as SC-006 validation evidence alongside the automated checks.

## Traceability

- UC: `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/UCs/UC-16.md`
- SC: `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/SCs/SC-16.md`
- AT: `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/ATs/AT-16.md`
- Spec: `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/016-opponent-powerup-usage/spec.md`
- Plan: `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/016-opponent-powerup-usage/plan.md`
- Research: `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/016-opponent-powerup-usage/research.md`
- Data model: `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/016-opponent-powerup-usage/data-model.md`
- Contract: `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/016-opponent-powerup-usage/contracts/opponent-powerup-usage-sync-api.md`
