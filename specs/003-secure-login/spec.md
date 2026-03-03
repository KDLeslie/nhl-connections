# Feature Specification: Secure Player Login

**Feature Branch**: `003-secure-login`  
**Created**: 2026-03-01  
**Status**: Draft  
**Input**: User description: "UC-03: Log In Securely" (source artifacts: `UCs/UC-03.md`, `SCs/SC-03.md`, `ATs/AT-03.md`)

## Clarifications

### Session 2026-03-01

- Q: What account lockout policy should login enforce after failed attempts? → A: Lock for 15 minutes after 10 failed attempts.
- Q: Which concurrent-session policy should be the default for login from a second device? → A: Allow new login and terminate previous active session.
- Q: What access level should be granted when profile retrieval is partial after successful authentication? → A: Deny all game access until full profile is available.
- Q: What session timeout should apply to authenticated inactive sessions? → A: No inactivity timeout.
- Q: What MFA method should this feature require for MFA-enabled accounts? → A: One-time code MFA only.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Authenticate Registered Player (Priority: P1)

As a registered player, I want to log in successfully so I can access my saved progress and ELO rating.

**Why this priority**: This is the core value of UC-03 and the main path required for account continuity.

**Independent Test**: Can be fully tested by logging in with valid credentials, verifying session creation, and confirming account data is loaded.

**Acceptance Scenarios**:

1. **Given** a registered player is logged out, **When** they submit valid credentials, **Then** the system authenticates them, creates an active session, loads profile data, and grants game access.
2. **Given** a registered player selects "Remember Me" during valid login, **When** they close and reopen the platform, **Then** they remain authenticated or are transparently re-authenticated without re-entering credentials.
3. **Given** a player is logged in and becomes inactive, **When** they return later, **Then** their session remains authenticated unless they explicitly logged out or their session was revoked by policy.
4. **Given** a stored "Remember Me" token is invalid or expired, **When** the player returns to the platform, **Then** the system denies automatic sign-in and requires credential re-authentication before account access.

---

### User Story 2 - Protect Account During Failed Authentication (Priority: P1)

As a registered player, I want clear and secure handling of failed login attempts so I can recover from mistakes while my account stays protected.

**Why this priority**: Security and account protection are critical for trust and abuse prevention.

**Independent Test**: Can be tested by entering invalid credentials repeatedly, verifying retry behavior, lockout behavior, and recovery after lockout expiry.

**Acceptance Scenarios**:

1. **Given** a registered player submits invalid credentials, **When** authentication fails, **Then** the system increments failed-attempt count, shows an authentication error, and allows retry.
2. **Given** a registered player exceeds the allowed failed-attempt threshold, **When** another login attempt is made during lockout, **Then** the system denies login and shows lockout status.
3. **Given** lockout duration has elapsed, **When** the registered player submits valid credentials, **Then** login succeeds and account access is restored.

---

### User Story 3 - Enforce Advanced Login Policies (Priority: P2)

As a registered player, I want login policies such as multi-factor checks, concurrent session handling, and profile integrity checks to be applied consistently so access decisions remain secure and predictable.

**Why this priority**: These flows are essential for security and session integrity, but occur less frequently than standard login.

**Independent Test**: Can be tested by enabling MFA, creating concurrent-device logins under each policy, and simulating profile retrieval failures and partial data returns.

**Acceptance Scenarios**:

1. **Given** an account has multi-factor authentication enabled, **When** the player submits valid primary credentials and a valid secondary factor, **Then** the system completes login and grants account access.
2. **Given** a concurrent session exists on another device, **When** the player attempts a new login, **Then** the system terminates the previous session, allows the new login, and informs the player.
3. **Given** authentication succeeds but profile retrieval fails, **When** profile data is unavailable, **Then** the system applies the FR-016 denial path and ends authenticated access.
4. **Given** authentication succeeds and only partial profile data is available, **When** profile completeness checks fail, **Then** the system applies the FR-017 denial path and informs the player to retry when full profile availability is restored.
5. **Given** an MFA-enabled player submits an invalid one-time code, **When** they retry with a valid one-time code before challenge expiry, **Then** the system completes login and grants account access.
6. **Given** login was denied due to profile retrieval failure or partial profile data, **When** the player retries after profile data is restored and complete, **Then** the system grants account gameplay access.

### Edge Cases

