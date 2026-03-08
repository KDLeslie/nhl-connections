# Feature Specification: Maintain Player ELO Rating

**Feature Branch**: `025-maintain-player-elo`  
**Created**: 2026-03-08  
**Status**: Draft  
**Input**: User description: "Create the specification for UC-25 Maintain Player ELO Rating for the NHL connections-oriented multiplayer game."

## Definitions

- **Competitive rating**: The player's persistent account-linked ELO rating; this specification uses "competitive rating" and "ELO rating" to mean the same stored value.
- **ELO rating**: The player's persistent competitive skill value used for ranked comparison.
- **Baseline ELO**: The standard starting rating assigned to a registered player who has no prior competitive rating.
- **Competitive context**: Any ranked entry, queue, profile, or match-facing surface where competitive rating is relevant to the player.
- **Ranking availability warning**: The player-visible notice that competitive rating could not be confirmed because persistent storage is temporarily unavailable.
- **Guest restriction notice**: The player-visible explanation that persistent ranked tracking requires a registered account.

## Assumptions

- The exact numeric baseline ELO is defined by an existing competitive policy outside this specification.
- UC-25 covers creating, persisting, retrieving, and displaying the initial or existing ELO rating; later rating changes caused by match outcomes are handled by a separate feature.
- New competitive accounts begin with one baseline ELO rather than a separate provisional placement flow in this iteration.
- Only the player's own competitive contexts are in scope; no new spectator-facing or public profile rating exposure is added here.
- If a guest later upgrades to a registered account, persistent ELO begins only after the account-backed competitive flow starts; no guest-session rating history is carried forward automatically.
- Accounts created or restored through existing registration, login, and profile flows may already have a valid stored ELO, and this feature must reuse that value instead of re-baselining it.

## Dependencies

- Account registration and secure-login flows provide the authenticated account identity required to create or retrieve persistent ELO.
- Profile/account storage availability determines whether first-time ELO creation can complete.
- The configured baseline ELO value is supplied by existing competitive policy outside this feature and must be available to the account/profile flow.

## Clarifications

### Session 2026-03-08

- Q: Which competitive contexts should display a player's ELO in this feature? → A: Show ELO in competitive profile, ranked queue, and active ranked match context.
- Q: What should happen if first-time ELO persistence is temporarily unavailable during ranked entry? → A: Block ranked entry until ELO persistence succeeds, and show a temporary-unavailable message.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Start Competitive Tracking With a Persistent Rating (Priority: P1)

As a registered competitive player entering ranked play for the first time or opening a competitive profile for the first time, I want the game to create and show my ELO rating so I can participate with a persistent skill record.

**Why this priority**: First-time rating creation is the core value of UC-25. Without it, ranked play cannot establish persistent skill tracking for new competitive players.

**Independent Test**: Can be fully tested by using a registered account with no stored ELO, entering ranked play for the first time or opening the competitive profile for the first time, and verifying that exactly one baseline ELO is created, persisted, and shown back to the player.

**Acceptance Scenarios**:

1. **Given** a registered player account with no stored ELO enters ranked play for the first time or opens the competitive profile for the first time, **When** the system checks rating status, **Then** it assigns the configured baseline ELO, stores it with the player's account, and makes that rating available to the player.
2. **Given** a new registered player has just received a baseline ELO, **When** the player opens the competitive profile, ranked queue, or active ranked match context, **Then** the same stored ELO is displayed as the player's current competitive rating.
3. **Given** a registered player triggers first-time competitive rating checks from more than one eligible entry point in close succession, **When** the initialization flow completes, **Then** the player ends with one persistent baseline ELO and not multiple competing initial ratings.

---

### User Story 2 - Keep Existing Rating Continuity (Priority: P2)

As a returning competitive player, I want my existing ELO to be retrieved and shown without being reset so my ranked history remains consistent across sessions.

**Why this priority**: Returning-player continuity protects trust in ranked progression and prevents accidental loss of competitive standing.

**Independent Test**: Can be fully tested by using a registered account that already has an ELO, entering a competitive context, and verifying that the same stored value is retrieved and shown without reinitialization.

**Acceptance Scenarios**:

