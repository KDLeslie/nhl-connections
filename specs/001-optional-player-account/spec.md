# Feature Specification: Create Optional Player Account

**Feature Branch**: `001-optional-player-account`  
**Created**: 2026-03-01  
**Status**: Draft  
**Input**: User description: "UC-01: Create Optional Player Account"

## Clarifications

### Session 2026-03-01

- Q: What registration rate-limiting policy should apply after repeated failed attempts? → A: Apply moderate registration throttling (temporary cooldown after repeated failed attempts).
- Q: What password policy should registration enforce? → A: Standard rule (minimum 8 characters including letters and at least one number).
- Q: What account activation state should follow successful registration? → A: Account becomes active immediately after successful registration, with no verification gate.
- Q: How should email uniqueness be evaluated during registration? → A: Email uniqueness is case-insensitive.
- Q: How should repeated identical submissions be handled while a registration request is in progress? → A: Enforce idempotent registration so repeated identical submits create at most one account.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Register Optional Account (Priority: P1)

As a player who can already play as a guest, I want to optionally register an account so my ELO rating and match history are stored over time.

**Why this priority**: This is the core value of the feature and directly enables persistent competitive progress tracking.

**Independent Test**: Can be fully tested by submitting valid registration details and verifying exactly one account is created with ELO and match history tracking enabled.

**Acceptance Scenarios**:

1. **Given** a player is not logged in and is on the game platform, **When** the player selects create account, enters valid required details, and submits, **Then** the system creates one new account and confirms success.
2. **Given** a newly created account, **When** account initialization completes, **Then** ELO rating tracking and match history tracking are active for that account.

---

### User Story 2 - Recover From Validation Errors (Priority: P2)

As a player registering an account, I want clear validation feedback for incomplete, invalid, or duplicate details so I can correct the issues and finish registration.

**Why this priority**: Failed submissions are common and must be recoverable to prevent abandonment.

**Independent Test**: Can be tested by submitting missing fields, invalid formats, and duplicate username/email values, then correcting them and successfully registering.

**Acceptance Scenarios**:

1. **Given** the registration form is open, **When** the player submits missing, invalid, or duplicate required data, **Then** the system rejects the submission, shows a clear error, and allows correction/resubmission.
2. **Given** a player has corrected previously invalid registration data, **When** the player resubmits valid details, **Then** the system accepts the submission and creates the account.

---

### User Story 3 - Handle System Creation Failures (Priority: P3)

As a player registering an account, I want to be notified when account creation fails due to a system issue so I can retry later without inconsistent account state.

**Why this priority**: Less frequent than validation errors, but required for reliability and trust.

**Independent Test**: Can be tested by simulating a transient account-creation failure and verifying no partial account exists, then retrying successfully once the issue is resolved.

**Acceptance Scenarios**:

1. **Given** valid registration details are submitted, **When** a system error occurs during account creation, **Then** the system reports failure and no usable account is created.
2. **Given** a prior attempt failed due to a transient system error, **When** the player retries with valid details after recovery, **Then** exactly one account is created and success is confirmed.
3. **Given** account creation fails for any reason, **When** failure is returned to the player, **Then** the player remains in `guest_user` role and no `registered_user` transition occurs.

---

### Edge Cases

