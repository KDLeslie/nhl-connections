# Feature Specification: Show Opponent Powerup Usage

**Feature Branch**: `016-opponent-powerup-usage`  
**Created**: 2026-03-08  
**Status**: Draft  
**Input**: User description: "Create the specification for UC-16, Show Opponent Powerup Usage, for the NHL connections-oriented multiplayer game."

## Definitions

- **Opponent usage notice**: The player-visible indication that another active participant successfully used a powerup.
- **Successful activation outcome**: The accepted match result of a powerup use after game rules allow it and the match state changes accordingly.
- **Reconnect usage summary**: The restored explanation shown to a participant who missed a live opponent usage notice because of a temporary disconnect.
- **Text fallback**: A text-only version of the opponent usage notice shown when the richer visual presentation cannot be rendered.
- **Materially consistent information**: The same initiating opponent identity, powerup identity, accepted effect meaning, and authoritative outcome order/version, even if recipients receive different presentation variants such as rich notice, reconnect summary, or text fallback.
- **Current authoritative match state**: The newest server-accepted match state available to the participant at the moment a live notice or reconnect summary is shown.
- **Final resulting effect**: The accepted gameplay change that remains true after all later-authoritative state corrections needed for that specific powerup use have completed.
- **Non-live review record**: An approved review entry that identifies who used the powerup, which powerup was used, what effect occurred, and the authoritative outcome order/version without recreating a live match notice.

## Assumptions

- UC-16 begins only after another feature has already determined whether a powerup activation succeeds or fails.
- Live opponent usage visibility applies only to active participants in the same multiplayer match, not to spectators or users outside that match.
- Reconnecting participants receive a reconnect-time summary of missed opponent powerup usage instead of a replay of the original live notice, as long as the restored information is clear and current.
- If a participant misses more than one successful opponent powerup use during a disconnect, the participant receives one reconnect summary per missed usage outcome in accepted-outcome order rather than one aggregate summary.
- Opponents may infer remaining powerup inventory from visible use events, but the system does not newly reveal an exact remaining count unless another approved feature explicitly requires it.

## Clarifications

### Session 2026-03-08

- Q: When a player reconnects after missing an opponent's successful powerup use, what should they receive? → A: Show a reconnect-time summary of the missed opponent usage and its final effect.
- Q: If multiple successful opponent powerup uses happen close together, how should the receiving player see them? → A: Show each successful use as a separate notice in accepted-outcome order.
- Q: How should `admin` access work for opponent powerup usage visibility? → A: Admins do not receive live notices; they may only access non-live review records through approved review paths.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - See Opponent Powerups As They Happen (Priority: P1)

As a player in an active multiplayer match, I want to see when an opponent successfully uses a powerup so I can adjust my strategy with the same current understanding of the match.

**Why this priority**: Immediate visibility of opponent actions is the core value of UC-16. Without it, players lose transparency and cannot react fairly to match-changing powerups.

**Independent Test**: Can be fully tested by running an active match with at least two players, having one player successfully use a powerup, and verifying that each connected non-activating player sees who used it, what changed, the same authoritative match state, and a participant-facing non-live review record with matching actor/effect meaning.

**Main flow summary**: An opponent activates a powerup, the authoritative match flow accepts and applies the effect, the resulting usage notice is delivered to the other connected players in the match, each receiving client shows who used the powerup and what effect occurred, and play continues with shared understanding of the updated match state.

**Acceptance Scenarios**:

1. **Given** an active multiplayer match where one player successfully uses a powerup, **When** the accepted outcome is delivered to connected non-activating players, **Then** each of those players sees an opponent usage notice that identifies who used the powerup and what effect occurred.
2. **Given** a successful opponent powerup use changes the current match state, **When** receiving players view the notice, **Then** the visible match state they continue from matches the same accepted outcome described in the notice.
3. **Given** more than one connected opponent is present in the same match, **When** a successful powerup use occurs, **Then** each connected non-activating player receives materially consistent information about that use.
4. **Given** multiple successful opponent powerup uses are accepted close together, **When** receiving players observe the live match, **Then** they see each use as a separate notice in accepted-outcome order.
5. **Given** an opponent usage notice is shown, **When** receiving players reread that live notice during play, **Then** the notice communicates the successful use and effect without newly disclosing an exact remaining powerup count for the opponent.
6. **Given** a successful opponent powerup use is later examined through an approved non-live review path, **When** an authorized participant or `admin` opens the review record outside the live notice flow, **Then** the record identifies who used the powerup, which powerup was used, what effect occurred, and the authoritative outcome order/version without recreating a live notice.