- A player enters correct credentials but incorrect MFA code repeatedly.
- Concurrent login is attempted while an existing device session is active on another device.
- Profile retrieval fails after authentication has already succeeded.
- Profile retrieval returns partial records where critical identity fields are present but secondary history fields are missing.
- "Remember Me" token is present but no longer valid at next app start.
- An MFA challenge reaches 5 failed code submissions and must force login restart without adding to password lockout count.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST provide a login entry point for registered players.
- **FR-002**: System MUST prompt for authentication credentials before account access is granted.
- **FR-003**: System MUST support optional persistent sign-in when the player selects "Remember Me."
- **FR-003b**: "Remember Me" persistence tokens MUST expire after 30 days from issuance and MUST be rotated on each successful automatic sign-in.
- **FR-003c**: System MUST invalidate all active "Remember Me" persistence tokens for the account immediately on explicit logout, security-driven session revocation, or credential reset.
- **FR-003a**: System MUST deny automatic sign-in when a "Remember Me" token is invalid or expired, and MUST require credential re-authentication before account access.
- **FR-004**: System MUST validate submitted credentials before creating an authenticated session.
- **FR-005**: System MUST create an authenticated session only after successful authentication checks are completed.
- **FR-006**: System MUST retrieve the player profile, progress, and ELO rating before granting full account gameplay access.
- **FR-007**: System MUST reject invalid credentials, increment failed-attempt count, display an authentication error, and permit retry.
- **FR-008**: System MUST enforce account lockout for 15 minutes after 10 consecutive failed login attempts.
- **FR-009**: System MUST deny login attempts during the 15-minute lockout window and inform the player of lockout status.
- **FR-010**: System MUST allow successful login again after lockout conditions are no longer in effect.
- **FR-011**: System MUST require and validate a secondary authentication factor when MFA is enabled for an account.
- **FR-012**: System MUST deny login when the secondary authentication factor is invalid.
- **FR-012a**: MFA-enabled accounts MUST use one-time code verification as the required secondary factor for this feature scope.
- **FR-012b**: System MUST allow a player to retry MFA verification with a valid one-time code while the MFA challenge remains valid.
- **FR-012c**: System MUST allow at most 5 failed MFA code submissions per MFA challenge; after the limit is reached, the challenge MUST be invalidated and the player MUST restart login from primary credentials without incrementing password lockout counters.
- **FR-013**: System MUST detect concurrent active sessions during login attempts from additional devices.
- **FR-014**: System MUST allow the new login and terminate the previous active session when a concurrent session is detected.
- **FR-015**: System MUST notify the player of the concurrent-session outcome with an explicit reason and next-step guidance (continue current session or re-authenticate on displaced device).
- **FR-015a**: Concurrent-session outcome responses MUST include machine-readable fields `reasonCode`, `displacedSessionAt`, `recommendedNextAction`, and `supportReference` for deterministic UI guidance rendering.
- **FR-016**: System MUST abort login and end the authenticated session if required profile data cannot be retrieved.
- **FR-016a**: System MUST allow the player to retry login after profile retrieval failure once required profile data is available.
- **FR-017**: System MUST deny game access when profile retrieval is partial and require full profile availability before granting account gameplay access.
- **FR-017a**: Full profile availability MUST include required profile identity data, progress data, and ELO rating data with no required fields missing.
- **FR-018**: System MUST keep authenticated sessions active during inactivity until explicit logout or security-driven session revocation.
- **FR-018a**: System MUST enforce server-authoritative session validity on protected gameplay routes and MUST deny requests that present expired, revoked, or superseded sessions.
- **FR-019**: System MUST grant `registered_user` role access only after successful authentication and MUST deny protected account gameplay routes for unauthenticated or non-registered roles.

### Non-Functional Requirements

- **NFR-001 (Observability Scope)**: The feature MUST treat login-failure, lockout-trigger, MFA-failure, concurrent-session-replacement, and profile-retrieval-denial scenarios as in-scope operational events for monitoring and support diagnostics.
- **NFR-002 (Security Logging Scope)**: Operational logging for this feature MUST exclude plaintext credentials, MFA codes, session tokens, and other secret material.

### Constitutional Requirements *(mandatory)*

- **CR-001 (Architecture)**: Feature MUST preserve frontend/backend boundaries by keeping credential entry and user messaging in UI-facing paths while authentication, session, and policy decisions remain in backend service paths.
- **CR-002 (Data Boundaries)**: Feature MUST treat account identity/profile data as account-store owned data, and MUST not change Neo4j gameplay graph ownership for this feature.
- **CR-003 (Security)**: Feature MUST enforce secure authentication, lockout controls, MFA when enabled, role-safe access (`registered_user` only after successful authentication), and non-disclosure of sensitive login data in user-visible errors.
- **CR-004 (Real-Time Integrity)**: When session changes occur during gameplay access, the system MUST apply server-authoritative session validity so expired, revoked, or superseded sessions cannot continue authenticated play.
- **CR-005 (Testing and CI)**: Automated acceptance coverage MUST include the main login flow plus invalid credentials, lockout, lockout recovery, MFA success/failure, concurrent session replacement behavior, profile retrieval failure/partial retrieval, and inactive-session persistence behavior prior to merge.
- **CR-006 (Traceability)**: This specification MUST map requirements to `UCs/UC-03.md`, `SCs/SC-03.md`, and `ATs/AT-03.md`.
- **CR-007 (Documentation)**: User-facing documentation MUST describe login behavior, error/lockout messaging, MFA prompts, concurrent session outcomes, and inactive-session persistence expectations.