- Player submits an already-used username and email combination in the same request.
- Player corrects one invalid field while another required field remains invalid.
- Player submits the form multiple times quickly due to latency.
- Repeated failed attempts in a short window trigger cooldown with explicit retry timing information.
- Concurrent submissions from separate sessions/devices using the same identity inputs resolve to at most one created account.
- Account creation fails after validation succeeds; no partial profile may remain usable.
- Player closes the registration view after receiving a validation error and returns later.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The platform MUST provide players an explicit option to create an account while still allowing guest play.
- **FR-002**: The platform MUST prompt for all required registration information before submission.
- **FR-003**: The platform MUST validate registration data for completeness, format, and uniqueness before creating an account.
- **FR-004**: The platform MUST prevent account creation when any required field is missing, invalid, or non-unique.
- **FR-005**: When validation fails, the platform MUST return actionable error feedback by (a) identifying each invalid field by name, (b) providing a stable error code per failure category, and (c) preserving user-entered non-secret values so corrected resubmission can occur without re-entering unchanged fields.
- **FR-006**: When validation succeeds, the platform MUST create exactly one new player account per successful submission.
- **FR-007**: The platform MUST initialize each newly created account with ELO rating tracking and match history tracking enabled.
- **FR-008**: If account creation fails due to a system error, the platform MUST notify the player and MUST NOT leave a usable partial account.
- **FR-009**: After a transient system error is resolved, the platform MUST allow the player to retry registration successfully using valid data.
- **FR-010**: The platform MUST confirm successful account creation to the player.
- **FR-011**: The platform MUST throttle abuse by applying a 15-minute cooldown after 5 failed registration attempts within any rolling 10-minute window for the same username and case-insensitive email identity pair.
- **FR-012**: The platform MUST require passwords to be at least 8 characters and include letters and at least one number.
- **FR-013**: The platform MUST activate the account immediately after successful registration and MUST NOT require a verification gate before ELO and match history tracking are available.
- **FR-014**: The platform MUST enforce email uniqueness using case-insensitive comparison.
- **FR-015**: The platform MUST treat repeated identical registration submissions as idempotent, where identical means same username plus same case-insensitive email plus same password input within 10 minutes, so at most one account is created and retries return a consistent outcome.
- **FR-016**: The platform MUST transition role state from `guest_user` to `registered_user` only after successful account creation and MUST preserve `guest_user` role on all failed submissions.
- **FR-017**: The platform MUST guarantee at-most-once account creation for concurrent submissions that use the same username/email identity pair across sessions or devices.
- **FR-018**: The platform MUST prioritize security controls over speed targets; submissions blocked by throttling or invalid input are excluded from account-creation completion-time measurements.
- **FR-019**: The platform MUST store password credentials using salted Argon2id one-way hashing and MUST NOT persist plaintext or reversibly encrypted passwords.
- **FR-020**: The platform MUST classify each validation failure into one of the defined categories: `missing_required_field`, `invalid_format`, `duplicate_username`, `duplicate_email`, `password_policy_violation`, or `throttled`.
- **FR-021**: When throttling is applied, the platform MUST provide players a retry eligibility time in seconds.

### Constitutional Requirements *(mandatory)*

- **CR-001 (Architecture)**: Preserve frontend/backend separation by restricting this feature to account registration flow, validation, and profile creation boundaries.
- **CR-002 (Data Boundaries)**: Treat account identity/profile data as owned by the platform identity/profile store; graph-validation data ownership remains unchanged and out of scope for this feature.
- **CR-003 (Security)**: Registration is available to `guest_user`; successful registration transitions user to `registered_user` privileges; registration secrets (credentials) must never be exposed in user-facing errors.
- **CR-004 (Real-Time Integrity)**: Registration failures or retries MUST NOT alter active multiplayer turn/timer state or introduce inconsistent player session state.
- **CR-005 (Testing and CI)**: Automated acceptance coverage must include success, validation failures (incomplete/invalid/duplicate), system failure, and post-failure retry paths before merge.
- **CR-006 (Traceability)**: Mapping for this feature is `UCs/UC-01.md` + `SCs/SC-01.md` + `ATs/AT-01.md`; each user story and requirement traces to at least one acceptance scenario.
- **CR-007 (Documentation)**: Update feature-facing documentation for registration behavior, validation feedback expectations, and optional-account user guidance.

### Key Entities *(include if feature involves data)*

- **Player Registration Submission**: Required account input provided by a guest player, including identity and credentials, plus validation state.
- **Player Account**: Persistent registered player identity with unique login identifiers and lifecycle state (created/failed/retry).
- **Player Competitive Profile**: Account-linked competitive tracking data that includes current ELO state and match history readiness.

### Non-Functional Requirements

- **NFR-001**: Security event records for registration MUST never include plaintext password values or equivalent secrets.
- **NFR-002**: Registration observability MUST expose measurable counts for throttling activations, idempotent duplicate suppression, validation-failure categories, and system-creation failures aggregated in fixed 1-minute reporting intervals.
- **NFR-003**: Retry guidance MUST include both `retryAfterSeconds` (machine-readable integer) and `retryAfterHuman` (human-readable text, e.g., "Try again in 14 minutes 32 seconds").
- **NFR-004**: The registration path MUST sustain at least 200 concurrent registration attempts while maintaining FR-006, FR-015, and FR-017 guarantees.