---

### User Story 2 - Recover Missed Opponent Usage After Reconnect (Priority: P2)

As a player who temporarily disconnects during a live match, I want missed opponent powerup usage to be restored when I return so I do not resume play from stale or incomplete information.

**Why this priority**: Temporary disconnects are common enough in real-time play that reconnect recovery must preserve transparency and competitive integrity.

**Independent Test**: Can be tested by disconnecting a player before an opponent successfully uses a powerup, reconnecting that player during the same match, and confirming that the player regains clear information about who used the powerup and what effect it had.

**Recovery flow summary**: A receiving player misses the live opponent usage notice during a temporary disconnect, then reconnects, receives a reconnect-time summary of the missed successful use together with current match context, and resumes with synchronized understanding.

**Acceptance Scenarios**:

1. **Given** a player misses a live opponent usage notice because of a temporary disconnect, **When** that player reconnects during the same active match, **Then** the system shows a reconnect-time summary that identifies the opponent and the final resulting effect instead of replaying the original live notice.
2. **Given** play continued after the missed opponent powerup use, **When** the disconnected player returns, **Then** the restored information matches the current authoritative match state and does not present older conflicting information as current.
3. **Given** a player misses multiple successful opponent usage notices during one disconnect, **When** that player reconnects during the same active match, **Then** the system shows one reconnect summary per missed usage outcome in accepted-outcome order rather than one aggregated summary.

---

### User Story 3 - Keep Opponent Usage Visible in Degraded or Rejected Cases (Priority: P3)

As a player receiving opponent powerup updates, I want the system to stay readable when the full visual presentation fails, to stay quiet when a use is rejected, and to keep non-live review access separate from live play so I can trust what I see.

**Why this priority**: Fallback visibility and suppression of false success notices are less central than live delivery, but they are necessary for trust and consistent decision-making during a match.

**Independent Test**: Can be tested by forcing animation rendering failure for a receiving client, attempting an invalid powerup activation, and checking an `admin` session outside live play, then verifying that the fallback text remains clear, no false success notice appears for rejected use, and `admin` access remains limited to approved non-live review records.

**Alternative flow summary**: If the normal opponent usage presentation cannot render, players still receive text-based feedback; if a powerup activation is rejected, opponents receive no successful-usage notice and continue from unchanged shared state; and if an `admin` reviews the event later, that review remains separate from live play.

**Acceptance Scenarios**:

1. **Given** a receiving client cannot render the normal visual presentation for a successful opponent powerup use, **When** the accepted outcome arrives, **Then** the system shows a text fallback that still identifies the opponent and effect clearly enough for continued play.
2. **Given** a player attempts to use a powerup but the activation is rejected, **When** other players continue observing the live match, **Then** no successful opponent usage notice is shown, the shared match state remains unchanged by that rejected attempt, and opponent visibility remains limited to the fact that no successful use occurred.
3. **Given** a successful opponent powerup use is reviewed by an `admin` outside live play, **When** the `admin` accesses the approved non-live review path, **Then** the same successful use is available as a non-live review record only, the review record identifies who used the powerup, which powerup was used, what effect occurred, and the authoritative outcome order/version, and no live opponent notice is emitted to the `admin`.

### Edge Cases