1. **Given** a registered player already has a stored ELO, **When** the player enters a competitive context, **Then** the system retrieves and displays the existing ELO without assigning a new baseline value.
2. **Given** a returning player views ELO in the competitive profile, ranked queue, and active ranked match context, **When** each view loads, **Then** the same current stored ELO is shown consistently in each of those contexts.
3. **Given** a registered player has an existing ELO record that is present but unreadable or missing required rating data, **When** the system attempts to load it, **Then** the system treats competitive rating as temporarily unavailable, does not assign a fresh baseline over that record, and shows the appropriate warning or ranked-entry block for the current context.

---

### User Story 3 - Prevent Misleading Ranked Tracking When ELO Cannot Be Used (Priority: P3)

As a player whose rating cannot be persisted or who is not eligible for persistent ranked tracking, I want clear feedback so I understand whether my ELO is temporarily unavailable or account-restricted.

**Why this priority**: Ranked integrity depends on not inventing or misrepresenting rating status when storage fails or the player is in guest mode.

**Independent Test**: Can be fully tested by simulating a temporary profile-storage outage for a new registered account and by attempting the same flow in guest mode, then confirming that the correct warning or restriction message appears and no false persistent rating is created.

**Acceptance Scenarios**:

1. **Given** a registered player with no ELO triggers first-time competitive rating creation from ranked entry or competitive profile while persistent storage is temporarily unavailable, **When** the system cannot complete rating creation, **Then** it warns the player that ranking availability is temporary, does not present the rating as successfully persisted, and blocks ranked entry until persistence succeeds when the request came from ranked queue or ranked match entry.
2. **Given** a guest player enters a competitive context that would normally show persistent rating tracking, **When** eligibility is checked, **Then** the system does not create a persistent ELO and informs the player that ranked tracking requires a registered account.
3. **Given** a temporary storage failure is later resolved, **When** the same registered player re-enters an eligible competitive context, **Then** the system can complete baseline rating creation once and show the stored ELO without duplicating prior failed attempts.
4. **Given** a registered player opens the competitive profile while first-time ELO persistence is temporarily unavailable, **When** the profile request completes, **Then** the profile remains viewable with a temporary ranking-availability warning and without a falsely confirmed ELO.

### Edge Cases

- A first-time competitive player opens ranked queue and competitive profile nearly simultaneously; only one persistent baseline ELO may result.
- A temporary storage failure occurs after baseline ELO has been chosen but before persistence is confirmed; the player must not be shown a false confirmed rating.
- A stored ELO record exists but is unreadable or missing required rating data; the system must not overwrite it with a new baseline as though the player were brand new.
- A first-time competitive player attempts ranked entry during a temporary storage outage; the player must remain out of ranked play until baseline ELO persistence succeeds.
- A first-time competitive player opens only the competitive profile during a temporary storage outage; the player may see the temporary warning there without gaining ranked entry.
- A guest player repeatedly attempts to access ranked tracking; each attempt must remain account-restricted and must not create hidden persistent rating data.
- A returning player with an existing ELO sees rating in the competitive profile, ranked queue, and active ranked match context during the same session; every context must show the same current stored value.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The system MUST check whether a registered player's account already has a persistent ELO rating whenever the player enters the competitive profile, ranked queue, or active ranked match context.
- **FR-002**: If no persistent ELO exists for an eligible registered player, the system MUST assign the configured baseline ELO for first-time competitive participation.
- **FR-003**: The system MUST store a newly assigned baseline ELO with the registered player's account so it remains retrievable in later competitive contexts.
- **FR-004**: After successful creation or retrieval, the system MUST display the player's current stored ELO in the competitive profile, ranked queue, and active ranked match context.
- **FR-005**: If a registered player already has a stored ELO, the system MUST retrieve and display that existing value without reinitializing or overwriting it during the entry flow.
- **FR-005a**: If an existing ELO record is present but unreadable or missing required rating data, the system MUST treat competitive rating as temporarily unavailable for the current context and MUST NOT replace that record with a new baseline as part of UC-25.
- **FR-006**: Repeated first-time rating checks for the same registered player MUST resolve to one persistent initial ELO record rather than multiple separate baseline ratings.
- **FR-007**: The system MUST keep the player's displayed ELO consistent across the competitive profile, ranked queue, and active ranked match context until a separate rating-update process changes the stored value.
- **FR-008**: The system MUST NOT create a persistent ELO for a `guest_user`.
- **FR-009**: When a `guest_user` attempts to access persistent ranked tracking, the system MUST inform the player that a registered account is required.
- **FR-009a**: Guest access in this feature MUST be limited to the account-required denial outcome and MUST NOT return a persistent ELO payload.
- **FR-010**: If persistent storage is temporarily unavailable while creating a first-time ELO, the system MUST show a temporary ranking availability warning.
- **FR-010a**: If first-time ELO persistence is unresolved during competitive-profile access, the system MUST allow the player to remain in the competitive profile with the temporary ranking-availability warning and without a confirmed ELO.
- **FR-011**: While first-time ELO persistence remains unresolved, the system MUST NOT present the player as having a confirmed persistent ELO.
- **FR-011a**: If first-time ELO persistence is unresolved during ranked queue or ranked match entry, the system MUST block entry into ranked play until persistence succeeds.
- **FR-012**: If first-time ELO creation succeeds after a temporary failure, the system MUST persist only one baseline ELO for that player and make it retrievable on later eligible requests.
- **FR-012a**: After a player was previously blocked from ranked queue or ranked match entry because first-time ELO persistence was unavailable, the player MUST be able to retry entry successfully once persistence succeeds, without manual account repair or baseline reset.
- **FR-013**: Player-facing ELO access in this feature MUST be limited to the requesting player's own competitive contexts; the feature MUST NOT introduce new public or opponent-visible rating exposure.
- **FR-014**: This feature MUST preserve rating continuity only; it MUST NOT change how competitive outcomes later increase or decrease ELO after matches.
- **FR-015**: The system MUST record operational incidents for temporary-unavailable ELO creation, unreadable existing ELO detection, and duplicate-initialization suppression without exposing secrets or changing player-visible rating state.