### Requirement Traceability

| Requirement | User Story | Acceptance Test Coverage | Success Criteria |
|-------------|------------|--------------------------|------------------|
| FR-001 | User Story 1 | AT-01-01 | SC-001 |
| FR-002 | User Story 1 | AT-01-01 | SC-001 |
| FR-003 | User Story 1, User Story 2 | AT-01-01, AT-01-02, AT-01-03, AT-01-05 | SC-003 |
| FR-004 | User Story 2 | AT-01-02, AT-01-03, AT-01-05 | SC-003 |
| FR-005 | User Story 2 | AT-01-02, AT-01-03, AT-01-04, AT-01-05 | SC-003 |
| FR-006 | User Story 1 | AT-01-01 | SC-002 |
| FR-007 | User Story 1 | AT-01-01 | SC-002 |
| FR-008 | User Story 3 | AT-01-06 | SC-004 |
| FR-009 | User Story 3 | AT-01-07 | SC-004 |
| FR-010 | User Story 1 | AT-01-01 | SC-001 |
| FR-011 | User Story 2 | AT-01-02, AT-01-03, AT-01-05 | SC-003, SC-006 |
| FR-012 | User Story 1, User Story 2 | AT-01-01, AT-01-03 | SC-003 |
| FR-013 | User Story 1 | AT-01-01 | SC-002 |
| FR-014 | User Story 2 | AT-01-05 | SC-003 |
| FR-015 | User Story 1, User Story 2 | AT-01-01, AT-01-07 | SC-005 |
| FR-016 | User Story 1, User Story 3 | AT-01-01, AT-01-06 | SC-004 |
| FR-017 | User Story 1 | AT-01-01 | SC-005 |
| FR-018 | User Story 2 | AT-01-02, AT-01-05 | SC-001, SC-006 |
| FR-019 | User Story 1 | AT-01-01 | SC-008 |
| FR-020 | User Story 2 | AT-01-02, AT-01-03, AT-01-05 | SC-003 |
| FR-021 | User Story 2 | AT-01-02, AT-01-05 | SC-006 |
| NFR-001 | User Story 2, User Story 3 | AT-01-02, AT-01-06 | SC-004, SC-008 |
| NFR-002 | User Story 2, User Story 3 | AT-01-02, AT-01-06 | SC-006 |
| NFR-003 | User Story 2 | AT-01-02, AT-01-05 | SC-006 |
| NFR-004 | User Story 1 | AT-01-08 | SC-007 |

### Assumptions

- Required registration information includes username, email, and password-equivalent credentials.
- Password policy follows a standard baseline: minimum 8 characters including letters and at least one number.
- Password storage uses salted Argon2id hashing with parameters tuned for Node.js 20 runtime performance targets.
- Username and email are unique identifiers at registration time.
- Email uniqueness checks are case-insensitive.
- Throttling threshold is 5 failed attempts in 10 minutes with a 15-minute cooldown.
- Cooldown responses include retry eligibility in seconds.
- Idempotent matching uses username + case-insensitive email + password input within a 10-minute submission window.
- Guest gameplay remains available regardless of registration outcome.
- Successful registration immediately produces an active account state.
- ELO initialization values and detailed match-history schema follow existing platform rules outside this feature scope.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: At least 95% of players with valid, non-throttled registration data complete account creation in under 2 minutes from opening the registration flow.
- **SC-002**: At least 99% of successful registrations result in immediate availability of ELO tracking and match history tracking for the new account.
- **SC-003**: In acceptance testing, 100% of invalid/incomplete/duplicate submissions are rejected with actionable feedback and no account creation.
- **SC-004**: In acceptance testing, 100% of simulated system-failure submissions result in no usable partial account and a clear failure notification.
- **SC-005**: In acceptance testing, 100% of repeated identical or concurrent duplicate submissions produce at most one account creation outcome.
- **SC-006**: In acceptance testing, 100% of throttled submissions include explicit retry eligibility time and generate observability records for abuse monitoring.
- **SC-007**: In load testing, at least 200 concurrent registration attempts preserve at-most-once semantics, uniqueness validation, and no partial-account writes.
- **SC-008**: In acceptance testing, 100% of newly created accounts persist salted Argon2id password hashes only, with no plaintext credential persistence in data store or event logs.