### Assumptions

- Lockout policy is fixed at 10 consecutive failed attempts followed by a 15-minute lockout window.
- No inactivity timeout is applied to authenticated sessions.
- "Remember Me" keeps players signed in across restarts until token/session validity ends, explicit logout occurs, or security policy revokes access.
- MFA is optional per account and is only required when enabled for that account.
- MFA method in scope is one-time code verification only.
- MFA challenge policy allows up to 5 invalid one-time code submissions per challenge before challenge invalidation and login restart from primary credentials.
- Concurrent session default is: new login succeeds and previous session is terminated.
- Concurrent-session response payload includes `reasonCode`, `displacedSessionAt`, `recommendedNextAction`, and `supportReference` fields for UI guidance.
- Partial profile retrieval is treated as insufficient for account access; gameplay access remains blocked until full profile data is available.
- Full profile availability means all required identity, progress, and ELO fields are present and valid at login time.
- "Remember Me" persistence token maximum lifetime is 30 days with rotation on successful automatic sign-in.

### Terminology

- **Full profile availability**: Login-time state where required identity, progress, and ELO rating fields are all present and valid, with no required profile field missing.

### Dependencies

- Authentication service must be available to validate credentials and MFA factors.
- Session management capability must enforce session creation, expiry, and concurrent-session policy.
- Player profile data source must provide progress and rating data needed for full access decisions.

### Key Entities *(include if feature involves data)*

- **Registered Player Account**: Represents a player identity eligible for authenticated access, including authentication status and security settings.
- **Authentication Attempt**: Represents a single login attempt outcome (success/failure), including failed-attempt counting and lockout relevance.
- **Authenticated Session**: Represents active signed-in state tied to a player and governed by explicit logout/revocation, remember-me persistence, and concurrent-session rules.
- **Player Profile Snapshot**: Represents retrieved account-linked data needed at login completion (progress, ELO rating, and potentially partial profile state).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: In acceptance testing, 100% of valid login attempts authenticate the registered player and restore account access with progress and ELO available.
- **SC-002**: In acceptance testing, 100% of invalid-credential attempts show a retry-capable authentication error and do not create an authenticated session.
- **SC-003**: In acceptance testing, 100% of accounts that reach 10 consecutive failed attempts enter a 15-minute lockout and reject further login attempts during lockout.
- **SC-004**: In acceptance testing, 100% of MFA-enabled login attempts require a secondary factor, and only valid secondary factors permit access.
- **SC-005**: In acceptance testing, 100% of concurrent-session logins terminate the previous active session, allow the new login, and notify the player.
- **SC-006**: In acceptance testing, 100% of profile retrieval failures after authentication terminate session and prevent full account access.
- **SC-007**: In acceptance testing, 100% of inactive-session return cases preserve authenticated access unless explicit logout or policy-driven revocation occurred.
- **SC-008**: In acceptance testing, 100% of protected account gameplay-route requests from unauthenticated, `guest_user`, or `admin` contexts are denied, while authenticated `registered_user` requests are allowed.
- **SC-009**: In acceptance testing, 100% of protected account gameplay-route requests using expired, revoked, or superseded sessions are denied by server-authoritative validation.

## Traceability Matrix

| Requirement Group | Source Use Case / Scenario | Acceptance Tests | Design Artifacts |
|-------------------|----------------------------|------------------|------------------|
| FR-001 to FR-006 + FR-019 (core login, role-safe session establishment) | UC-03 main success scenario, SC-03 main narrative | AT-03-01, AT-03-02 | plan.md, quickstart.md |
| FR-007 to FR-010 (invalid credentials and lockout) | UC-03 extension 4a and 4b, SC-03 alternatives 4a and 4b | AT-03-03, AT-03-04, AT-03-05 | plan.md, quickstart.md |
| FR-011 to FR-012c (MFA handling + retry + challenge limit) | UC-03 extension 4c, SC-03 alternative 4c | AT-03-06, AT-03-07 | plan.md, quickstart.md |
| FR-013 to FR-015a (concurrent session replacement policy + guidance payload) | UC-03 extension 5a, SC-03 alternative 5a | AT-03-08 | plan.md, quickstart.md |
| FR-016 to FR-017a (profile retrieval outcomes + retry/completeness) | UC-03 extension 6a and 6b, SC-03 alternatives 6a and 6b | AT-03-10, AT-03-11 | plan.md, quickstart.md |
| FR-018 to FR-018a + CR-001 to CR-007 (inactivity persistence + server-authoritative session validity + constitutional alignment) | UC-03 session management expectations | AT-03-12 | plan.md, quickstart.md |