### Constitutional Requirements *(mandatory)*

- **CR-001 (Architecture)**: The feature MUST preserve frontend/backend boundaries by keeping rating eligibility, creation, retrieval, and persistence in backend-owned account/profile flows while limiting frontend responsibility to player-visible competitive-context display and messaging.
- **CR-002 (Data Boundaries)**: The feature MUST keep ELO ownership with SQLite-backed account/profile data; Neo4j ownership for NHL teammate graph validation remains unchanged.
- **CR-003 (Security)**: The feature MUST enforce account-scoped access so `registered_user` can initialize and view only their own ELO, `guest_user` cannot receive persistent ELO, and no new `admin` rating-management workflow is added by this feature.
- **CR-004 (Real-Time Integrity)**: The feature MUST preserve server-authoritative multiplayer behavior by treating any match-context ELO display as read-only reference information that cannot alter turn flow, timer state, or move validation.
- **CR-005 (Testing and CI)**: Automated coverage before merge MUST include first-time baseline creation, existing-rating retrieval, duplicate-initialization prevention, guest restriction, and temporary storage-unavailable behavior.
- **CR-006 (Traceability)**: User stories and requirements MUST map to [UC-25](../../UCs/UC-25.md), [SC-25](../../SCs/SC-25.md), and [AT-25](../../ATs/AT-25.md).
- **CR-007 (Documentation)**: Player-facing ranked/profile guidance and any changed competitive-rating display surfaces MUST explain baseline rating creation, guest restriction, and temporary ranking-availability warnings.

### Key Entities *(include if feature involves data)*

- **Competitive Rating Record**: The persistent ELO value associated with one registered player account, including its current rating and initialization status.
- **Competitive Rating Request**: A player action that enters or opens a competitive context where ELO must be created, retrieved, or shown.
- **Competitive Eligibility State**: The player's current access condition for ranked tracking, such as registered and eligible, guest-restricted, or temporarily unavailable due to persistence failure.
- **Competitive Rating Display State**: The player-visible outcome of the request, such as existing ELO shown, new baseline ELO shown, guest restriction notice, or temporary ranking availability warning.

### Traceability Matrix

| Item | Maps To |
|------|---------|
| User Story 1 | UC-25 Main Success Scenario; SC-25 Main Success Scenario Narrative; AT-25-01 |
| User Story 2 | UC-25 Extension 2a; SC-25 Alternative Scenario 2a; AT-25-02 |
| User Story 3 Scenario 1 | UC-25 Extension 4a; SC-25 Alternative Scenario 4a; AT-25-03 |
| User Story 3 Scenario 2 | UC-25 Extension 1a; SC-25 Alternative Scenario 1a; AT-25-04 |
| User Story 2 Scenario 3 | Existing-ELO integrity failure handling; supplementary invalid-existing-rating validation defined during planning |
| User Story 1 Scenario 3; User Story 3 Scenario 3-4 | UC-25 goal of one persistent retrievable ELO plus clarified profile-warning and ranked-retry behavior; supplementary duplicate-initialization and ranked-retry validation defined during planning |