- Multiple successful opponent powerup uses occur close together; each notice must remain separate and appear in accepted-outcome order.
- A reconnecting participant returns after additional turns have already been played and must receive only current, non-conflicting restored information.
- A reconnecting participant may have missed more than one successful opponent usage and must receive separate reconnect summaries in authoritative order.
- A receiving client can show text but not rich visuals; all critical actor-and-effect information must still remain visible.
- A rejected activation briefly appears pending on the initiating player's side; opponents must never see it presented as a successful shared outcome.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The system MUST notify each connected non-activating participant in an active multiplayer match when an opponent successfully activates a powerup.
- **FR-001a**: "Connected non-activating participant" MUST mean every other active participant in the same match except the initiating player, not only the subset whose visible state changed in the same way.
- **FR-002**: Each opponent usage notice MUST identify the opponent who used the powerup and describe the accepted gameplay effect in player-understandable language.
- **FR-003**: The visible live match state shown to receiving players MUST align with the same accepted outcome described in the opponent usage notice.
- **FR-004**: All connected non-activating participants in the same match MUST receive materially consistent information for the same successful opponent powerup use, meaning the same initiating opponent identity, powerup identity, accepted effect meaning, and authoritative outcome order/version even when presentation variants differ.
- **FR-004a**: If multiple successful opponent powerup uses are accepted close together, the system MUST present each use as a separate notice in accepted-outcome order rather than replacing or merging them.
- **FR-004b**: Each separate ordered opponent usage notice MUST remain tied to its own authoritative outcome order/version so later notices do not overwrite the meaning of earlier accepted uses.
- **FR-005**: The system MUST show a reconnect-time summary of missed opponent powerup usage to a participant who reconnects during the same active match after a temporary disconnect.
- **FR-006**: Reconnect restoration MUST let the returning participant determine who used the powerup and what final effect occurred without replaying the original live notice or presenting conflicting older information as current.
- **FR-006a**: If a participant misses multiple successful opponent usages during one disconnect, the system MUST provide one reconnect summary per missed usage outcome in accepted-outcome order rather than a single aggregated summary.
- **FR-007**: If the standard opponent usage presentation cannot be rendered, the system MUST provide a text fallback that still names the initiating opponent, identifies the powerup, and describes the accepted gameplay effect.
- **FR-008**: Rejected or otherwise unsuccessful powerup activation attempts MUST NOT be presented to opponents as successful usage.
- **FR-009**: Live opponent usage visibility MUST be limited to active participants in the affected match; `admin` users MUST NOT receive live notices and may access opponent usage information only through approved non-live review records.
- **FR-009a**: Each approved non-live review record MUST identify the initiating opponent, the powerup used, the accepted effect, and the authoritative outcome order/version without recreating or implying a live notice.
- **FR-010**: Opponent usage visibility in live notices, reconnect summaries, and non-live review records MUST communicate the successful use and resulting effect without newly exposing an exact remaining opponent powerup count unless another approved feature explicitly requires that disclosure.

### Constitutional Requirements *(mandatory)*

- **CR-001 (Architecture)**: This feature MUST remain limited to multiplayer live-match event delivery, receiving-player match views, reconnect recovery, and related documentation updates; account creation, prematch loadout selection, and NHL graph validation rules remain outside scope.
- **CR-002 (Data Boundaries)**: Opponent usage notices, reconnect summaries, and fallback visibility outcomes MUST be treated as match-session runtime data; SQLite-owned identity/profile data and Neo4j-owned NHL relationship data remain unchanged.
- **CR-003 (Security)**: Only authorized live-match participants with roles `registered_user` or `guest_user` in the affected match may receive live opponent usage notices, while `admin` access is limited to approved non-live review paths and no secrets or privileged actions are newly exposed.
- **CR-004 (Real-Time Integrity)**: Opponent usage notices MUST be based only on server-authoritative successful activation outcomes, and reconnect handling MUST deterministically restore one current authoritative view after temporary disconnects.
- **CR-005 (Testing and CI)**: The feature MUST include automated integration coverage for UC-16 main and extension scenarios, contract coverage whenever opponent-usage interfaces change, and passing CI checks before merge.
- **CR-006 (Traceability)**: User stories and requirements in this specification MUST map to [UC-16](../../UCs/UC-16.md), [SC-16](../../SCs/SC-16.md), and [AT-16](../../ATs/AT-16.md).
- **CR-007 (Documentation)**: Planning and implementation for this feature MUST identify updates needed for file purpose headers, function-level documentation, and player-facing component documentation for opponent powerup notices and reconnect states.

### Key Entities *(include if feature involves data)*