| Requirement | Acceptance Scenario(s) | Acceptance Test(s) / Supplementary Validation |
|-------------|------------------------|-----------------------------------------------|
| FR-001 | User Story 1 Scenario 1; User Story 2 Scenario 1 | AT-25-01, AT-25-02 |
| FR-002 | User Story 1 Scenario 1 | AT-25-01 |
| FR-003 | User Story 1 Scenario 1 | AT-25-01 |
| FR-004 | User Story 1 Scenario 2; User Story 2 Scenario 2 | AT-25-01, AT-25-02 |
| FR-005 | User Story 2 Scenario 1 | AT-25-02 |
| FR-005a | User Story 2 Scenario 3 | Invalid-existing-rating validation defined during planning |
| FR-006 | User Story 1 Scenario 3 | Duplicate-initialization validation defined during planning |
| FR-007 | User Story 1 Scenario 2; User Story 2 Scenario 2 | AT-25-01, AT-25-02 plus cross-context consistency validation defined during planning |
| FR-008 | User Story 3 Scenario 2 | AT-25-04 |
| FR-009 | User Story 3 Scenario 2 | AT-25-04 |
| FR-009a | User Story 3 Scenario 2 | AT-25-04 plus guest-payload-suppression validation defined during planning |
| FR-010 | User Story 3 Scenario 1 | AT-25-03 |
| FR-010a | User Story 3 Scenario 4 | Competitive-profile warning-state validation defined during planning |
| FR-011 | User Story 3 Scenario 1 | AT-25-03 |
| FR-011a | User Story 3 Scenario 1 | Ranked-entry blocking validation defined during planning |
| FR-012 | User Story 3 Scenario 3 | Storage-recovery follow-up validation defined during planning |
| FR-012a | User Story 3 Scenario 3 | Ranked-entry retry-after-recovery validation defined during planning |
| FR-013 | User Story 2 Scenario 2; User Story 3 Scenario 2 | Access-scope validation defined during planning; AT-25-04 |
| FR-014 | User Story 1 Scenario 2; User Story 2 Scenario 1 | Scope-boundary validation defined during planning |
| FR-015 | User Story 1 Scenario 3; User Story 2 Scenario 3; User Story 3 Scenario 1 | Operational-event validation defined during planning |

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: In acceptance testing of at least 100 first-time registered-player entries into eligible competitive contexts under normal operation, 100% result in one persistent baseline ELO linked to the player's account, with at least 95% visible to the player within 3 seconds and 100% within 5 seconds.
- **SC-002**: In acceptance testing of at least 100 returning-player competitive-context entries, 100% display the existing stored ELO without resetting it to a new baseline value.
- **SC-002a**: In acceptance testing of at least 20 scenarios where an existing ELO record is present but unreadable or missing required rating data, 100% surface temporary unavailability for the current context and 0% replace that record with a fresh baseline as part of this feature.
- **SC-003**: In acceptance testing of at least 30 repeated first-time-entry attempts triggered in close succession for the same account, 0% create duplicate persistent baseline ratings and 100% end with one retrievable ELO value.
- **SC-004**: In acceptance testing of at least 30 guest attempts to access persistent ranked tracking, 0% create a persistent ELO and 100% show an account-required message.
- **SC-005**: In acceptance testing of at least 30 temporary storage-outage scenarios during first-time ELO creation, 100% show a temporary ranking-availability warning, 100% block ranked queue and ranked match entry while persistence remains unresolved, and 0% falsely present a confirmed persistent ELO before storage succeeds.
- **SC-005a**: In acceptance testing of at least 20 recovery scenarios after ranked entry was blocked by temporary-unavailable first-time persistence, 100% of players can retry the same ranked entry successfully once persistence succeeds, with no manual account repair and no duplicate baseline creation.
- **SC-006**: In moderated review with at least 20 players using ranked entry or competitive profile flows, at least 90% can correctly tell whether their ELO is active, temporarily unavailable, or account-restricted without facilitator help.