- **Opponent Powerup Usage Notice**: The player-visible statement that an opponent successfully used a powerup, including who used it and the resulting gameplay effect.
- **Powerup Activation Outcome**: The accepted or rejected result of a powerup use attempt that determines whether opponents should see a usage notice.
- **Reconnect Usage Summary**: The restored explanation provided to a temporarily disconnected participant who missed a live opponent usage notice.
- **Non-Live Review Record**: The approved review entry for a successful opponent usage outcome that preserves who used the powerup, what effect occurred, and the authoritative outcome order/version outside the live notice flow.
- **Receiving Match View**: The current live match information a player uses to continue play after opponent powerup usage, including any visible changes caused by the accepted outcome.
- **Fallback Usage Notice**: The simplified text-only version of opponent usage feedback shown when the richer presentation cannot be rendered.

### Traceability Matrix

| Item | Maps To |
|------|---------|
| User Story 1 | UC-16 Main Success Scenario; SC-16 Main Success Scenario Narrative; AT-16-01 |
| User Story 2 | UC-16 Extension 3a; SC-16 Alternative Scenario 3a; AT-16-02 |
| User Story 3 Scenario 1 | UC-16 Extension 4a; SC-16 Alternative Scenario 4a; AT-16-03 |
| User Story 3 Scenario 2 | UC-16 Extension 2a; SC-16 Alternative Scenario 2a; AT-16-04 |
| User Story 3 Scenario 3 | Clarification session 2026-03-08; supplementary validation in quickstart step 6 |

| Requirement | Acceptance Scenario(s) | Acceptance Test(s) / Supplementary Validation |
|-------------|------------------------|-----------------------------------------------|
| FR-001 | User Story 1 Scenario 1 | AT-16-01 |
| FR-001a | User Story 1 Scenario 3 | AT-16-01 plus audience-scope validation defined during planning |
| FR-002 | User Story 1 Scenario 1 | AT-16-01 |
| FR-003 | User Story 1 Scenario 2 | AT-16-01 |
| FR-004 | User Story 1 Scenario 3 | AT-16-01 |
| FR-004a | User Story 1 Scenario 4 | Rapid-sequence notification validation defined during planning |
| FR-004b | User Story 1 Scenario 4 | Rapid-sequence ordering validation defined during planning |
| FR-005 | User Story 2 Scenario 1 | AT-16-02 |
| FR-006 | User Story 2 Scenario 2 | AT-16-02 |
| FR-006a | User Story 2 Scenario 3 | Multi-summary reconnect validation defined during planning |
| FR-007 | User Story 3 Scenario 1 | AT-16-03 |
| FR-008 | User Story 3 Scenario 2 | AT-16-04 |
| FR-009 | User Story 3 Scenario 3 | Non-live review access validation defined during planning |
| FR-009a | User Story 1 Scenario 6; User Story 3 Scenario 3 | Non-live review-record content validation defined during planning |
| FR-010 | User Story 1 Scenario 5; User Story 2 Scenario 1; User Story 3 Scenario 3 | Opponent-inventory visibility validation defined during planning |

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: In acceptance testing of at least 30 successful opponent powerup uses with at least one connected receiving player, 100% of connected non-activating players can see who used the powerup and what effect occurred, at least 95% within 2 seconds of the accepted outcome and 100% within 5 seconds.
- **SC-002**: In the same successful-use testing, 100% of receiving players continue from a visible match state that matches the accepted outcome described in the opponent usage notice.
- **SC-002a**: In acceptance testing of at least 15 rapid-sequence opponent powerup cases, 100% of receiving players see each successful use as a separate notice in accepted-outcome order, and 0% of valid notices are replaced or merged incorrectly.
- **SC-003**: In acceptance testing of at least 15 reconnect scenarios where a player missed a live opponent usage notice, 100% of returning players regain enough information within 5 seconds of reconnect to identify the missed opponent and effect, and 0% are shown conflicting older information as current.
- **SC-004**: In acceptance testing of at least 15 degraded-rendering scenarios, 100% of receiving players still receive text fallback that preserves the opponent identity and gameplay effect with no loss of critical information.
- **SC-005**: In acceptance testing of at least 20 rejected opponent powerup activation attempts, 0% produce a false successful-usage notice to opponents and 100% leave the shared visible match state unchanged by the rejected attempt.
- **SC-006**: In moderated evaluation of at least 20 players observing opponent powerup usage, at least 90% can correctly explain what changed in the match after seeing the notice or reconnect summary without facilitator help.
