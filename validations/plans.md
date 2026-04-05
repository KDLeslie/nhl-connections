# Plan step validations

For each use case, do the following:

#### check that the architectural decisions and tech stack in plan.md match your intent from the constitution.

#### Check that data_model.md and interfaces in the ./contracts/ directory are congruent to the functional requirements in spec.md.

IN ADDITION, WHEN ALL BRANCHES ARE COMPLETE, combine all the data_model.md files into a single entity-relationship diagram.

## UC-01

### plan.md check

Technical context looks plausible.

Constitution check looks good (retrieved correct use case and acceptance test, uses correct languages/framework split: React frontend + Node.js backend, SQLite for identity/profile, Neo4j unchanged for gameplay graph).

Architecture decisions look plausible. Uses correct languages. Splits source code from tests and keeps frontend/backend boundaries explicit. Security/RBAC and traceability gates are present and aligned with constitutional intent.

No constitution violations caught.

### data_model.md check

Includes unique (case-insensitive canonicalized) email and hashed password, which matches functional requirements. Validation rules are specified as well.

Includes registration submission, which is used for the act of registering for an account. This was defined in the functional requirements, so good to see it is here too.

Congruence gaps remain: data model does not encode the specific FR-011 throttling threshold/window values (5 failures in 10 minutes, 15-minute cooldown), and does not capture FR-021 retry-eligibility value semantics as modeled data.

### contracts interfaces check

Email address and password are included in the request, and validation/error responses are defined. Password policy and case-insensitive email uniqueness are represented and congruent with FR-012/FR-014.

Valid error responses are returned, matching functional requirements (400/409 validation errors, 429 throttling with `retryAfterSeconds`, 503 creation failure).

Congruence gaps remain: contract does not fully reflect FR-011 quantified throttle trigger conditions, FR-015 exact identity/time-window definition for idempotency, FR-017 concurrent duplicate-submission guarantee wording, or FR-018 explicit precedence rule between security controls and speed metrics.

Overall validation result: **did not pass yet**. The branch is close, but not fully congruent with all current FR details in `spec.md`. Rerun/refine plan generation so `data-model.md` and `contracts/registration-api.md` explicitly encode FR-011, FR-015, FR-017, FR-018, and FR-021 semantics.

### UC-01 rerun/refinement

Status: **pass after refinement**

Gap closure check:

- FR-011 quantified throttle trigger/window/cooldown is now explicit in data model + contract.
- FR-015 exact identity + 10-minute idempotency definition is now explicit in data model + contract.
- FR-017 concurrent duplicate-submission at-most-once guarantee is now explicit in data model + contract.
- FR-018 security-control precedence over speed metrics is now explicit in data model + contract.
- FR-021 retry eligibility semantics (`retryAfterSeconds`) are now explicit in data model + contract and contract response schema marks it required.

Conclusion: previously reported congruence gaps are fixed.

## UC-02

### plan.md check

Technical context looks plausible.

Constitution check looks good (retrieved correct use case and acceptance test, uses correct languages/framework split: React frontend + Node.js backend, temporary guest session-domain data, and keeps durable account/profile ownership separate).

Architecture decisions look plausible. Uses correct languages. Splits source code from tests and keeps frontend/backend boundaries explicit. Security/RBAC, real-time integrity, quality, and traceability gates are present and aligned with constitutional intent.

No constitution violations caught.

### data_model.md check

Includes guest lifecycle entities and quantified policy state that match the FR set: retry window (one attempt within 3 minutes), cooldown rule (3 failures in 5 minutes -> 2-minute cooldown), no inactivity timeout while active, and non-reuse after termination.

Includes cleanup and observability semantics that support FR-006a, FR-010, FR-013a, FR-014/FR-014a, and NFR logging constraints.

No major data-model congruence gaps found for UC-02 FR details.

### contracts interfaces check

Contract covers guest start, retry start, and end-session operations, and includes quantified policy rules and `retryAfterSeconds` in throttling responses.

Contract is congruent for creation-failure handling (FR-007/FR-008/FR-011), cooldown behavior (FR-014/FR-014a), retry window/termination (FR-013/FR-013a), role boundary guarantees, and termination/non-reuse behavior (FR-005/FR-006/FR-006a).

Congruence gap remains: the interface does not explicitly define the initial-start failure path where guest session creation succeeds but game session start fails (FR-009/FR-009a/FR-010). `POST /api/guest/sessions` currently defines success, creation failure, and throttling, but not a distinct response contract for "guest created, game start failed" that returns safe-retry-state semantics.

Overall validation result: **did not pass yet**. The branch is close, but not fully congruent with all current FR details in `spec.md`. Rerun/refine plan generation so `contracts/guest-session-api.md` explicitly models the FR-009/FR-009a/FR-010 path for initial guest start failure after successful guest session creation (including safe retry state and retry-window behavior in that response).

### UC-02 rerun/refinement

Status: **pass after refinement**

Gap closure check:

- Initial-start failure path for `POST /api/guest/sessions` is now explicit in contract via **Initial Start Failure After Guest Session Creation** response.
- Contract now returns safe-retry-state semantics (`safeRetryState`, `guestSessionStatus = retry_pending`, retry window payload with allowed/remaining attempts and expiry seconds).
- Retry-window behavior is explicitly modeled in initial-start failure response and aligned with FR-009/FR-009a/FR-010/FR-013/FR-013a.
- Partial initial game-start cleanup behavior is now explicitly guaranteed in contract.

Conclusion: previously reported UC-02 contract congruence gap is fixed.

## UC-03

### plan.md check

Technical context looks plausible.

Constitution check looks good (retrieved correct use case and acceptance test, uses correct languages/framework split: React frontend + Node.js backend, SQLite for identity/profile/account data, and Neo4j ownership unchanged for gameplay graph).

Architecture decisions look plausible. Uses correct languages. Splits source code from tests and keeps frontend/backend boundaries explicit. Security/RBAC, real-time session integrity, quality, and traceability gates are present and aligned with constitutional intent.

No constitution violations caught.

### data_model.md check

Includes core login entities and policy state aligned with FR set: failed-attempt tracking + lockout (10 attempts / 15 minutes), MFA challenge model, concurrent-session replacement semantics, profile-load outcome gating, and no inactivity timeout behavior.

Data model is congruent for FR-008/FR-009 lockout behavior, FR-011/FR-012/FR-012a MFA handling, FR-013/FR-014 concurrent-session replacement, and FR-016/FR-017 access denial on profile failure/partial outcomes.

Congruence gap remains: FR-017a defines full profile availability as required identity + progress + ELO fields with no required fields missing, but the data model does not explicitly enumerate these required-field sets as normative validation criteria for `ProfileLoadResult.status=complete`.

### contracts interfaces check

Contract covers primary login, MFA verification, and logout operations, and includes quantified policy rules for lockout, concurrent-session replacement, MFA method scope, profile completeness gating, and inactivity behavior.

Contract is congruent for invalid credentials and lockout handling (FR-007/FR-008/FR-009/FR-010), MFA required/invalid behavior (FR-011/FR-012/FR-012a), concurrent-session policy (FR-013/FR-014/FR-015), and inactivity persistence (FR-018).

Congruence gaps remain:

- FR-012b is not explicit in contract semantics (retrying MFA with a valid one-time code while challenge remains valid is implied by endpoint reuse, but not stated as a requirement-level guarantee).
- FR-016a is not explicit in contract semantics (retry login after profile retrieval failure once data is restored is implied, but no explicit retryable behavior/guarantee is stated).
- FR-017a full-profile-availability criteria are not explicitly represented in contract response semantics (required identity/progress/ELO completeness boundary is not machine-explicit in the profile-unavailable response schema).

Overall validation result: **did not pass yet**. The branch is close, but not fully congruent with all current FR details in `spec.md`. Rerun/refine plan generation so `data-model.md` and `contracts/auth-login-api.md` explicitly encode FR-012b, FR-016a, and FR-017a semantics.

### UC-03 rerun/refinement

Status: **pass after refinement**

Gap closure check:

- FR-012b is now explicit in contract semantics: invalid MFA response includes retryability + challenge status, and behavioral guarantees explicitly permit retry with valid one-time code while challenge remains pending/unexpired.
- FR-016a is now explicit in contract semantics: profile-unavailable response explicitly marks login as retryable with retry condition requiring restored full profile availability.
- FR-017a is now explicit in data model + contract semantics: required profile field groups (`identity`, `progress`, `elo`) are modeled as normative completeness criteria and surfaced in profile-unavailable response payload (`requiredFieldGroups`, `missingRequiredGroups`).

Conclusion: previously reported UC-03 congruence gaps are fixed; plan/design artifacts are now congruent with FR-012b, FR-016a, and FR-017a.

### UC-03 implementation validation

Status: **implementation complete; repository-wide final test gate pending manual user run**

Implementation evidence recorded on 2026-03-14:

- Build passes via `npm run build`.
- Lint passes via `npm run lint`.
- Backend auth coverage passes via `npm run coverage -w backend` at 100% statements, branches, functions, and lines.
- Acceptance automation exists in `backend/tests/acceptance/auth.at-03.acceptance.test.js` and covers `AT-03-01`, `AT-03-02`, `AT-03-03`, `AT-03-04`, `AT-03-05`, `AT-03-06`, `AT-03-07`, `AT-03-08`, `AT-03-10`, `AT-03-11`, and clarified `AT-03-12`.
- Observability evidence passes via `backend/tests/contract/auth/observability-redaction.contract.test.js` and `backend/tests/integration/auth/observability-redaction.integration.test.js`, covering lockout, MFA failure, concurrent-session replacement, profile-denial, and secret redaction requirements.
- Route-authorization and server-authoritative session validity evidence passes via `backend/tests/contract/auth/role-gating.contract.test.js`, `backend/tests/integration/auth/role-gating.integration.test.js`, `backend/tests/contract/auth/session-validity.contract.test.js`, and `backend/tests/integration/auth/session-validity.integration.test.js`.

Manual follow-up retained per user request:

- Run `npm run test:coverage` from repo root to execute the full workspace coverage gate without spending additional assistant tokens.

## UC-04

### plan.md check

Technical context looks plausible.

Constitution check looks good (retrieved correct use case and acceptance test, uses correct languages/framework split: React frontend + Node.js backend, profile/account ownership in SQLite, and Neo4j ownership unchanged for gameplay graph).

Architecture decisions look plausible. Uses correct languages. Splits source code from tests and keeps frontend/backend boundaries explicit. Security/RBAC, snapshot integrity, quality, and traceability gates are present and aligned with constitutional intent.

No constitution violations caught.

### data_model.md check

Includes profile-summary entities and state transitions aligned with the FR set: registered and guest summary behavior, fixed 5-item recent-games boundary, partial/unavailable retrieval outcomes, invalid-session denial, and full-history separation.

Includes explicit in-view session-expiry transition behavior that keeps snapshot static until explicit refresh/revisit, then enforces invalid-session denial, which aligns with FR-012.

No major data-model congruence gaps found for UC-04 FR details.

### contracts interfaces check

Contract covers profile-summary and full-history operations, with role-specific success responses, partial-data response semantics, invalid/expired-session denial with recovery actions, and retrieval-failure retry guidance.

Contract is congruent for snapshot-only/no-trend behavior (FR-004), no filter/sort behavior (FR-005), static-open + explicit refresh/revisit update semantics (FR-006), role-specific summary rules (FR-002/FR-003/FR-009), invalid-session denial (FR-010), full-history separation (FR-011), and expiry-while-open boundary handling (FR-012).

No major contract congruence gaps found for UC-04 FR details.

Overall validation result: **pass**. Plan architecture/tech-stack decisions align with constitutional intent, and `data-model.md` plus `contracts/profile-summary-api.md` are congruent with the current UC-04 functional requirements in `spec.md`.

## UC-05

### plan.md check

Technical context matches the constitution (React frontend + Node.js backend, SQLite for identity/profile/leaderboards, Neo4j unchanged for gameplay graph). Security/RBAC, real-time integrity, testing, traceability, and documentation gates are present and marked as passed.

Architecture and structure decisions are consistent with the web-app split. The plan calls for `backend/` and `frontend/` roots, which matches the tasks and constitution.

No constitution violations caught in `plan.md`.

### data-model.md check

Entities (MatchSession, Lobby, JoinRequest, PlayerSlot, SessionStateSnapshot) align with UC-05 requirements and edge cases. Validation rules capture lobby code validity, capacity, late-join policy, and single-slot assignment; state transitions cover join request lifecycle and match/lobby status.

Congruence gap: data model does not explicitly encode the 60-second Random Match timeout (FR-010) or the requirement to communicate session type (FR-003). If these are treated as runtime/UX concerns only, this is acceptable; otherwise add explicit attributes or rules to make them visible in the model.

### contracts interfaces check

`contracts/join-match.openapi.yaml` covers join request/accept/reject flows and enumerates rejection reasons that map to FR-007..FR-011. `contracts/realtime-events.md` defines accepted/rejected and state-sync events congruent with FR-005 and FR-006.

Congruence gaps remain:

- The 60-second Random Match timeout threshold (FR-010) is not stated in contract payloads or policy notes.
- Session type (guest vs registered) is not explicitly represented in join responses, even though FR-003 requires communicating it to the player.
- Error/alternative messaging requirements (FR-007..FR-011) are captured only as a free-form `message` string; no explicit minimum content or alternative actions are defined in the contract.

Overall validation result: **did not pass yet**. The plan is aligned with the constitution, but the contracts (and optionally the data model) do not fully encode FR-003 and FR-010, and the FR-007..FR-011 messaging/alternatives constraints are not represented. Update contracts (and optionally data-model.md) or clarify that these are UX-only requirements handled outside the API payload.

## UC-06

### plan.md check

Technical context matches the constitution (React frontend + Node.js backend, SQLite for identity/profile/leaderboards, Neo4j unchanged for gameplay graph). Security/RBAC, real-time integrity, testing, traceability, and documentation gates are present and marked as passed.

Architecture and structure decisions are consistent with the web-app split. The plan calls for `backend/` and `frontend/` roots, which matches the intended project layout.

No constitution violations caught in `plan.md`.

### data-model.md check

Entities (TurnSubmission, ChainEntry, DisambiguationCandidate, ValidationResult) align with UC-06 requirements and edge cases. Validation rules cover input length/characters, disambiguation triggers, global duplicate rule, and validation-unavailable blocking.

Congruence gap: data model does not explicitly encode the “earlier occurrence reference” for duplicates (FR-006). If this is considered a UI-only detail, note it; otherwise add an explicit attribute/relationship to represent the referenced chain entry.

### contracts interfaces check

`contracts/turn-submission.openapi.yaml` and `contracts/realtime-events.md` cover submit/disambiguate flows and rejection reasons aligned with FR-005..FR-007 and the acceptance tests.

Congruence gaps remain:

- Input character restrictions (letters/spaces/hyphen/apostrophe) in FR-002 are not represented in the contract schema beyond length.
- Duplicate rejection requires a prior occurrence reference (FR-006), but the contract only returns `reason`/`message` with no structured reference.
- Validation-unavailable blocking (FR-007) is not represented in the contract (no explicit “blocked” state or retry guidance).
- Turn-skip/pause on disconnect (FR-011) is not represented in contract events or responses.

Overall validation result: **pass after refinement**. The plan aligns with the constitution, and the contracts/data model now encode FR-002 character restrictions, FR-006 prior occurrence reference, FR-007 validation-unavailable blocking guidance, and FR-011 disconnect skip/pause outcomes.

After refinement, the gaps are fixed:

- `data-model.md` now captures prior occurrence reference fields for duplicates.
- `contracts/turn-submission.openapi.yaml` encodes input character restrictions, duplicate reference fields, and validation-unavailable blocking guidance.
- `contracts/realtime-events.md` includes turn-advance skip/pause outcomes for disconnect handling.

## UC-07

Architectural decisions and tech stack in plan.md match the constitution intent: JavaScript (Node.js 20 LTS backend), JavaScript/TypeScript (React frontend) + Node.js backend web framework, React UI layer, session/token validation utilities, ranked matchmaking service, ELO retrieval service, match-state initialization service.

Data model in data_model.md and interfaces in ./contracts/ are congruent to functional requirements in spec.md: Ranked matchmaking involves session-domain runtime data for matchmaking queue state and ELO-based opponent matching, with SQLite ownership of persistent ELO data in the account/profile store; no Neo4j impact on gameplay graph.

Validation result: Pass.

## UC-30

### plan.md check

Technical context matches the constitution intent: JavaScript/TypeScript React frontend, Node.js backend, guest-safe session handling, and Neo4j-backed teammate/path validation reused through a dedicated practice gateway instead of duplicating gameplay graph logic.

Architecture decisions are consistent with the repository layout. The implementation keeps the UI route, session-scoped orchestration, authoritative submission handling, and NHL validation concerns separated across `frontend/src/pages/practice`, `backend/src/practice`, and `backend/src/api/practice`.

No constitution violations were identified in the UC-30 plan or implementation structure.

### data_model.md check

The data model is congruent with the implemented feature:

- FR-008a is explicit through `ConnectionSubmission.reasonCategory`, `nextStepCode`, and `progressUnchanged`.
- FR-018 is explicit through `InProgressDisplayState` and the startup/current-state payload shape.
- FR-019 is explicit through `PracticeAttempt.status` and `CompletionResult` preservation rules.
- FR-020 is explicit through `rejected_dependency_unavailable` and retry guidance fields.

No unresolved data-model congruence gaps remain for the implemented UC-30 scope.

### contracts interfaces check

The contract is congruent with the shipped endpoints and tests:

- Start/current-state routes cover FR-001 through FR-003, FR-013, FR-017, and FR-018.
- Submission responses cover accepted, invalid-player, non-teammate, repeated-player, dependency-unavailable, and completed-attempt cases across FR-004 through FR-011, FR-015, FR-016, and FR-020.
- Exit behavior preserves completed attempts and completed metrics per FR-012 and FR-019.
- Access-control tests verify guest and registered session isolation for practice attempts.

Validation result: **pass**.

### implementation validation

Status: **pass on 2026-03-27**

- `node --test tests/contract/uc30/*.test.js` exited `0` with 6 passing contract suites.
- `node --test tests/integration/uc30/*.test.js` exited `0` with 4 passing integration suites.
- Focused UC-30 backend coverage reached 100% statements, branches, functions, and lines.
- Focused UC-30 frontend coverage reached 100% statements, branches, functions, and lines.
- `npm run prepush` exited `0`, including repo-wide build, lint, backend coverage, and frontend coverage at 100%.

Remaining non-code follow-up is limited to real-world evidence tasks SC-001, SC-005, and SC-007, which require production or study data that is not available in the local repository.

## UC-08

Architectural decisions and tech stack in plan.md match the constitution intent: JavaScript (Node.js 20 LTS backend), JavaScript/TypeScript (React frontend) + Node.js backend web framework, React UI layer, session/token validation utilities, casual matchmaking service, opponent availability matching service.

Data model in data_model.md and interfaces in ./contracts/ are congruent to functional requirements in spec.md: Casual matchmaking involves session-domain runtime data for matchmaking queue state and opponent availability matching (without ELO constraints), with SQLite ownership unchanged for identity/profile; no Neo4j impact on gameplay graph.

Validation result: Pass.

## UC-09

Architectural decisions and tech stack in plan.md match the constitution intent: JavaScript (Node.js 20 LTS backend), JavaScript/TypeScript (React frontend) + Node.js backend web framework, React UI layer, session/token validation utilities, custom matchmaking service, custom rule matching service.

Data model in data_model.md and interfaces in ./contracts/ are congruent to functional requirements in spec.md: Custom matchmaking involves session-domain runtime data for matchmaking queue state and custom rule-based opponent matching, with SQLite ownership unchanged for identity/profile; no Neo4j impact on gameplay graph.

Validation result: Pass.

## UC-10

Architectural decisions and tech stack in plan.md match the constitution intent: JavaScript (Node.js 20 LTS backend), JavaScript/TypeScript (React frontend) + Node.js backend web framework, React UI layer, session/token validation utilities, tournament matchmaking service, tournament rule matching service.

Data model in data_model.md and interfaces in ./contracts/ are congruent to functional requirements in spec.md: Tournament matchmaking involves session-domain runtime data for matchmaking queue state and tournament rule-based opponent matching, with SQLite ownership unchanged for identity/profile; no Neo4j impact on gameplay graph.

Validation result: Pass.

## UC-11

### plan.md check

Technical context looks plausible. The plan specifies the expected Node.js backend + React frontend split, Neo4j for NHL graph validation, and SQLite ownership for identity/profile/leaderboards. Performance targets, rate‑limit constraints, and real‑time integrity obligations are clearly noted. All constitution gates (Architecture, Security, Real‑Time Integrity, Quality, Traceability, Documentation) are ticked in the plan, and no violations were detected.

### data_model.md check

Core entities (`ValidationRequest`, `ValidationResult`, `TeammateEvidence`) map directly to the FR set. The model captures normalized input, outcome status codes (including `ambiguous` and `unavailable`), and evidence metadata (team, season, league, data source) required by FR‑010. Idempotency and deterministic outcome notes are present. A minor gap: the model does not explicitly enumerate an `unsupported_league` reason code, relying instead on a generic `reason` string – this is acceptable because the FR does not mandate a separate field, but contracts should document the expected value.

### contracts interfaces check

The OpenAPI contract defines `POST /matches/{matchId}/validate-teammate` returning a `ValidationResult` object and realtime events for resolved/unavailable outcomes. Required fields such as `status`, `normalizedPlayerId`, and evidence metadata are present. However, several functional requirements are not fully reflected:

- **FR‑002 (disambiguation list)** – the `ambiguous` status has no accompanying array of candidate identities. The contract should include a `candidates` list when `status` is `ambiguous`.
- **FR‑007 (unsupported league)** – there is no explicit guidance on the `reason` string, nor an enum value; add documentation or schema enumeration for `unsupported_league` responses.
- **FR‑008 (rate‑limit)** – rate‑limiting behavior and the associated response (e.g. 429 or a specific error reason) are not modeled.
- **409 semantics** – the generic 409 response text currently reads “Validation unavailable or turn advanced,” which conflates two different error conditions; FR‑006 and FR‑009 require distinct handling. The contract should split these or clarify the semantics.

Overall validation result: **did not pass yet**. The plan itself aligns with the constitution, but the data model and interfaces leave gaps around ambiguous responses, rate‑limiting, and error documentation. A refinement pass should update the contract (and optionally the data model) to address these missing requirements before moving to implementation.

### UC-11 rerun/refinement

Status: **pass after refinement**

Gap closure check:

- Ambiguous responses now include a disambiguation session with candidate list and expiry in both `contracts/validation.openapi.yaml` and `contracts/realtime-events.md`.
- Rate limiting behavior is explicit with `429` responses and structured `rateLimit` payloads, including `retryAfterSeconds`.
- Error documentation is standardized via `errorCode`, `documentationId`, `retryable`, and `nextAction` fields across validation outcomes.
- `409` turn-advanced errors are separated from validation-unavailable outcomes, removing prior conflation.

## UC-12

### plan.md check

Technical context looks plausible.

Constitution check looks good (uses the correct React frontend + Node.js backend split, keeps SQLite ownership unchanged for identity/social/leaderboard data, and keeps Neo4j ownership unchanged for NHL graph data).

Architecture decisions were close to constitutional intent, but two congruence gaps remained before refinement: the plan mixed "setup closes/closure" wording with the spec's lock-boundary semantics, and it did not explicitly restate the constitution's MVC separation across controller/API, service, and model/data-access responsibilities.

### data_model.md check

Core entities were close and already covered setup session state, powerup option visibility, loadout lifecycle, validation outcomes, and save-attempt retry behavior.

Congruence gaps remained against current `spec.md` FR details:

- FR-002b was not modeled explicitly: there was no session-level representation of temporarily unavailable powerup options or rules.
- FR-002 and FR-002c were only partial: the model carried option descriptions, but did not make the one-sentence strategic-use rule or player-facing validation/save message requirements explicit.
- FR-009b, FR-009c, and FR-013a were only partial: same-candidate versus revised-candidate retry behavior and lock-boundary outcome disclosure were not explicitly modeled.
- CR-004 / Key Entity coverage was incomplete: the spec's `Match-Start Loadout Record` did not yet exist in `data-model.md`.

### contracts interfaces check

The contract already covered the main GET/PUT flows, invalid-loadout rejection, temporary save failure, and setup-window denial behavior.

Congruence gaps remained against current `spec.md` FR details:

- FR-002b was not explicit: there was no selection-data-unavailable response for the GET interface.
- FR-002c, FR-007c, FR-009c, and FR-013a were only partial: the contract did not consistently require player-facing text for saved-state, validation-warning, retry, and lock-boundary outcomes, and it did not explicitly tell the player which loadout would apply at match start when the setup window locked.
- FR-009a and FR-009b were implied but not explicit: same-candidate retry versus revised-candidate retry behavior was not clearly stated in the PUT contract.
- FR traceability annotations lagged the current FR set and did not explicitly cover FR-001a, FR-002b, FR-002c, FR-007c, FR-009a, FR-009b, FR-009c, or FR-013a.

Overall validation result: **did not pass yet**. The branch was close, but `plan.md`, `data-model.md`, and `contracts/prematch-powerup-loadout-api.md` needed refinement to align completely with the constitution and the current UC-12 functional requirements.

### UC-12 rerun/refinement

Status: **pass after refinement**

Gap closure check:

- `plan.md` now uses canonical setup-window lock terminology and explicitly preserves MVC boundaries across frontend presentation, backend controller/API, backend services, and backend model/data-access layers.
- `data-model.md` now models `selectionDataState`, player-facing validation/save messages, same-candidate versus revised-candidate retry behavior, and the `MatchStartLoadoutRecord` required by the current spec.
- `contracts/prematch-powerup-loadout-api.md` now defines a temporary selection-data-unavailable GET response, text-bearing save/warning/status fields, explicit manual retry semantics for unchanged versus edited candidates, and lock-boundary match-start outcome disclosure.
- Contract terminology now matches the spec's canonical `mode_ineligible` and `setup window locks` language.
- Contract FR traceability annotations now cover the full current FR set for contract-facing behavior, including FR-001a, FR-002b, FR-002c, FR-007c, FR-009a, FR-009b, FR-009c, and FR-013a.

Conclusion: previously reported UC-12 plan/design congruence gaps are fixed; architecture and tech-stack decisions now match the constitution, and `data-model.md` plus `contracts/prematch-powerup-loadout-api.md` are congruent with the current functional requirements in `spec.md`.

## UC-13

### plan.md check

Technical context looks plausible.

Constitution check looks good. The plan uses the constitution-required React frontend + Node.js backend split, keeps SQLite ownership unchanged for identity/account scope, keeps Neo4j ownership unchanged for NHL graph validation, preserves session-domain runtime ownership for live match behavior, and retains frontend per-component folder expectations with tests and Storybook. Security/RBAC, server-authoritative real-time behavior, documentation obligations, and traceability gates are all present and aligned with the constitution.

Architecture decisions are congruent with constitutional intent:

- frontend/backend remain in separate top-level folders
- MVC separation is preserved in the planned source layout
- `guest_user`, `registered_user`, and `admin` role behavior is explicit
- real-time behavior remains server-authoritative with deterministic conflict resolution and reconnect resync
- integration and contract test expectations are called out

No constitution violations caught for UC-13.

### data_model.md check

The data model covers the feature’s core FR set:

- participant-scoped activation request and availability state
- timing-window evaluation and target evaluation
- accepted/rejected activation outcomes
- authoritative state-version change semantics
- retained reconnect synchronization state
- participant real-time state for stale-version prevention and resync

Congruence refinement was needed:

- The contract exposed `requiresGraphValidation` in the participant-visible powerup listing, but `InMatchPowerupAvailability` did not yet model that same participant-visible field.

Refinement applied:

- Added `requiresGraphValidation` to `InMatchPowerupAvailability` with an explicit validation rule that it must be visible before submission when NHL relationship validation is part of the powerup rule.

After refinement, `data-model.md` is congruent with the current FR set in `spec.md`.

### contracts interfaces check

The contract is congruent with the current functional requirements:

- `GET /api/matches/{matchId}/powerups` covers participant-scoped listing, target discoverability, graph-validation visibility, availability state, and default timing-window visibility
- `POST /api/matches/{matchId}/powerups/activations` covers accepted activation, exhausted inventory rejection, timing rejection, invalid-target rejection, match-state rejection, and conflict-loss rejection
- live match update channel covers propagation and newer-state-version guarantees
- resync endpoint covers latest-snapshot-only reconnect behavior
- access/security semantics align with participant ownership and no-admin-bypass gameplay rules

Congruence refinement was needed:

- FR traceability annotations in the contract lagged the newer FR IDs (`FR-002a`, `FR-005a`, `FR-006a`) even though the interface semantics already supported them.

Refinement applied:

- Updated contract FR traceability annotations to explicitly map `FR-002a`, `FR-005a`, and `FR-006a`.

After refinement, the interface contract is congruent with the current functional requirements in `spec.md`.

### UC-13 validation outcome

Result: **Pass** after minor refinement.

Reason: Plan architecture and tech-stack decisions already matched the constitution. One small cross-artifact drift remained between the participant-visible listing contract and the data model, plus lagging FR traceability annotations in the contract. Those issues are now corrected, and the plan/design package is congruent with the current UC-13 functional requirements.

## UC-14

### plan.md check

Technical context looks plausible.

Constitution check looks good. The plan uses the constitution-required React frontend + Node.js backend split, keeps SQLite ownership unchanged for identity/account scope, keeps Neo4j ownership unchanged for NHL graph validation, preserves session-domain runtime ownership for live match behavior, and keeps frontend component expectations aligned with per-component folders containing component code, tests, and Storybook files.

Architecture decisions were close to constitutional intent, but one structural anomaly needed refinement before pass: the planned source tree still showed nested `frontend/tests` and `backend/tests` paths even though this repository’s intended top-level layout is `backend/`, `frontend/`, and `tests/`, with integration and contract coverage living in the top-level `tests/` directory.

Refinement applied:

- Removed nested `frontend/tests` and `backend/tests` from the planned source tree.
- Updated the structure-decision text so colocated frontend component tests remain inside component folders, while shared integration and contract coverage is explicitly owned by the top-level `tests/` directory.

After refinement, `plan.md` is aligned with the constitution and the repository’s intended architecture.

### data_model.md check

The data model covers the current UC-14 functional requirements:

- participant-scoped consumption attempts and finalized outcomes
- authoritative remaining-use inventory state
- successful match-log recording for consumed uses
- rollback recovery incidents with operator-alert state
- participant-visible live count broadcast
- exact-once idempotency guard for duplicate delivery or retry

Congruence refinement was needed:

- The recovery flow referenced lifecycle states (`recovery_incident_open`, `alert_dispatched`) that were not fully modeled in entity fields.

Refinement applied:

- Added `incidentLifecycleState` to `PowerupRecoveryIncident`.
- Aligned validation rules and recovery transitions so incident lifecycle states are explicitly modeled and consistent with rollback/alert handling.

After refinement, `data-model.md` is congruent with the current FR set in `spec.md`.

### contracts interfaces check

The contract is now congruent with the current functional requirements:

- `POST /api/matches/{matchId}/powerups/activations` models success, exhausted rejection, apply-time validation rejection, and rollback recovery outcomes with explicit player-visible messaging semantics.
- `GET /api/matches/{matchId}/powerups/inventory` models authoritative remaining-count retrieval aligned to participant visibility rules.
- live match inventory events model both successful consumption and rollback recovery.
- access and security semantics align with participant-scoped gameplay behavior and no-admin-bypass rules.

Congruence refinement was needed:

- The live event payloads referenced `affectedParticipantIds` in behavioral guarantees but did not include that field in the event payload schema.
- FR traceability annotations lagged the newer FR IDs added during checklist-driven refinement (`FR-005a`, `FR-006a`, `FR-007a`, `FR-010a`).
- The rollback recovery path implied operator alerting but did not say so explicitly in the interface guarantees.

Refinement applied:

- Added `affectedParticipantIds` to both live event payload schemas.
- Expanded FR traceability annotations to cover the refined FR set.
- Added explicit behavioral guarantee that every `rolled_back_after_failure` outcome creates a recovery incident and dispatches an operator-visible alert outside the participant gameplay interface.

Overall validation result: **pass after refinement**. The architectural decisions and tech stack in `plan.md` now match the constitutional intent, and `data-model.md` plus `contracts/powerup-consumption-finalization-api.md` are congruent with the current functional requirements in `spec.md`.

## UC-15

### plan.md check

Technical context looks plausible.

Constitution check looks good. The plan uses the constitution-required React frontend + Node.js backend split, keeps SQLite ownership unchanged for identity/social/leaderboard scope, keeps Neo4j ownership unchanged for NHL graph validation, preserves session-domain runtime ownership for live match feedback behavior, and keeps frontend component folders colocated with tests and Storybook expectations.

Architecture decisions are congruent with constitutional intent:

- frontend/backend remain in separate top-level folders
- MVC separation is preserved through planned `api/`, `services/`, `models/`, and frontend presentation folders
- `guest_user`, `registered_user`, and `admin` behavior is explicit and bounded
- real-time behavior remains server-authoritative with deterministic reconnect summary and fallback recovery handling
- integration and contract test expectations are called out per constitution quality gates

No constitution violations caught for UC-15.

### data_model.md check

The data model covers the feature's core FR set:

- one authoritative feedback outcome per successful powerup use
- participant-targeted live delivery with explicit-message versus state-only distinctions
- reconnect summaries for missed live feedback
- partial-effect details that distinguish applied and unapplied portions
- fallback recovery state for malformed or incomplete payloads
- reviewable history entries and authoritative affected-view projections

Congruence refinement was needed:

- `FR-004a` was only partially represented because `PowerupHistoryEntry` required consistency with the live feedback wording, but not explicitly with reconnect summaries.
- `FR-012a` was only partially represented because `FallbackRecoveryRecord` did not explicitly model stale pre-refresh feedback replacement with corrected authoritative current-state details.
- `FR-014a` was only partially represented because `AffectedMatchViewProjection` and related delivery artifacts did not make history-surface change signaling explicit for close-together distinguishable outcomes.

Refinement applied:

- Added a `PowerupHistoryEntry` validation rule requiring the same final authoritative meaning as reconnect summaries for the same outcome.
- Extended `FallbackRecoveryRecord` with `correctedSummaryMessage` and `stalePresentationCleared`, plus reconciliation rules that enforce stale-feedback replacement semantics.
- Extended `AffectedMatchViewProjection` with `historyChanged` so history-surface change is modeled alongside other affected match-view elements.

After refinement, `data-model.md` is congruent with the current FR set in `spec.md`.

### contracts interfaces check

The contract is congruent with the current functional requirements:

- live feedback event covers structured authoritative feedback delivery, participant-targeted explicit versus state-only updates, partial-effect detail, affected-view projection, and state-version ordering
- reconnect summary interface covers current-state-aligned reconnect-time summaries rather than replayed live messages
- history query covers reviewable outcome reads under authorized access boundaries
- fallback recovery interface covers fallback notice plus authoritative refresh recovery
- access/security semantics align with participant-scoped live feedback and non-live review access boundaries

Congruence refinement was needed:

- FR traceability annotations lagged the current spec and did not explicitly cover `FR-004a`, `FR-012a`, `FR-013b`, or `FR-014a`.
- The fallback-recovery response did not explicitly expose stale-presentation replacement semantics required by `FR-012a`.
- The live feedback payload did not make history-surface change explicit inside `affectedView`, even though the spec treats reviewable history as an affected UI surface.
- Reconnect-summary guarantees did not explicitly state same-meaning consistency with live feedback and history required by `FR-004a`.

Refinement applied:

- Added `historyChanged` to the live feedback `affectedView` payload.
- Extended reconnect-summary behavioral guarantees to require the same final authoritative meaning as live feedback and reviewable history.
- Extended fallback-recovery response with `outcomeType` and `stalePresentationCleared`, plus a guarantee that stale pre-refresh feedback is replaced with corrected authoritative current-state details.
- Updated FR traceability annotations to cover `FR-004a`, `FR-012a`, `FR-013b`, and `FR-014a`.

After refinement, `contracts/powerup-feedback-sync-api.md` is congruent with the current functional requirements in `spec.md`.

Overall validation result: **pass after refinement**. Plan architecture/tech-stack decisions align with constitutional intent, and `data-model.md` plus `contracts/powerup-feedback-sync-api.md` are now congruent with the current UC-15 functional requirements in `spec.md`.

## UC-16

### plan.md check

Technical context looks plausible.

Constitution check looks good. The plan uses the constitution-required React frontend + Node.js backend split, keeps SQLite ownership unchanged for identity/social/leaderboard scope, keeps Neo4j ownership unchanged for NHL graph validation, preserves session-domain runtime ownership for opponent-usage visibility behavior, and keeps frontend component folders colocated with tests and Storybook expectations.

Architecture decisions are congruent with constitutional intent:

- frontend/backend remain in separate top-level folders
- MVC separation is preserved through planned `api/`, `services/`, `models/`, and frontend presentation folders
- `guest_user`, `registered_user`, and `admin` behavior is explicit and bounded
- real-time behavior remains server-authoritative with deterministic reconnect summary handling and rejected-activation suppression
- integration and contract test expectations are called out per constitution quality gates

Congruence refinement was needed:

- The initial plan summary and scope wording still implied delivery only to "connected non-activating participants" without restating the clarified audience boundary that visibility applies to every other active participant in the match and that exact remaining opponent inventory counts stay undisclosed across all visibility surfaces.

Refinement applied:

- Tightened the plan summary and scope wording so they explicitly cover every-other-active-participant delivery, one-summary-per-missed-usage reconnect behavior, non-live review records, and nondisclosure of exact remaining opponent inventory counts.

After refinement, `plan.md` is congruent with the constitution and the current FR set in `spec.md`.

### data_model.md check

The data model covers the feature's core FR set:

- one authoritative opponent-usage outcome per successful powerup use
- participant-targeted live delivery and reconnect-summary delivery records
- reconnect summaries for missed live notices
- non-live review records
- authoritative view projection for receiving players
- presentation variants for rich notice versus text fallback

Congruence refinement was needed:

- `FR-010` was only partially represented because the model omitted explicit validation rules preventing live notices, reconnect summaries, review records, and presentation text from disclosing exact remaining opponent inventory counts.

Refinement applied:

- Added explicit nondisclosure validation rules to `OpponentPowerupUsageOutcome.effectSummary`, `ReconnectOpponentUsageSummary.summaryMessage`, `OpponentUsageReviewRecord.reviewSummary`, and `OpponentUsagePresentationVariant.headlineText` / `effectText`.

After refinement, `data-model.md` is congruent with the current FR set in `spec.md`.

### contracts interfaces check

The contract is congruent with the current functional requirements:

- live opponent-usage event covers successful-use visibility, recipient scope, ordered rapid-sequence notices, text fallback, and rejected-activation suppression
- reconnect summary interface covers reconnect-time summaries instead of replay, including one summary per missed usage outcome
- non-live review query covers approved participant/admin review access with no live-notice recreation
- access/security semantics align with participant-scoped live visibility and non-live-only `admin` review boundaries

Congruence refinement was needed:

- `FR-010` was only partially represented because the contract omitted an explicit guarantee that live notice text, reconnect summaries, and review summaries do not disclose exact remaining opponent inventory counts.

Refinement applied:

- Added explicit nondisclosure guarantees to the live event, reconnect summary, and review-record behavioral guarantees.
- Kept FR traceability annotations aligned with `FR-001a`, `FR-004b`, `FR-006a`, `FR-009a`, and `FR-010`.

After refinement, `contracts/opponent-powerup-usage-sync-api.md` is congruent with the current functional requirements in `spec.md`.

Overall validation result: **pass after refinement**. Plan architecture/tech-stack decisions align with constitutional intent, and `data-model.md` plus `contracts/opponent-powerup-usage-sync-api.md` are now congruent with the current UC-16 functional requirements in `spec.md`.

## UC-17

### plan.md check

Technical context looks plausible. The plan preserves the frontend/backend boundaries (React + Node.js), declares storage and session-domain ownership, and calls out realtime and identity dependencies. Performance and success criteria in `spec.md` (SC-001: 95% within 5s) are reflected in the plan's performance goals.

Constitution gates are present in the plan: Architecture, Security, Real-Time Integrity, Quality, Traceability, Documentation. No high-level constitution violations were detected in `plan.md`.

### data_model.md check

The `data-model.md` defines the expected entities: `PrivateLobby`, `LobbySettings`, `LobbyParticipant`, `InviteCredential`, and `LobbyConnectionAttempt`. Validation rules capture maxPlayers bounds, invite regeneration semantics, and the host-disconnect grace window.

Congruence gaps found:

- `InviteCredential` does not include a concrete expiry timestamp (`expiresAt`) even though FR-004a requires invite expiry (24 hours) — add `expiresAt` to the model.
- The model does not explicitly document an idempotency key or creation-attempt correlation entity used to prevent duplicate lobbies (FR-008/FR-008a). Add `CreationAttempt` or document idempotency semantics in the model.
- Connection retry state (`LobbyConnectionAttempt`) exists but does not record whether a retry reuses the same lobby or returns a new invite link in all failure modes; the spec expects reuse for retryable realtime failures (FR-006a). Make this explicit in the model.

### contracts interfaces check

The OpenAPI contract `private-lobby.openapi.yaml` covers the primary endpoints (`POST /lobbies/private`, invite regenerate, remove participant, connect). Schemas for `PrivateLobbyCreated`, `InviteRegenerated`, `LobbyConnected`, and `LobbyError` exist.

Congruence gaps found:

- Invite credential constraints are underspecified: `inviteCode` is `type: string` with no `minLength`/entropy guidance and no `expiresAt` in `PrivateLobbyCreated`/`InviteRegenerated`. FR-004a requires at least 8 characters and 24-hour expiry.
- Idempotency is not modeled: there is no header or request-scoped idempotency key described for `POST /lobbies/private` and no explicit 409 semantics for duplicate requests vs lobby-ID collisions. FR-008a requires idempotency for identical submissions within a 30-second window.
- Rate-limiting and retry guidance are missing: the contract does not define `429` responses or a `retryAfterSeconds` field for transient throttling (spec notes retry windows for dependent services). Add `429` + structured `rateLimit` payload where applicable.
- Error semantics conflate distinct failure modes into `409` or generic `LobbyError`: `409` is used for "Lobby ID collision or duplicate request", and `404`/`401`/`403` are used in other places, but there is no normalized `errorCode` enum to distinguish `LOBBY_COLLISION`, `DUPLICATE_REQUEST`, `INVALID_INVITE`, `INVITE_EXPIRED`, or `REALTIME_CONNECT_FAILED` programmatically. Add `errorCode` enums and normative `retryable` semantics per error.
- Realtime connect endpoint returns `503` for connection failure but does not provide structured retry semantics for the client to reuse the same lobby (e.g., `lobbyId` + `recoverable: true`). Align the `LobbyConnected`/`LobbyError` shapes with FR-006a (recoverable pending state) and `lobby.created`/`lobby.connection_failed` events.

### overall validation result

Result: **Did not pass yet**.

Reason: `plan.md` and `data-model.md` are mostly aligned with constitutional intent, but the API contracts omit several machine-readable guarantees required by `spec.md` (invite expiry, invite strength constraints, idempotency semantics, explicit rate-limit responses, and clearer error-code semantics). These omissions prevent deterministic implementation and automated contract testing.

### Recommendation (what to change before implementation)

- Update `specs/017-private-lobby/data-model.md` to add `InviteCredential.expiresAt`, an explicit `CreationAttempt`/`idempotencyKey` model (30-second window semantics), and a flag on `LobbyConnectionAttempt` that documents reuse semantics for retryable connection failures.
- Update `specs/017-private-lobby/contracts/private-lobby.openapi.yaml`:
  - Add `minLength: 8` for `inviteCode` and document entropy/unguessable requirement in schema description.

### UC-17 rerun/refinement

Status: **pass after refinement**

Gap closure check:

- `InviteCredential.expiresAt` and invite expiry semantics are now explicit in the data model.
- Idempotency is modeled via `LobbyCreationAttempt` with a 30-second window and contract-level `Idempotency-Key` support.
- Contracts now encode invite strength (`minLength: 8`) and `inviteExpiresAt` fields for create/regenerate responses.
- `429` rate-limit responses and `retryAfterSeconds` are now explicit across endpoints.
- `LobbyError.errorCode` is normalized with explicit enums for collision, duplicates, invalid invites, and realtime failures.
  - Include `inviteExpiresAt` (ISO date-time) in `PrivateLobbyCreated` and `InviteRegenerated` responses.
  - Model an `X-Idempotency-Key` header for `POST /lobbies/private` and document the 30-second idempotency semantics; return a clear `409` with `errorCode: DUPLICATE_REQUEST` when a request is a duplicate beyond idempotency semantics, and `409` with `errorCode: LOBBY_COLLISION` for a generated ID collision requiring regeneration.
  - Add `429` responses where applicable with a structured body `{ errorCode, message, retryAfterSeconds }` and mark `retryable: true` when clients should back off.
  - Normalize `LobbyError.errorCode` with an enum that includes `INVALID_INVITE`, `INVITE_EXPIRED`, `LOBBY_COLLISION`, `DUPLICATE_REQUEST`, `REALTIME_CONNECT_FAILED`, `SERVICE_UNAVAILABLE`, etc., and use `retryable` booleans consistently.
  - Make `InviteRegenerated` include `invalidatedPreviousAt` and `inviteExpiresAt` to support client UX and verification tests.
  - Update `realtime-events.md` payloads to include `inviteExpiresAt` and `recoverable` flags in `lobby.connection_failed` so clients can deterministically retry without re-creation.

After making these targeted contract and model edits, re-run this validation pass. Once the contracts include the enumerated fields/responses and the data model captures idempotency/expiry semantics, the branch should pass plan-level congruence and be ready to proceed to implementation and contract tests.

## UC-18

### plan.md check

Technical context looks plausible. `plan.md` uses the constitution-prescribed stack (React frontend + Node.js 20 LTS backend), documents realtime transport, session/token utilities, and correctly separates runtime lobby state from durable identity/profile ownership (SQLite) and gameplay validation (Neo4j). Performance goals in the plan (95% join ≤ 5s, 95% sync ≤ 2s) align with the spec success criteria (SC-001/SC-003). Idempotency/duplicate-join window (30s) is documented in `plan.md` and matches the data-model guidance.

Constitution gates present: Architecture, Security, Real-Time Integrity, Quality, Traceability, Documentation. No high-level constitution violations were found in `plan.md`.

### data_model.md check

`data-model.md` defines the required entities (`PublicLobby`, `MatchmakingRequest`, `LobbyAssignment`, `LobbyStateSnapshot`, `JoinAttempt`) and includes validation rules and state transitions that directly map to the functional requirements in `spec.md` (assignment only when `currentPlayers < maxPlayers`, single active `pending` request per player, `JoinAttempt` guarding duplicate submissions within 30s). Ownership & storage notes correctly treat lobby runtime data as session-domain state while keeping identity/profile in SQLite and gameplay validation in Neo4j.

No major data-model congruence gaps found. Minor suggestion: document the canonical field names used by contracts (for example, `idempotencyWindowSeconds` and `attemptKey`) in a short mapping table so implementers and contract generators share exact names.

### contracts interfaces check

`contracts/public-lobby.openapi.yaml` and `contracts/realtime-events.md` are present and generally congruent with `spec.md`:

- `POST /lobbies/public/join` supports an idempotency header and models 200/400/401/403/409/429/503 responses.
- The response shapes include `JoinAssignment`, `LobbyStateSnapshot`, `idempotencyWindowSeconds`, and structured `LobbyError` with `errorCode` enum and `retryable` fields, which map to the spec's error and retry semantics.
- `realtime-events.md` declares `public_lobby.assigned`, `public_lobby.no_lobby`, `public_lobby.retrying`, `public_lobby.connection_failed`, and `public_lobby.state_sync` events with payloads that support client UX flows.

Minor recommendations (non-blocking):

- Standardize the idempotency header name across docs (`Idempotency-Key` vs `X-Idempotency-Key`) and call out the exact header to be used by clients and server middleware.
- Add a short traceability note in the contract files linking to `UCs/UC-18.md`, `SCs/SC-18.md`, and `ATs/AT-18.md` so CR-006 traceability is explicit for reviewers and automated tooling.

### overall validation result

Result: **Pass (minor recommendations)** — `plan.md`, `data-model.md`, and `contracts/` are congruent with `spec.md` for UC-18 and the constitutional intent. Implement the minor standardization and traceability notes before running automated contract generation and integration tests.

## UC-19

### plan.md check

Technical context in `specs/019-invite-friends/plan.md` matches the constitution: React frontend + Node.js 20 LTS backend, SQLite for identity/profile ownership, Neo4j unchanged for gameplay graph validation, and session-domain runtime state for invites and reservations. Storage and ownership boundaries are correctly declared and align with CR-002.

Architecture decisions (separate `backend/` and `frontend/` layout, server-authoritative realtime join behavior, RBAC checks for invite creation) are explicit and consistent with constitutional intent. The plan's performance goals (95% delivery/5s, 95% acceptance/5s) are stated and traceable to the spec success criteria.

Constitution gates (Architecture, Security, Real-Time Integrity, Quality, Traceability, Documentation) are present and marked as passed in the plan.

No constitution violations caught.

### data_model.md check

`specs/019-invite-friends/data-model.md` contains canonical entities (`LobbyInvite`, `InviteDelivery`, `FriendPresence`) with validation rules that map to FR-001..FR-015 (invite expiry = 24h, reservationExpiresAt = acceptedAt + 2m, single active pending invite per friend/lobby). State transitions and delivery attempt semantics are explicit and congruent with functional requirements.

Minor gap: delivery retry/backoff policy (max attempts, exponential backoff or jitter) is not specified in the data model or plan; while `InviteDelivery.attemptCount` is present, the deterministic retry strategy and operational thresholds belong in `plan.md` or an ops/ops-notes doc.

### contracts/interfaces check

Machine-readable OpenAPI contract `specs/019-invite-friends/contracts/lobby-invite.openapi.yaml` and realtime event doc `realtime-events.md` are present and align with `spec.md` FRs: endpoints for creating invites and accepting invites, error shapes (`InviteError`, `RateLimitError`), success payloads (`InviteResponse`, `InviteAcceptResponse`), and realtime events with `retryable` flags.

Congruence gaps: the contract includes `retryable` and `retryAfterSeconds` fields, but the plan/data model do not prescribe the operational retry/backoff policy or explicit observability metrics. Also, offline-queue TTL is implied by `expiresAt` but not called out as a policy in `plan.md` (should confirm queue behavior aligns with `expiresAt`).

### overall verdict

Result: **Pass** for plan-level validation (architectural and tech-stack decisions match the constitution; data model and contracts are congruent to `spec.md`).

Reason: The plan clearly documents architecture, security, realtime integrity, and traceability. The data model and contracts implement the FRs and success criteria. Remaining items are operational refinements (retry/backoff policy, offline-queue TTL, and observability metrics) that are non-blocking for plan approval but recommended before creating CI contract-tests that assert runtime behavior.

### Recommended remediation (non-blocking)

- Add explicit delivery retry/backoff strategy (max attempts, backoff timings or jitter policy) to `plan.md` and reference it in `data-model.md` under `InviteDelivery` semantics.
- Document offline-queue TTL and queuing behavior (whether queued invites consume reservation slots and how queued invites interact with `expiresAt`).
- Add observability metrics to `plan.md` (invite_delivery_success_rate, invite_queue_depth, reservation_expiry_count, invite_retry_count) and include guidance for CI or runtime alerts.

After these small plan/ops additions, the plan validation should be re-run only if you want the operational items verified in `validations/plans.md`.

## UC-20

### plan.md check

Technical context in `specs/020-invite-spectate/plan.md` matches the constitution: React frontend + Node.js 20 LTS backend, SQLite for identity/profile/leaderboard ownership, Neo4j unchanged for gameplay graph validation, and session-domain runtime state for spectator sessions and queued invites. Architecture decisions (separate `backend/` and `frontend/` layout, server-authoritative spectator join gating, RBAC checks for invite creation) are explicit and consistent with constitutional intent. Performance goals and constraints (95% delivery/5s, 95% acceptance/5s, 10 spectator cap, 24h invite expiry) are stated and traceable to the spec success criteria.

Constitution gates (Architecture, Security, Real-Time Integrity, Quality, Traceability, Documentation) are present and pass the plan review.

No constitution violations caught.

### data_model.md check

`specs/020-invite-spectate/data-model.md` contains the core entities (`SpectateInvite`, `SpectatorSession`, `SpectatorPresence`) with validation rules mapping to FR-001..FR-018: unique `(matchId, friendUserId)` constraint for active invites, `expiresAt` = +24h, max 10 active `SpectatorSession.active` per match, and queued offline-invite semantics. Ownership and storage boundaries are declared (SQLite for identity/social/invite metadata, runtime for session state) and align with CR-002.

Minor gap: deterministic delivery retry/backoff policy (max attempts, backoff intervals/jitter) is not prescribed in `data-model.md` or `plan.md` (only `InviteDelivery.attemptCount` and `deliveryStatus` exist). This is an operational refinement and non-blocking for plan approval.

### contracts interfaces check

Contract-level artifacts are present in `specs/020-invite-spectate/contracts/` (`spectate-invite.openapi.yaml`, `realtime-events.md`). The OpenAPI surface implements the primary endpoints (create invites, accept invite) and response shapes; realtime events include `spectate_invite.sent`, `spectate_invite.accepted`, `spectate_invite.join_failed`, `spectate_invite.expired`, and `spectate_invite.rejected` on `match:{matchId}` channel.

Congruence observations:

- Endpoints and payloads: `POST /matches/{matchId}/spectate-invites` and `POST /matches/{matchId}/spectate-invites/{inviteId}/accept` exist and map to FR-003..FR-013 behaviors. `SpectateInvite` schema includes `expiresAt` and delivery fields aligning to `FR-014` and offline-queue semantics.
- Error codes: `ErrorResponse.code` enumerates relevant error codes (e.g., `CAPACITY_REACHED`, `MATCH_ENDED`, `REALTIME_CONNECT_FAILED`, `INVITE_EXPIRED`) which supports deterministic handling at the client.

Minor gaps (non-blocking):

- Idempotency: the OpenAPI does not declare an idempotency header (recommend `Idempotency-Key`) or idempotent request semantics for multi-recipient invites; add header definition and behavior notes to prevent duplicate creation on retries.
- Retry metadata: error shapes lack `retryable` booleans and optional `retryAfterSeconds` for transient failures (delivery/rate-limit/backoff guidance). Add these fields to `ErrorResponse` or to a separate `DeliveryError` schema.
- Operational policy: the contract does not declare deterministic retry/backoff policy (max attempts, initial delay, jitter). This belongs in `plan.md` and should be referenced by contracts or docs for implementers.

These are implementation/ops clarifications rather than functional mismatches; they do not block contract-level validation but are recommended to improve client determinism and CI contract-tests.

### overall validation result

Result: **Pass (plan & data-model)** — `plan.md` and `data-model.md` are congruent with `spec.md` and constitutional intent. **Contract-level validation: blocked** due to missing `specs/020-invite-spectate/contracts/` artifacts.

### Recommended remediation (blocking for full validation)

- Add machine-readable contracts under `specs/020-invite-spectate/contracts/`: `spectate-invite.openapi.yaml` (POST `/matches/{matchId}/invites`, POST `/matches/{matchId}/invites/{inviteId}/accept`) and `realtime-events.md` (events: `spectate_invite.sent`, `spectate_invite.queued`, `spectate_invite.delivered`, `spectator.joined`, `spectator.join_failed`). Ensure error shapes include `errorCode`, `retryable`, and optional `retryAfterSeconds` for rate/queue errors.
- Explicitly document idempotency header name (recommend `Idempotency-Key`) and include idempotency semantics in the contract.
- Add deterministic retry/backoff policy to `plan.md` and reference it in `data-model.md` under `InviteDelivery` (max attempts, initial delay, max delay, jitter strategy).
- Capture offline-queue semantics: whether queued invites consume spectator reservation slots and how queued invites are invalidated at acceptance-time or expiry (24h TTL).
- Add observability metrics to `plan.md` and `tasks.md` (invite_delivery_success_rate, invite_queue_depth, capacity_rejection_count) and include CI/alerting guidance.

After the recommended ops clarifications, re-run the plan-level validations and then run contract-level checks to mark UC-20 fully validated.

### UC-20 next step

Status: **pass (plan, data-model, contracts) — minor recommendations**. The contracts exist and are congruent with `spec.md`; implement the minor idempotency and retry metadata clarifications described above to improve client determinism and CI contract-tests. I can either (A) add the idempotency header and retry metadata into the existing contract files (create/modify files), or (B) produce patch suggestions you can apply — which do you prefer?

## UC-21

### plan.md check

I reviewed `specs/021-friends-list/plan.md` for architecture/tech-stack alignment with the constitution and for the plan's stated artifacts (data-model, contracts, quickstart, tasks).

- Technical context: Node.js 20 LTS backend + React frontend; SQLite for identity/social data; Neo4j unchanged for gameplay graph — matches constitutional intent and repo-wide conventions.
- Project structure and source split (separate `frontend/` and `backend/` directories) are explicitly called out and preserve the React/Node boundaries required by the constitution.
- Performance goals and constraints (95% list views <= 2s, 95% request delivery <=5s, 100% accepted requests visible <=5s) are present and reasonable for SC verification.
- Constitution gates (Architecture, Security, Real-Time Integrity, Quality, Traceability, Documentation) are ticked in the plan and appear satisfied at a design level.

No constitution violations detected in `plan.md`.

### data_model.md check

I reviewed `specs/021-friends-list/data-model.md` and confirm it defines `FriendRequest`, `Friendship`, and `FriendPresence` with fields, validation rules (unique pending request, reject self-add), state transitions, and ownership/storage notes (SQLite for social data). The model includes expiry (7 days) and max friends cap (500), which map directly to FRs in `spec.md`.

Congruence: PASS — the data model aligns with the functional requirements and includes the required validation and ownership statements.

### contracts interfaces check

I checked `specs/021-friends-list/contracts/` and located `friends.openapi.yaml`. I validated the OpenAPI contract against `spec.md` and `data-model.md`.

- Result: `specs/021-friends-list/contracts/friends.openapi.yaml` is present and defines `GET /friends`, `GET /friends/search`, `POST /friends/requests`, `POST /friends/requests/{requestId}/accept`, `POST /friends/requests/{requestId}/decline`, and `DELETE /friends/{friendUserId}`. Schemas for `FriendRequest`, `Friendship`, `FriendSummary`, and error shapes are present and largely align with the data model and FRs.
- Observations / minor gaps:
  - The OpenAPI file does not define a global `securitySchemes` or apply `security` requirements to the paths — `FR-001` (auth required) is specified in `spec.md` but not encoded in the contract.
  - `POST /friends/requests` uses a 200 response for creation instead of 201 `Created` (semantic, not blocking).
  - No `Idempotency-Key` header or idempotency semantics are defined for request creation endpoints; adding this improves client determinism for duplicate retries.
  - `realtime-events.md` is still missing: realtime event surface (presence, request lifecycle, expiry) is not machine-documented and must be added for deterministic client behavior and contract tests.

Impact: **Partial Pass (contracts present, minor gaps)** — machine-readable contracts exist and are broadly congruent with `spec.md` and `data-model.md`, but a few contract-level clarifications are recommended before marking PR-ready: add a `securitySchemes` definition and attach `security` requirements to protected paths, add optional `Idempotency-Key` header for POSTs (or document idempotency in responses), optionally change create responses to 201, and add `realtime-events.md` documenting `friend_presence.updated`, `friend_request.sent`, `friend_request.accepted`, `friend_request.declined`, and `friend_request.expired`.

### Recommendation

- Add `specs/021-friends-list/contracts/friends.openapi.yaml` with at minimum: `GET /friends`, `POST /friends/requests`, `POST /friends/requests/{requestId}/accept`, `POST /friends/requests/{requestId}/decline`, `DELETE /friends/{friendId}` and error schemas (USER_NOT_FOUND, ALREADY_FRIENDS, DUPLICATE_REQUEST, SELF_ADD, REQUEST_EXPIRED, MAX_FRIENDS_REACHED) including `retryable`/`retryAfterSeconds` where appropriate.
- Add `specs/021-friends-list/realtime-events.md` documenting presence updates (`friend_presence.updated`), friend request lifecycle events (`friend_request.sent`, `friend_request.accepted`, `friend_request.declined`, `friend_request.expired`), and any `retryable`/`recoverable` flags necessary for client behavior.
- Add a short FR→AT traceability table in `specs/021-friends-list/checklists/requirements.md` or in `spec.md` to satisfy CR-006 automated checks.
- Add observability notes to `plan.md` or `research.md` for measurable metrics (friends-list load latency, request delivery latency, sync success rate) and map them to SCs/ATs.

Validation result: Plan/architecture and data-model: PASS. Contract-level: PARTIAL PASS — machine-readable OpenAPI contract `friends.openapi.yaml` is present and broadly congruent, but minor contract clarifications remain (add `securitySchemes` + `security` to protected paths, document or accept an `Idempotency-Key` for POSTs, consider using 201 for creates). `realtime-events.md` is still missing; add realtime docs and the FR→AT traceability fragment, then re-run plan validation to reach PR-readiness.

## UC-21

Plan/architecture: PASS
Data-model: PASS
Contract-level: PASS (added securitySchemes/security,  
Idempotency-Key header support, 201 on create, and  
realtime-events.md)
Traceability: PASS (FR/AT/SC traceability fragment  
added in plan)

## UC-22

### plan.md check

I reviewed `specs/022-spectator-chain-view/plan.md` for architecture and tech-stack alignment with the constitution and for stated artifacts (data-model, contracts, quickstart, tasks).

- Technical context: Node.js 20 LTS backend + React frontend; WebSocket for realtime, SQLite for identity/profile, Neo4j for NHL graph validation — matches constitutional intent and repo conventions.
- Performance goals (3s snapshot load, 1s live-update latency, 99% resync success) are present and mapped to `spec.md` success criteria.
- Constitution gates (Architecture, Security, Real-Time Integrity, Quality, Traceability, Documentation) are present and satisfied at the plan level.

No constitution violations detected in `plan.md`.

### data_model.md check

I reviewed `specs/022-spectator-chain-view/data-model.md`.

- Entities present: `Match Spectator Context`, `Chain Entry`, `Chain Snapshot`, `Chain Link Evidence`, and `Spectator Chain View State` — these map directly to FRs in `spec.md`.
- Validation rules (ordered entries, authoritative snapshot, evidence-on-demand) are explicit and congruent with functional requirements.
- Relationships and state transitions (loading → ready → resyncing → ready; restricted → ready after match completion) are modeled and reflect the UC flows.

No major data-model congruence gaps found.

### contracts interfaces check

I reviewed `specs/022-spectator-chain-view/contracts/http.openapi.yaml` and `specs/022-spectator-chain-view/contracts/ws.md`.

- HTTP contract: `GET /matches/{matchId}/spectator/chain` and evidence endpoint exist with clear response shapes (`ChainSnapshotResponse`, `ChainLinkEvidence`). VisibilityStatus covers `available` / `restricted_live` / `unavailable`.
- WebSocket contract: `chain.snapshot`, `chain.update`, `chain.restricted`, `chain.resync_required`, `chain.error` events are defined; client requests (`chain.request_snapshot`, `chain.request_evidence`) are present.
- AuthN/AuthZ: HTTP responses include 401/403, and websocket contract implies role checks for evidence requests; plan's Security Gate requires `guest_user` and `registered_user` roles for spectating.

Minor recommendations (non-blocking):

- Add OpenAPI `securitySchemes` and attach `security` to protected paths to make auth requirements machine-readable (e.g., bearer token for registered users; clarify guest session handling for spectators).
- Document evidence-on-demand authorization rules explicitly (who may request evidence and whether evidence requires elevated access) and add payload/size limits to the evidence schema to bound transport costs.
- Consider adding `retryable` / `errorCode` fields for `chain.error` and HTTP 500 responses to support deterministic client retry/backoff behavior.

### overall validation result

Result: **Pass (plan, data-model, contracts) with minor recommendations.**

Reason: `plan.md`, `data-model.md`, and both HTTP/WebSocket contracts are present and congruent with `spec.md` and the constitutional intent. Remaining suggestions are operational or machine-readability improvements that are non-blocking for plan approval but recommended before generating contract tests and implementation scaffolding.

Recommended next steps:

- Add `securitySchemes` to `specs/022-spectator-chain-view/contracts/http.openapi.yaml` and mark protected paths with `security`.
- Add a short note in `specs/022-spectator-chain-view/data-model.md` or `plan.md` documenting evidence payload-size limits and whether evidence requests require registration or a special permission.
- Add `errorCode` / `retryable` fields to `chain.error` and the HTTP 500 shape to help contract tests and deterministic client behavior.

Validation status: mark this UC as ready to proceed to `/speckit.tasks` and implementation after applying the small machine-readable contract and evidence-auth clarifications.

## UC-23

### plan.md check

I reviewed `specs/023-lobby-chat/plan.md` for architecture and tech-stack alignment with the constitution and for stated artifacts (data-model, contracts, quickstart, tasks).

- Observation: `plan.md` is still the template and has not been filled with feature-specific technical context (Language/Version, Primary Dependencies, Testing strategy, Performance Goals, Constraints, Scale/Scope).
- Constitution gates (Architecture, Security, Real-Time Integrity, Quality, Traceability, Documentation) are therefore not marked in the plan and cannot be validated automatically.

Assessment: **Did not pass (plan incomplete).**

Reason: The plan must include concrete technical-context entries and explicit Constitution Gate checkboxes. Without that, reviewers cannot verify whether architecture and tech-stack decisions match constitutional intent (React frontend + Node.js backend, SQLite identity/profile ownership, Neo4j unchanged for gameplay graph, server-authoritative realtime transport requirements).

Recommendation: Populate `specs/023-lobby-chat/plan.md` with the following minimum fields: `Language/Version` (Node.js 20 LTS, React), `Primary Dependencies` (WebSocket library, moderation client, rate-limiter), `Testing` (contract + integration frameworks), `Performance Goals` (map to SC-001..SC-005), and mark the Constitution Gate checkboxes.

### data_model.md check

I reviewed `specs/023-lobby-chat/data-model.md`.

- Entities present: `Lobby Message`, `Lobby Chat Stream`, `Chat Policy`, and `Chat Participation State` — all map directly to the functional requirements in `spec.md`.
- Fields include `messageId`, `senderId`, `content`, `createdAt`, `retentionCount`, `rateLimitWindowSeconds`, `rateLimitMaxMessages`, and participation `permission` (allowed/muted/banned). Ordered `messages` and `lastUpdatedAt` are present.

Assessment: **Pass with minor clarifications.**

Reason: The model captures the FRs: validation constraints (max length), rate-limit configuration, retention/clear-on-lobby-end, and participation-state gating. It also models message ordering and unique `messageId` per lobby required for dedupe.

Minor recommendations (non-blocking but useful):

- Clarify whether `messageId` is server-assigned or client-supplied idempotency key (recommend: server-assigned id to avoid duplicate generation conflicts; if client-generated idempotency is used, add `clientMessageId` to the model and contract).
- Explicitly document `retentionCount = 50` and the `rateLimitMaxMessages/rateLimitWindowSeconds = 5/10` and `cooldownSeconds = 15` as plan-level defaults mapped from FR-006a so tests can be generated automatically.

### contracts interfaces check

I reviewed `specs/023-lobby-chat/contracts/http.openapi.yaml` and `specs/023-lobby-chat/contracts/ws.md`.

- HTTP contract: endpoints for `GET /lobbies/{lobbyId}/chat/messages` and `POST /lobbies/{lobbyId}/chat/messages` are present with `LobbyMessageCreate`, `LobbyMessage`, and `LobbyChatHistory` schemas; standard response codes (400/401/403/409/423/429/503) are declared.
- WS contract: `lobby.chat.message`, `lobby.chat.history`, `lobby.chat.locked`, `lobby.chat.error`, `lobby.chat.send`, and `lobby.chat.request_history` events and `LobbyMessage` type are present.

Assessment: **Did not pass (contracts partially congruent).**

Reason: While high-level endpoints and event names map to FRs, several machine-readable contract details required by the constitution and for robust client/server implementations are missing or underspecified:

- Missing unified `ErrorResponse` schema with `errorCode`, `message`, `retryable` and `retryAfterSeconds` fields (needed for 429/503/409 semantics and deterministic client behaviour). Add to OpenAPI `components.schemas` and reference for error responses; reflect equivalent fields in `lobby.chat.error` WS payload.
- `429` responses should reference a structured rate-limit payload (e.g., `retryAfterSeconds`) so clients and CI tests can evaluate throttling behavior against FR-006a.
- Deduplication semantics (FR-012/FR-012a) require a defined canonical `messageId` or `clientMessageId` pairing and an explicit contract behaviour for suppressed duplicates (structured 409 payload or a special header). Current contract uses 409 but lacks structured explanation for the duplicate-suppressed outcome.
- Authentication/authorization: the contract does not declare `securitySchemes` (bearer auth) or indicate which endpoints/events require elevated access (e.g., evidence/moderation request privileges). Add `components.securitySchemes.bearerAuth` and attach `security` where required.
- WS event payloads should include `messageId` (already present in `LobbyMessage`), optional `clientMessageId` for dedupe tracing, and `correlationId` for request-response correlation on transient errors (helpful for queued-resend correlation in FR-008).

Recommendation: Update `specs/023-lobby-chat/contracts/http.openapi.yaml` with an `ErrorResponse` schema and `components.securitySchemes`, attach security requirements to protected endpoints, and add `retryAfterSeconds` to rate-limit responses. Update `specs/023-lobby-chat/contracts/ws.md` to include `clientMessageId` / `correlationId` and `errorCode`/`retryable` in `lobby.chat.error`.

### overall validation result

Result: **Did not pass** for plan-level validation.

Reason: Primary blocker is an incomplete `plan.md` (missing concrete technical context and Constitution Gate marks). Additionally, machine-readable contract gaps (structured error shape, rate-limit metadata, dedupe idempotency guidance, and explicit auth/security declarations) must be resolved so contract tests and implementation scaffolding can be autogenerated and validated.

### Actionable next steps

- Fill `specs/023-lobby-chat/plan.md` with the minimum technical context and checkboxes described above.
- Add `ErrorResponse` schema and `securitySchemes` to `specs/023-lobby-chat/contracts/http.openapi.yaml`, and include `retryAfterSeconds` on 429 responses.
- Add `clientMessageId` and `correlationId` to both HTTP and WS schemas and include `errorCode`/`retryable` in `lobby.chat.error`.
- Re-run plan validation; once `plan.md` is populated and contracts updated, the UC-23 plan/data-model/contracts validation should be able to pass.

### UC-23 rerun/refinement

Status: **pass after refinement**

Gap closure check:

- `plan.md` is now feature-specific and complete. Technical Context is filled with concrete language/runtime, dependency, storage, testing, performance, constraint, and scale entries instead of template placeholders.
- Constitution gates in `specs/023-lobby-chat/plan.md` are now explicitly marked and pass in both the pre-research and post-design checks.
- `data-model.md` now makes idempotency and machine-readable failure behavior explicit through `clientMessageId`, `Message Submission Attempt`, `Rate Limit Counter`, `Queued Chat Retry`, and `Chat Error Response`.
- `contracts/http.openapi.yaml` now defines a shared structured `ErrorResponse` schema with `errorCode`, `category`, `message`, `retryable`, optional `retryAfterSeconds`, `cooldownEndsAt`, and `details`.
- `contracts/http.openapi.yaml` now exposes machine-readable rate-limit metadata on `429` responses and structured dependency-unavailable metadata on `503` responses.
- `contracts/http.openapi.yaml` now encodes dedupe/idempotency guidance explicitly by requiring `clientMessageId` on send requests and returning a structured `409` duplicate-suppressed response.
- `contracts/http.openapi.yaml` now declares explicit authentication/security requirements through `components.securitySchemes.sessionAuth` and per-operation `security` declarations.
- `contracts/ws.md` now mirrors the structured error shape and explicitly documents authenticated participant access, permission-state authorization, dedupe semantics, and locked-state behavior for realtime flows.
- `research.md` and `quickstart.md` were updated to reflect the new structured error, auth, rate-limit, and idempotency decisions so downstream task generation and manual verification remain congruent.

Conclusion: the previously reported UC-23 gaps are fixed. `specs/023-lobby-chat/plan.md` is no longer the blocker, and the machine-readable contract gaps for structured errors, rate-limit metadata, dedupe/idempotency guidance, and explicit auth/security declarations are resolved.

## UC-24

### plan.md check

Plan technical context aligns with the constitution: Node.js 20 LTS backend, React frontend, SQLite for identity/friends/chat persistence, and Neo4j untouched. The plan documents Phase 0/1 artifacts, performance goals (SC-001..SC-004), and testing expectations (integration + contract tests).

Constitution gates:

- **Architecture Gate**: Pass — frontend/backend separation preserved; DM persistence assigned to SQLite-owned social/chat data.
- **Security Gate**: Pass — authenticated access required; `registered_user` role enforced; `guest_user` excluded for persistent DM.
- **Real-Time Integrity Gate**: Pass — server-authoritative ordering and deterministic offline/reconnect delivery are mandated.
- **Quality Gate**: Pass — plan requires contract and integration tests aligned to `ATs/AT-24.md`.
- **Traceability Gate**: Pass — mappings to UC-24/SC-24/AT-24 are present.
- **Documentation Gate**: Pass — Storybook and source-level documentation updates required.

Overall: plan.md check — PASS for constitutional alignment and architectural intent.

### data_model.md check

Data model covers core entities (`DirectMessageThread`, `DirectMessage`, `Thread Visibility State`, `Messaging Permission State`, `Moderation Review Event`) and captures deliveryState, moderationState, local-hide semantics, friendship eligibility, and retention expectations.

Congruence gaps:

- Idempotency/dedup: no canonical `clientMessageId` or server-side dedupe token/window is modeled; `FR-010` duplicate-suppression guarantees require explicit modeling.
- Moderation audit linkage: `Moderation Review Event` exists, but the model lacks an explicit non-stored audit reference shape for blocked attempts (e.g., `moderationEventId` linking to redacted audit data).

Overall: data_model.md check — PASS for main coverage, but requires refinement to encode idempotency/dedup fields and explicit moderation-audit linkage for deterministic tests.

### contracts interfaces check

Machine-readable contracts exist (`http.openapi.yaml`, `realtime.md`) and cover thread load, local hide, message create, and realtime events for delivery and pending state.

Congruence gaps:

- Idempotency contract missing: `DirectMessageCreate` lacks `clientMessageId` or an idempotency header; dedupe/409 semantics are underspecified.
- Rate-limit semantics missing: no `429`/`Retry-After` guidance or `ErrorResponse.retryAfterSeconds` documented for abuse controls.
- 409 dedupe response ambiguous: contract does not specify whether the existing message is returned or whether a dedupe acknowledgement shape is used.
- Moderation-audit contract missing: no `ModerationEvent` schema or admin-only review endpoint is defined.

Overall: contracts interfaces check — PARTIAL PASS. Primary operations are modeled, but idempotency, rate-limit, dedupe-response, and moderation-audit schema additions are required before contract-test suites can be considered complete.

### UC-24 validation outcome (plan/data/contract congruence)

Result: **Did not pass (requires targeted refinements)**.

Reason: Plan and data-model provide solid architectural intent and core entity coverage, but deterministic contract/integration tests are blocked by missing idempotency/dedupe modeling (data + contract), absent rate-limit semantics, unclear 409/dedupe response shape, and missing moderation-audit contract schema.

Recommendations:

1. Add `clientMessageId` (or `Idempotency-Key` header) to `DirectMessageCreate` and model idempotency in `data-model.md` (or add an `Idempotency` table/entity).
2. Quantify dedupe window (e.g., 2 minutes) and document it in `spec.md`, `data-model.md`, and `http.openapi.yaml` for deterministic suppression behavior.
3. Decide and document rate-limit/abuse policy (thresholds or explicit exclusion); if enforced, add `429` + `Retry-After` semantics to the contract and `ErrorResponse` fields.
4. Define `DedupedMessageResponse` or canonical 409 payload shape that returns the existing `messageId`/reference for suppressed duplicates.
5. Add a `ModerationEvent` schema and an admin-only review endpoint/event so blocked attempts are auditably recorded without storing blocked content.

After those edits, rerun this plans-level validation and then enumerate contract/integration tests in `speckit.tasks`.

### UC-24 rerun/refinement

Status: **pass after refinement**

Gap closure check:

- Idempotency and dedupe are now explicitly modeled in `data-model.md` via `clientMessageId` on `Direct Message` plus a `Send Idempotency Record` entity with deterministic 10-minute suppression semantics.
- Rate-limit semantics are now explicit in `data-model.md`, `research.md`, and `contracts/http.openapi.yaml` as a fixed 20 accepted messages per 60-second window policy with `429`, `Retry-After`, and `retryAfterSeconds`.
- The `409` duplicate-send path is now machine-readable through `DedupedMessageResponse`, which returns the original `existingMessageId`, `threadId`, `clientMessageId`, and `dedupeWindowSeconds`.
- Moderation audit coverage is now explicit through the expanded `Moderation Review Event` model and the admin-only `GET /admin/direct-message-moderation-events/{eventId}` contract plus `ModerationEvent` schema.
- `quickstart.md` now includes deterministic verification steps for duplicate-send suppression, rate-limit rejection, and moderation-audit retrieval.

Conclusion: previously reported UC-24 plan/data/contract gaps are fixed; deterministic contract and integration scaffolding is no longer blocked by missing idempotency, rate-limit, dedupe-response, or moderation-audit definitions.

## UC-25

### plan.md check

Technical context looks plausible.

Constitution check looks good. The plan uses the constitution-required React frontend + Node.js backend split, keeps persistent ELO ownership in SQLite-backed account/profile data, keeps Neo4j ownership unchanged for NHL graph validation, preserves frontend per-component folder expectations with tests and Storybook, and explicitly keeps active-match ELO display read-only so it cannot affect authoritative gameplay state.

Architecture decisions are congruent with constitutional intent:

- frontend/backend remain in separate top-level folders
- MVC separation is preserved across API, services, repositories, and presentation
- `registered_user`, `guest_user`, and `admin` role behavior is explicit
- testing and traceability gates are present and mapped to UC-25 / SC-25 / AT-25
- documentation obligations and Storybook impacts are called out

No constitution violations caught for UC-25.

### data_model.md check

The data model covers the feature's core FR set:

- idempotent ensure requests across approved competitive contexts
- one persistent ELO record per account
- first-time baseline initialization attempts with duplicate-init suppression
- guest restriction and temporary-unavailable access outcomes
- context-specific display projections across profile, ranked queue, and active ranked match
- operational-event coverage for temporary-unavailable and duplicate-init conditions

The data model is congruent with the current functional requirements:

- `CompetitiveRatingRecord` enforces the one-record-per-account rule from FR-006.
- `CompetitiveRatingAccessOutcome` models guest restriction, temporary-unavailable states, and the profile-vs-ranked access split from FR-009a, FR-010a, and FR-011a.
- `CompetitiveRatingInitializationAttempt` and `CompetitiveRatingOperationalEvent` cover FR-012 / FR-012a / FR-015 recovery and observability expectations.
- unreadable existing-rating handling from FR-005a is modeled explicitly and prevented from triggering baseline overwrite.

No major data-model congruence gaps found for UC-25 FR details.

### contracts interfaces check

The contract is now congruent with the current functional requirements:

- `POST /api/competitive-rating/ensure` covers baseline creation, existing-rating reuse, guest restriction, temporary-unavailable handling, and context-specific ranked-entry blocking behavior.
- `GET /api/competitive-rating` covers read-only retrieval for already initialized ratings and explicit temporary-unavailable handling when an existing record is unreadable.
- access/security semantics align with FR-013 and CR-003 by keeping the feature account-scoped and excluding public, opponent, spectator, and admin-facing rating views.

Congruence refinement was needed:

- The ensure contract originally returned `temporary_unavailable` without exposing whether the cause was ordinary storage outage or invalid existing-rating data, even though `data-model.md` already distinguished those states.

Refinement applied:

- Added the `reason` field (`storage_unavailable` | `existing_record_invalid`) to the `POST /api/competitive-rating/ensure` temporary-unavailable response.
- Added an explicit behavioral guarantee that the ensure contract must distinguish ordinary storage failure from invalid existing-rating data.

After refinement, `contracts/competitive-rating-api.md` is congruent with the current functional requirements in `spec.md`.

Overall validation result: **pass after refinement**. Plan architecture/tech-stack decisions align with constitutional intent, and `data-model.md` plus `contracts/competitive-rating-api.md` are now congruent with the current UC-25 functional requirements in `spec.md`.

## UC-26

### plan.md check

Technical context looks plausible.

Constitution check looks good. The plan uses the constitution-required React frontend + Node.js backend split, keeps persistent ELO ownership in SQLite-backed account/profile data, keeps Neo4j ownership unchanged for NHL graph validation, preserves frontend per-component folder expectations with tests and Storybook, and keeps the feature server-authoritative by consuming only finalized authoritative match outcomes rather than changing live gameplay authority.

Architecture decisions are congruent with constitutional intent:

- frontend/backend remain in separate top-level folders
- MVC separation is preserved across API, services, repositories, and presentation
- `registered_user`, `guest_user`, and `admin` role behavior is explicit
- testing and traceability gates are present and mapped to UC-26 / SC-26 / AT-26
- documentation obligations and Storybook impacts are called out
- the plan explicitly bounds this iteration to two-player ranked matches without changing the broader architectural stack

No constitution violations caught for UC-26.

### data_model.md check

The data model covers the feature's core FR set:

- match-scoped authoritative rating-processing requests with explicit non-final states
- participant rating-state retrieval and standard/provisional policy application
- at-most-once delta computation and persistence attempts
- pending reconciliation for retryable storage failure
- self-only post-match rating outcomes, including pre-processing retrieval states
- operational-event coverage for holds, retryable failure, and duplicate-application suppression

The data model is congruent with the current functional requirements:

- `MatchRatingProcessingRequest`, `ParticipantRatingState`, and `RatingDeltaComputation` cover FR-001 through FR-006 for finalized-result gating, participant-state retrieval, policy selection, delta computation, and persistence.
- `PostMatchRatingOutcome` models FR-007, FR-007a, and FR-013 with self-only finalized and non-final player-visible outcomes.
- `MatchRatingPersistenceAttempt` and `RatingReconciliationItem` cover FR-008a, FR-010, FR-010a, FR-011, and FR-012 for reversal after invalidation, retryable persistence failure, blocked non-final states, reconciliation, and at-most-once guarantees.
- `ParticipantRatingState` and `MatchRatingProcessingRequest` make the whole-match hold from FR-014 explicit.
- `participantCount = 2` in `MatchRatingProcessingRequest` makes FR-015's current iteration scope explicit.
- `MatchRatingOperationalEvent` covers FR-016 without exposing secrets.

No major data-model congruence gaps remain for UC-26.

### contracts interfaces check

The contract is congruent with the current functional requirements:

- processing is triggered only from authoritative finalized outcomes and preserves at-most-once application semantics (FR-001 through FR-006, FR-012)
- self-only post-match retrieval is explicit, including non-final outcomes before processing or during pending/review states (FR-007, FR-007a, FR-013)
- invalidation, adjudication hold, reversal of already-applied writes, and resumed processing after adjudication resolution are explicit (FR-008, FR-008a, FR-009, FR-009a)
- retryable persistence failure versus blocked adjudication/missing-rating-state holds is explicit (FR-010, FR-010a, FR-011, FR-014)
- participant-only access scope, guest exclusion, and no new admin read path are explicit (FR-015, CR-003)

Congruence refinement was needed:

- FR-009a adjudication-resolution resumption was previously only implicit in the interface contract even though it was explicit in the spec and data model.

Refinement applied:

- Added an explicit behavioral guarantee that a previously held adjudication case resolved as `finalized_valid` resumes the same match's rating workflow without duplicate application.
- Added an explicit error-semantics note stating that a retried `POST` after adjudication resolution resumes processing from the held state subject to the same at-most-once guarantees.

After refinement, `contracts/match-rating-outcome-api.md` is congruent with the current functional requirements in `spec.md`.

Overall validation result: **pass after refinement**. Plan architecture/tech-stack decisions align with constitutional intent, and `data-model.md` plus `contracts/match-rating-outcome-api.md` are now congruent with the current UC-26 functional requirements in `spec.md`.

## UC-27

### plan.md check

Technical context looks plausible.

Constitution check looks good. The plan uses the constitution-required React frontend + Node.js backend split, keeps SQLite ownership for persistent ELO data, keeps Neo4j ownership unchanged for NHL graph validation, preserves session-domain scope only for current-match participant visibility, and keeps frontend work in per-component folders with tests and Storybook expectations.

Architecture decisions are congruent with constitutional intent:

- frontend/backend remain in separate top-level folders
- MVC separation is preserved in the planned source layout
- `registered_user`, `guest_user`, and `admin` role boundaries are explicit
- opponent rating display remains read-only and does not weaken server-authoritative real-time match behavior
- integration and contract test expectations are called out

No constitution violations caught for UC-27.

### data_model.md check

The data model covers the feature's core FR set:

- match-scoped rating-view requests with role and roster scoping
- participant rating states for exact, provisional or unrated, restricted, and temporary-unavailable outcomes
- visibility-policy evaluation for ranked versus restricted display
- retrieval attempts, panel state, and operational-event modeling
- reconnect-triggered reload and participant-alignment handling

Congruence refinement was needed:

- FR-001b was only partial: the model did not explicitly represent the loading state required while the latest participant-rating request is unresolved.
- FR-008 / FR-008a were only partial: retry timing expectations (first retry within 5 seconds, subsequent retries no more than 15 seconds apart) were not modeled explicitly.
- FR-015 / FR-016 were only partial: the model did not explicitly carry canonical state-label semantics needed for accessible and localized participant state presentation.
- There was an internal naming conflict between request-level `partial_success`, contract-level `partial_success`, and panel-state `partially_loaded`.

Refinement applied:

- Added `loading` as an explicit `MatchParticipantRatingPanelState.panelAvailability` value plus `loadingVisible`.
- Added `retrySequenceNumber` and `nextRetryDueAt` to `MatchParticipantRatingRetrievalAttempt` with validation rules for the 5-second first retry and 15-second retry interval cap.
- Added canonical `stateLabelKey` fields and lifecycle rules so player-visible state wording remains meaning-stable across localization and accessibility surfaces.
- Renamed panel-state terminology to `partial_success` to align with the spec and contract.

After refinement, `data-model.md` is congruent with the current FR set in `spec.md`.

### contracts interfaces check

The contract is congruent with the current functional requirements:

- match-scoped read access is limited to current match participants
- ranked exact display and non-ranked or privacy-restricted `rating_hidden` behavior are explicit
- provisional or unrated and temporary-unavailable participant states are explicit
- partial-success and full temporary-unavailable outcomes are explicit
- retry, reconnect reload, and scope/security semantics align with the read-only match-context requirement

Congruence refinement was needed:

- Full-success responses still advertised `manualRetryAvailable=true`, which conflicted with FR-008's scope that manual retry is part of the temporary-unavailable period.
- Participant items did not carry canonical state-label information, leaving FR-015 / FR-016 only implicit.
- `503 Service Unavailable` responses lacked an explicit panel-state value, which made the whole-panel degraded-state semantics less precise than the spec and contract's partial-success distinction.

Refinement applied:

- Set `panelState=loaded` and `manualRetryAvailable=false` for the full-success response.
- Added `stateLabelKey` to participant item shape so canonical accessible/localizable state semantics are explicit in the interface.
- Added `panelState=temporarily_unavailable` to the `503 Service Unavailable` response and tightened behavioral guarantees around canonical state labels.

After refinement, `contracts/match-participant-rating-api.md` is congruent with the current FR set in `spec.md`.

Overall validation result: **pass after refinement**. Plan architecture/tech-stack decisions align with constitutional intent, and `data-model.md` plus `contracts/match-participant-rating-api.md` are now congruent with the current UC-27 functional requirements in `spec.md`.

## UC-28

### plan.md check

Technical context looks plausible.

Constitution check looks good. The plan uses the constitution-required React frontend + Node.js backend split, keeps SQLite ownership for persistent ELO data, keeps Neo4j ownership unchanged for NHL graph validation, preserves session-domain ownership for queue and assignment runtime state, and keeps frontend work in per-component folders with tests and Storybook expectations.

Architecture decisions are congruent with constitutional intent:

- frontend/backend remain in separate top-level folders
- MVC separation is preserved in the planned source layout
- `registered_user`, `guest_user`, and `admin` role boundaries are explicit
- matchmaking entry, reservation, assignment, and recovery remain server-authoritative and do not weaken authoritative gameplay ownership
- integration and contract test expectations are called out

No constitution violations caught for UC-28.

### data_model.md check

The data model covers the feature's core FR set:

- ranked queue request ownership, active-state progression, timeout handling, and post-timeout new-request semantics
- active search policy, widening behavior, and provisional-opponent preference
- candidate selection with connection-quality priority and tied-quality fallback to smaller ELO difference
- assignment attempts, duplicate-assignment suppression, availability-change abandonment, and preserved-wait-progress recovery
- player-visible queue notifications with accessibility/localization-safe message-key semantics
- runtime operational events without secret leakage

Congruence refinement was needed:

- FR-011a and FR-006a recovery semantics were modeled, but the assignment-attempt transition text did not explicitly state that search resumes on the next matchmaking cycle with the unchanged timeout window.

Refinement applied:

- Tightened the `MatchAssignmentAttempt` state-transition wording so `creation_failed` now explicitly returns the same queue request to search with preserved wait progress, unchanged timeout window, and next-cycle resume semantics.

After refinement, `data-model.md` is congruent with the current FR set in `spec.md`.

### contracts interfaces check

The contract is congruent with the current functional requirements:

- ranked queue entry is limited to eligible authenticated `registered_user` callers and explicitly rejects ineligible entry without creating a queue request
- authoritative status reads and event delivery both use the same canonical queue-state outcomes
- active-band search, timeout-without-match, provisional-opponent preference, and tied-connection-quality fallback are explicit
- preserved-wait-progress recovery and unchanged timeout-window behavior are explicit after match-creation failure
- duplicate-assignment prevention, rating read-only scope, and security/access semantics align with the spec
- accessibility/localization-safe queue messaging expectations are explicit at the contract level

Congruence refinement was needed:

- The interface semantics already covered the newer FRs, but the FR traceability annotations lagged the current spec and did not explicitly map FR-001a, FR-004b, FR-006a, FR-010a, FR-011a, or FR-016a.

Refinement applied:

- Updated `contracts/elo-matchmaking-api.md` FR Traceability Annotations to explicitly cover the current FR set, including ranked-access denial, tied-connection-quality fallback, preserved-timeout requeue behavior, status-vs-event alignment, automatic next-cycle requeue, and accessibility/localization-safe messaging.

After refinement, `contracts/elo-matchmaking-api.md` is congruent with the current FR set in `spec.md`.

Overall validation result: **pass after refinement**. Plan architecture/tech-stack decisions align with constitutional intent, and `data-model.md` plus `contracts/elo-matchmaking-api.md` are now congruent with the current UC-28 functional requirements in `spec.md`.

## UC-29

### plan.md check

Technical context looks plausible.

Constitution check looks good. The plan uses the constitution-required React frontend + Node.js backend split, keeps SQLite ownership for identity/profile/leaderboard data, keeps Neo4j ownership unchanged for NHL graph validation, preserves per-component frontend folders with tests and Storybook expectations, and keeps request/retry coordination state transient instead of turning it into a new persistent owner.

Architecture decisions are congruent with constitutional intent:

- frontend/backend remain in separate top-level folders
- MVC separation is preserved in the planned source layout
- `admin`, `registered_user`, and `guest_user` role boundaries are explicit
- the feature correctly stays read-only and does not invent new authoritative gameplay state that would violate the real-time integrity principle
- integration, contract, observability, and CI expectations are called out

No constitution violations caught for UC-29.

### data_model.md check

The data model covers the feature's core FR set:

- request-scoped leaderboard loading with `global`, `regional`, and `seasonal` scopes plus qualifier rules
- populated, empty, temporary-unavailable, and forbidden outcomes
- signed-in own-rank context with highlighted, separate-rank, unranked, and not-available states
- retry-attempt timing and stale-result suppression
- reviewable operational events for temporary failure, stale-result suppression, and unavailable own-rank context
- canonical state-message keys for loaded, empty, and temporary-unavailable states

Congruence refinement was needed:

- `FR-008a` required canonical player-visible wording for loaded, empty, and temporary-unavailable states, but `LeaderboardPanelState` did not yet model an explicit state message key per visible state.

Refinement applied:

- Added `stateMessageKey` to `LeaderboardPanelState` with required values for `loaded`, `empty`, and `temporary_unavailable`.

After refinement, `data-model.md` is congruent with the current FR set in `spec.md`.

### contracts interfaces check

The contract is congruent with the current functional requirements:

- `GET /api/leaderboards/competitive` covers leaderboard read access, qualifier rules, populated and empty responses, temporary failure recovery, and signed-in own-rank context
- role semantics align with read-only public leaderboard visibility and signed-in-only personalization
- quantified retry timing and stale-result suppression semantics are explicit
- canonical state-key behavior is now represented for loaded, empty, and temporary-unavailable states
- access/security semantics align with the spec's read-only scope and `admin` restriction

Congruence refinement was needed:

- The earlier contract wording implied canonical state messaging, but did not explicitly surface that state-key output in response bodies.
- FR traceability annotations lagged newer `FR-002c` and `FR-008a` semantics.

Refinement applied:

- Added `stateMessageKey` to populated, empty, and temporary-failure response bodies.
- Updated FR traceability annotations to explicitly cover `FR-002c` and `FR-008a`.

After refinement, `contracts/competitive-leaderboard-api.md` is congruent with the current FR set in `spec.md`.

Overall validation result: **pass after refinement**. Plan architecture/tech-stack decisions align with constitutional intent, and `data-model.md` plus `contracts/competitive-leaderboard-api.md` are now congruent with the current UC-29 functional requirements in `spec.md`.

## UC-30

### plan.md check

Technical context looks plausible.

Constitution check looks good (retrieved correct use case and acceptance test, uses correct languages/framework split: React frontend + Node.js backend, session-domain runtime practice data, and keeps SQLite/Neo4j ownership boundaries unchanged).

Architecture decisions look plausible. Uses correct languages. Splits source code from tests and keeps frontend/backend boundaries explicit. Security/RBAC, authoritative validation integrity, quality, and traceability gates are present and aligned with constitutional intent.

No constitution violations caught.

### data_model.md check

Includes core UC-30 entities and transitions aligned with most functional requirements: challenge generation attempts (3 automatic retries and 15-second timeout semantics), session-scoped attempt lifecycle, accepted/rejected submission outcomes, chain progression, completion result, and session-end discard behavior.

Data model is congruent for FR-001 through FR-007, FR-009 through FR-017, FR-019, and FR-020 coverage intent (start constraints, immutable rejection state, completion locking behavior support, startup timeout/retry policy, session-only retention, repeated-player rejection, dependency-unavailable rejection).

Congruence gap remains against current `spec.md` FR details:

- FR-008a requires every rejection message to include three explicit components (reason category, immediate corrective next step, and unchanged-progress confirmation), but `ConnectionSubmission` currently models only a generic `outcomeMessage` and does not explicitly model those required structured message fields as normative data constraints.

### contracts interfaces check

Contract covers start, submit, exit, and current-state interfaces, and includes explicit startup-failure handling (3 retries + 15-second timeout), structured rejection categories, repeated-player rejection, dependency-unavailable retry guidance, and post-completion submission rejection behavior.

Contract is congruent for FR-001 through FR-017, FR-019, and FR-020 in externally visible behavior.

Congruence gaps remain against current `spec.md` FR details:

- FR-018 requires in-progress display to include Start Player, End Player, current player, accepted chain sequence, and current step count. `GET /api/practice/single-player/{practiceAttemptId}` satisfies this, but startup success response does not explicitly include `currentPlayer`, leaving an avoidable ambiguity at attempt initialization.
- FR traceability annotations in contract currently stop at FR-017 and do not explicitly map FR-018 through FR-020, even though endpoint semantics largely cover FR-019/FR-020; this is a traceability congruence gap relative to current FR set completeness expectations.

Overall validation result: **did not pass yet**. The branch is close, but not fully congruent with all current FR details in `spec.md`. Rerun/refine plan generation so `data-model.md` and `contracts/single-player-practice-api.md` explicitly encode FR-008a structured rejection-message fields and close FR-018/traceability ambiguities (including explicit FR-018..FR-020 mapping).

### UC-30 rerun/refinement

Status: **pass after refinement**

Gap closure check:

- FR-008a structured rejection-message requirements are now explicitly encoded in `data-model.md` as normative fields/constraints (`reasonCategory`, `nextStepCode`, `progressUnchanged=true`) within `ConnectionSubmission`.
- Startup success contract now explicitly includes `currentPlayer` initialized to `startPlayer`, removing FR-018 initialization ambiguity.
- Contract FR traceability annotations now explicitly map FR-018, FR-019, and FR-020 with direct interface coverage statements.
- Submission-time dependency-unavailable handling remains explicit and congruent in both model and contract, including required retry guidance and unchanged-progress confirmation semantics.

Conclusion: previously reported UC-30 congruence gaps are fixed; plan/design artifacts are now congruent with the current FR set.

## UC-31

### plan.md check

Technical context looks plausible.

Constitution check looks good (retrieved correct use case and acceptance tests, uses correct languages/framework split: React frontend + Node.js backend, session-domain runtime data for completed-attempt reads, and keeps SQLite/Neo4j ownership boundaries unchanged).

Architecture decisions look plausible. Uses correct languages. Splits source code from tests and keeps frontend/backend boundaries explicit. Security/RBAC, real-time integrity, quality, and traceability gates are present and aligned with constitutional intent.

No constitution violations caught.

### data_model.md check

Includes core UC-31 entities and transitions aligned with most functional requirements: authoritative completed attempt, derived step count (`>=1`), unavailable-state modeling (`invalid/incomplete/missing/timeout`), bounded retry lifecycle (`<=1000 ms`), and read-only repeated-view behavior.

Data model is congruent for FR-001 through FR-014 coverage intent (request/read flow, correctness, immediate availability target, bounded retry timeout behavior, and positive-only step-count constraints).

Congruence gap remains against current `spec.md` FR details:

- FR-015 requires rapid repeated requests to preserve internal consistency for both available and unavailable paths under the same conditions; `data-model.md` encodes repeated stable `stepCount` for available outcomes but does not explicitly model same-reason stability/non-degradation guarantees for repeated unavailable outcomes.

### contracts interfaces check

Contract covers the solution-details read interface, ownership scope, bounded retry behavior, unavailable-state response classes, and read-only guarantees.

Contract is congruent for FR-001 through FR-014 in externally visible behavior (request, labeled available response, invalid/incomplete/missing/timeout unavailable responses, 500 ms target wording, 1-second retry cap, and positive integer step count for available responses).

Congruence gaps remain against current `spec.md` FR details:

- FR-015 rapid repeated-request consistency semantics are only partially explicit: contract guarantees identical repeated counts for unchanged available outcomes, but does not explicitly guarantee consistent unavailable-reason semantics/non-degradation behavior for repeated requests under identical conditions.
- FR traceability annotations currently stop at FR-013 and do not explicitly map FR-014 and FR-015, creating a traceability congruence gap relative to the current FR set.

Overall validation result: **did not pass yet**. The branch is close, but not fully congruent with all current FR details in `spec.md`. Rerun/refine plan generation so `data-model.md` and `contracts/solution-step-details-api.md` explicitly encode FR-015 repeated-unavailable consistency semantics and close FR-014/FR-015 traceability coverage.

### UC-31 rerun/refinement

Status: **pass after refinement**

Gap closure check:

- FR-015 repeated-request consistency semantics are now explicit in `data-model.md` for both available and unavailable outcomes under identical unchanged conditions.
- `data-model.md` now models unavailable-path stability/non-degradation explicitly via `unavailableReasonCode`, `guidanceClass`, and repeated-read validation constraints.
- `contracts/solution-step-details-api.md` now explicitly guarantees repeated unavailable-reason consistency/non-degradation for identical unchanged conditions.
- Contract FR traceability annotations now explicitly include FR-014 and FR-015.

Conclusion: previously reported UC-31 congruence gaps are fixed; plan/design artifacts are now congruent with the current FR set.

### UC-31 implementation validation

Status: **pass**

Implementation note:

- UC-31 is implemented through the existing single-player practice completion/state surfaces rather than a separate dedicated `/solution-details` endpoint. The equivalent read behavior is exposed by `GET /api/practice/single-player/:practiceAttemptId` and by the completed response from `POST /api/practice/single-player/:practiceAttemptId/submissions`.

Implementation evidence recorded on 2026-03-29:

- Focused backend UC-31 verification passed at `2026-03-29 15:31:08 MDT` via `node --test tests/contract/uc31_*.test.js tests/integration/uc31_*.test.js` with 10 test files passed and 0 failed.
- Focused frontend practice verification passed via `npm run test -w frontend -- src/components/practice/CompletionResultPanel/CompletionResultPanel.test.tsx src/services/practice/singlePlayerPracticeClient.test.ts src/pages/practice/SinglePlayerPracticePage.test.tsx` with 3 test files passed and 32 tests passed.
- Full workspace coverage passed via `npm run test:coverage`; both backend and frontend reported 100% statements, branches, functions, and lines.
- Full repository pre-push validation passed at `2026-03-29 15:42:58 MDT` via `npm run prepush` with exit code 0.
- `specs/031-view-solution-steps/tasks.md` is fully checked off and aligned to the implemented equivalent surface, and supporting usability evidence is captured in `validations/uc31-usability.md`.

## UC-32

### plan.md check

Technical context looks plausible.

Constitution check looks good (retrieved correct use case and acceptance test, uses correct languages/framework split: React frontend + Node.js backend, session-domain runtime state for active challenge and submission outcomes, SQLite identity/profile ownership unchanged, Neo4j gameplay graph ownership unchanged).

Architecture decisions look plausible. Uses correct languages. Splits source code from tests and keeps frontend/backend boundaries explicit. Security/RBAC, real-time integrity, quality, and traceability gates are present and aligned with constitutional intent.

No constitution violations caught.

### data_model.md check

Includes core UC-32 entities aligned with most functional requirements: `SoloChallengeSession` with rule-profile binding and chain progression, `ValidationRuleProfile` with profile-specific teammate eligibility policies, `StepDraftSubmission` with recognized-player-only gating, `StepSubmissionAttempt` with distinct outcome types and latency tracking, `TeammateValidationRecord` with 2-second retry-window policy, and `ChallengeFeedbackEvent` for user-visible feedback.

Data model is congruent for FR-001 through FR-014 and FR-017 baseline behavior (submission gating, profile-aware validation, non-mutating rejection/cancel, clear feedback, feedback-latency tracking, and profile visibility).

Congruence gaps remain against current `spec.md` FR details:

- FR-015 and FR-015a define explicit 2-second retry-window boundary semantics and outcome precedence (results arriving at or before 2-second boundary determine the outcome; results after the boundary do not override finalized `temporary_unavailable`). The data model defines `retryDurationMs <= 2000` and a `temporary_unavailable` outcome state, but does not explicitly encode the boundary-precedence rule as a normative state-transition constraint (i.e., "if feedback already shown for temporary_unavailable at 1950ms, a positive validation result arriving at 2100ms must not change the state").

- The terminology section in spec.md explicitly clarifies "active challenge rule profile" (not "active match rule profile") and documents the precedence rule for per-challenge profiles versus UC/AT baseline wording. The data model uses `ruleProfileId` and `ValidationRuleProfile`, but does not explicitly document or encode the terminology normalization and rule-precedence rule as a modeled policy constraint.

### contracts interfaces check

Contract covers challenge-state retrieval, step submission, and cancellation operations, with role-specific success responses, outcome-specific failure responses, and feedback-latency observable fields.

Contract is congruent for FR-001/FR-001a recognized-player gating (via request policy rules), FR-002/FR-002a/FR-003 profile-aware acceptance semantics, FR-004 chain progression on accepted outcomes, FR-005/FR-006/FR-007 rejection and unchanged-state guarantees with corrective messaging, FR-008 consecutive independent submissions, FR-009/FR-010 cancellation semantics, FR-011 authoritative outcome matching, FR-012 clear feedback payloads, FR-013 unrecognized-player rejection, FR-014 feedback-latency measurement, FR-015/FR-016 temporary-unavailable retry and manual resubmission, and FR-017 rule-profile visibility.

Congruence gaps remain against current `spec.md` FR details:

- FR-015a boundary-precedence rule (outcomes arriving after 2-second window do not override finalized `temporary_unavailable`) is not explicitly stated in contract behavioral guarantees or policy rules. The contract defines `retryWindowMs = 2000` but does not explicitly guarantee that a late-arriving positive validation result will not change an already-finalized temporary_unavailable outcome.

- Terminology for "active challenge rule profile" is not consistently enforced in contract payloads or policy annotations. The contract uses `activeRuleProfile` in the challenge-state response, which is correct, but the FR Traceability Annotations section does not explicitly cross-reference the terminology normalization and rule-precedence clarifications from spec.md §Terminology.

Overall validation result: **Did not pass yet**. The branch is close, but not fully congruent with FR-015a and terminology clarifications in `spec.md`. Rerun/refine plan generation so `data-model.md` explicitly encodes FR-015a boundary-precedence rule as a normative state-transition constraint, and `contracts/step-validation-api.md` explicitly guarantees FR-015a behavior and includes terminology clarification cross-references in policy rules and traceability annotations.

### UC-32 rerun/refinement

Status: **pass after refinement**

Gap closure check:

- FR-015a boundary-precedence semantics are now explicit in `data-model.md` as normative validation/state-transition constraints via `retryWindowMs = 2000`, `retryWindowClosedAt`, explicit at-or-before boundary outcome determination, and explicit prohibition of late-result override after finalized `temporary_unavailable`.
- Submission lifecycle now explicitly encodes the non-mutating late-arrival boundary case (`resolved(temporary_unavailable)` remains unchanged on post-boundary result arrival).
- Contract policy rules now explicitly define retry-window boundary semantics and state that results after the 2-second boundary cannot override finalized `temporary_unavailable`.
- Contract behavioral guarantees now explicitly enforce that a finalized `temporary_unavailable` outcome is terminal with respect to late authoritative results.
- Contract policy + traceability annotations now explicitly use canonical **active challenge rule profile** terminology and cross-reference spec terminology/rule-precedence clarifications.

Conclusion: previously reported UC-32 congruence gaps are fixed; plan/design artifacts are now congruent with FR-015a boundary precedence and terminology/rule-precedence requirements in `spec.md`.

### UC-32 implementation validation

Status: **implementation validated for the existing practice flow**

Implementation evidence recorded on 2026-03-29:

- Added UC-32-focused backend contract coverage for active challenge state, accepted submissions, invalid recognized submissions, and unrecognized-player submissions.
- Added UC-32-focused backend contract coverage for dependency-unavailable retry-window boundary semantics, including before-boundary recovery and finalized post-boundary temporary-unavailable behavior.
- Added UC-32-focused backend integration coverage for consecutive valid progression and invalid-then-valid unchanged-state behavior, including non-owner/admin denial checks.
- The existing single-player practice submission flow now retries teammate-validation outages for up to 2 seconds and finalizes the dependency-unavailable outcome at the retry boundary without mutating chain state.
- Focused backend UC-32 slice passes via `node --test backend/tests/contract/uc32-*.test.js backend/tests/integration/uc32-*.test.js` with 7 tests passed and 0 failed.
- Repository quality gate passes via `npm run prepush`, including build, lint, backend coverage, and frontend coverage.
- Repository coverage remains at 100% statements, branches, functions, and lines in both workspaces during the successful `npm run prepush` run.

Implementation note:

- The generated UC-32 task plan names a standalone solo-challenge module layout, but the shipped implementation lives in the existing single-player practice stack under `backend/src/practice/` and `frontend/src/pages/practice/`. The new tests validate that current architecture rather than introducing duplicate feature surfaces.

## UC-33

### plan.md check

Technical context looks plausible.

Constitution check looks good (retrieved correct use case and acceptance test, uses correct languages/framework split: React frontend + Node.js backend, completed-attempt retrieval/session validation flow, and keeps SQLite identity/profile ownership and Neo4j gameplay graph/path ownership unchanged).

Architecture decisions look plausible. Uses correct languages. Splits source code from tests and keeps frontend/backend boundaries explicit. Security/RBAC, real-time integrity (authoritative read-only result view), quality, and traceability gates are present and aligned with constitutional intent.

No constitution violations caught.

### data_model.md check

Includes core UC-33 entities and transitions aligned with most functional requirements: owned completed attempt eligibility, authoritative ordered full path, per-step teammate context, request lifecycle (`requested/displayed/canceled/unavailable_invalid_or_incomplete/temporary_unavailable`), and read-only/non-mutating behavior.

Data model is congruent for FR-001 through FR-004, FR-005a, FR-006 through FR-012, and FR-014 baseline behavior (owned-attempt retrieval, exact ordering and endpoints, per-step context, repeated-view consistency, unavailable/cancel semantics, and distinct temporary-unavailable state).

Congruence gaps remain against current `spec.md` FR details:

- FR-005b requires explicit readability semantics that include both step-order indicators and preserved full-sequence visibility; `data-model.md` encodes `sequenceIndex` continuity but does not explicitly model full-sequence-visibility constraints as normative display-policy state.
- FR-014a defines temporary reason as recoverable retrieval interruption for an otherwise eligible attempt; `data-model.md` distinguishes temporary failures but does not explicitly encode recoverability/eligibility conditions as normative validation fields or policy constraints.

### contracts interfaces check

Contract covers full-path retrieval, invalid/incomplete unavailable response, temporary-unavailable response with manual retry guidance, and close/cancel behavior.

Contract is congruent for FR-001 through FR-004, FR-005a, FR-006 through FR-013, and FR-014 baseline externally visible behavior (owned access, exact ordered path with endpoints, per-step context, no partial misleading results, distinct temporary-unavailable response, and non-mutating close semantics).

Congruence gaps remain against current `spec.md` FR details:

- FR-005b is only partially explicit in contract semantics: sequence ordering is exposed, but explicit requirement-level guarantee for preserved full-sequence visibility is not clearly specified in behavioral guarantees.
- FR-014a recoverable temporary-failure semantics are only partially explicit: contract distinguishes `temporary_unavailable` but does not explicitly guarantee that this state applies only when attempt validity is unchanged and later retry can succeed.

Overall validation result: **did not pass yet**. The branch is close, but not fully congruent with all current FR details in `spec.md`. Rerun/refine plan generation so `data-model.md` and `contracts/full-connection-path-api.md` explicitly encode FR-005b full-sequence-visibility semantics and FR-014a recoverable temporary-failure eligibility semantics.

### UC-33 rerun/refinement

Status: **pass after refinement**

Gap closure check:

- FR-005b full-sequence-visibility semantics are now explicitly modeled in `data-model.md` via `FullConnectionPath.fullSequenceVisible` and `orderIndicatorMode` plus validation rules requiring explicit step-order indicators and preserved full-sequence visibility for baseline full-path view.
- FR-005b contract semantics are now explicit in `contracts/full-connection-path-api.md` through response fields (`fullSequenceVisible`, `orderIndicatorMode`) and behavioral guarantees that baseline full-path responses preserve full-sequence visibility with explicit order indicators.
- FR-014a recoverable temporary-failure eligibility semantics are now explicitly modeled in `data-model.md` via `PathViewRequest.attemptEligibilityUnchanged`, `retryEligible`, and `interruptionRecoverable` with normative validation constraints for `temporary_unavailable` classification.
- FR-014a contract semantics are now explicit in `contracts/full-connection-path-api.md` through required `503` payload fields (`attemptEligibilityUnchanged`, `retryEligible`, `interruptionRecoverable`) and behavioral guarantees that `temporary_unavailable` applies only when interruption is recoverable and attempt eligibility remains unchanged.
- `quickstart.md` now includes explicit verification flows for FR-005b and FR-014a semantics, and `plan.md` Phase 1 design notes explicitly call out these congruence requirements.

Conclusion: previously reported UC-33 congruence gaps are fixed; `plan.md`, `research.md`, `data-model.md`, `contracts/full-connection-path-api.md`, and `quickstart.md` are now congruent with FR-005b and FR-014a details in `spec.md`.

## UC-34

### plan.md check

Technical context looks plausible.

Constitution check looks good (retrieved correct use case and acceptance test references, uses correct language/framework split: React frontend + Node.js backend, and preserves SQLite/Neo4j ownership boundaries).

Architecture decisions look plausible. Uses correct languages. Splits source code from tests and keeps frontend/backend boundaries explicit. Security/RBAC, read-only integrity, quality, and traceability gates are present and aligned with constitutional intent.

No constitution violations caught.

### data_model.md check

Includes core UC-34 entities and lifecycle state aligned with most functional requirements: completed-game ownership scope, optimal-path structure with ordered steps, minimum-step validity constraints, unavailable vs temporary-unavailable outcomes, retry-eligible temporary failures, and non-mutating cancel behavior.

Data model is congruent for FR-001, FR-001a, FR-002 through FR-014 baseline behavior (owned completed-game request flow, minimum-length teammate-valid path constraints, unavailable handling, temporary-unavailable retry eligibility, and cancel/close non-mutation semantics).

Congruence gaps remain against current `spec.md` FR details:

- FR-001c requires explicit non-disclosure semantics for ownership-denied requests (no optimal-path content or path metadata). `data-model.md` does not explicitly model ownership-denied outcome constraints as normative data/policy fields.
- FR-015 defines a quantified SLO (>=95% within 1 second under normal operation), but `data-model.md` tracks per-request latency only and does not explicitly encode the percentile/window policy as modeled validation or observability constraints.

### contracts interfaces check

Contract covers retrieval, unavailable and temporary-unavailable responses, and close/cancel operation, with strong baseline semantics for minimum-step validity, tie handling, no-partial-output on unavailable, manual retry guidance for temporary interruptions, and non-mutating close behavior.

Contract is congruent for FR-001, FR-001a, FR-002 through FR-015 baseline externally visible behavior.

Congruence gaps remain against current `spec.md` FR details:

- FR-001c is only partially explicit. The contract states access-denied behavior for non-owned requests, but does not define a concrete access-denied response schema/guarantee that path metadata fields are omitted in that response class.
- FR traceability annotations omit explicit mapping for FR-001c even though the requirement is distinct and security-critical.

Overall validation result: **did not pass yet**. The branch is close, but not fully congruent with all current FR details in `spec.md`. Rerun/refine plan generation so `data-model.md` and `contracts/optimal-solution-api.md` explicitly encode FR-001c non-disclosure semantics and add explicit modeled/contractual representation of FR-015 policy-level measurement semantics.

Suggested rerun/refinement focus:

- Add explicit ownership-denied outcome model + contract response schema that guarantees no path content/metadata leakage.
- Add explicit FR-001c traceability mapping in contract annotations.
- Add explicit policy modeling for FR-015 aggregate conformance semantics (normal-operation scope + percentile threshold evaluation model), not only per-request latency capture.

### UC-34 rerun/refinement

Status: **pass after refinement**

Gap closure check:

- FR-001c non-disclosure semantics are now explicitly modeled in `data-model.md` via `OptimalSolutionRequest.requestState = ownership_denied`, explicit disclosure flags (`pathContentDisclosed`, `pathMetadataDisclosed`), `OwnershipDeniedOutcome` entity, and normative validation rules forbidding path content/metadata fields in denied outcomes.
- FR-001c contract semantics are now explicit in `contracts/optimal-solution-api.md` through a dedicated `403 Forbidden` ownership-denied response schema and behavioral guarantees that denial responses omit `optimalPath`, `minimumStepCount`, `startPlayer`, `endPlayer`, `solutionId`, and equivalent path metadata.
- Contract traceability now explicitly maps FR-001c in FR Traceability Annotations.
- FR-015 policy-level semantics are now explicitly modeled in `data-model.md` via `OptimalSolutionSLOPolicy` and `OptimalSolutionSLOWindowResult`, including normal-operation scope, `<=1000 ms` threshold, `>=95%` percentile target, and minimum rolling window size of 300 in-scope requests.
- FR-015 contractual policy semantics are now explicit in `contracts/optimal-solution-api.md` under `FR-015 Conformance Policy Semantics`, including in-scope request definition, normal-operation exclusions, and rolling-window conformance rule.
- `plan.md`, `research.md`, and `quickstart.md` were updated to align planning decisions and validation flow with FR-001c non-disclosure and FR-015 aggregate conformance semantics.

Conclusion: previously reported UC-34 congruence gaps are fixed; `plan.md`, `research.md`, `data-model.md`, `contracts/optimal-solution-api.md`, and `quickstart.md` are now congruent with current FR-001c and FR-015 details in `spec.md`.

## UC-35

### plan.md check

Technical context looks plausible.

Constitution check is aligned with the intended stack and architecture: the plan uses the required React frontend + Node.js backend split, keeps SQLite ownership unchanged for identity/social/leaderboard data, keeps Neo4j ownership unchanged for NHL graph gameplay validation, and treats match validation state as session-domain runtime data.

Architecture refinement was needed before pass:

- The original source-structure example did not make the constitution’s frontend per-component subfolder rule concrete enough. `plan.md` was refined to show a gameplay component folder that includes component code, tests, and Storybook files, and the structure decision now explicitly restates MVC separation across backend `api`, `services`, and `models`.

After refinement, the architectural decisions and tech stack match constitutional intent:

- frontend/backend remain in separate top-level folders
- MVC separation is explicit
- RBAC roles (`registered_user`, `guest_user`, `admin`) are preserved
- server-authoritative real-time validation remains explicit
- documentation/testing gates remain aligned with the constitution

No constitution violations remain for UC-35.

### data_model.md check

`data-model.md` is congruent with the current functional requirements in `spec.md`:

- `ConnectionSubmission`, `ValidationOutcome`, and `MatchProgressSnapshot` align with FR-003, FR-005, FR-011a, and FR-012 for authoritative acceptance/rejection/unavailable state handling.
- `CanonicalPlayerResolution` aligns with FR-007, FR-007a, FR-008, FR-009, and FR-009a for ambiguity resolution and blocking behavior.
- `TeammateEvidenceCandidate` and `ValidationEvidenceReference` align with FR-001a, FR-001b, FR-002, FR-002a, FR-002b, FR-004, FR-004a, and FR-005a for evidence retrieval, qualifying overlap, exclusion boundaries, and evidence-reference detail.
- `ValidationUnavailableRecord` aligns with FR-010, FR-010a, FR-011, and FR-011b for fail-closed temporary-unavailable behavior and resubmission-after-recovery semantics.

No data-model anomalies remain that conflict with the UC-35 functional requirements.

### contracts interfaces check

`contracts/real-game-validation-api.md` is congruent with the current functional requirements:

- submit interface covers accepted, no-evidence rejection, ambiguous-identity block, and temporary-unavailable outcomes in line with FR-001 through FR-012
- accepted response includes required evidence-reference detail for FR-004 and FR-004a
- evidence-review interface matches FR-004b participant/admin visibility boundaries
- real-time validation-result event matches CR-004a by making authoritative outcome delivery to active match participants explicit
- unavailable response now matches FR-011b by stating the player may resubmit after recovery, without implying a retry-status or retry-window interface the spec does not require

One contract refinement was applied before pass:

- The ambiguous-identity response previously exposed optional `candidatePlayerIds`, which the spec did not require. That disclosure was removed to keep the contract strictly within the current requirement set.

No contract anomalies remain after refinement.

Overall validation result: **pass after refinement**.

Conclusion: UC-35 `plan.md` now matches the constitution’s architectural intent, and `data-model.md` plus `contracts/real-game-validation-api.md` are congruent with the current functional requirements in `spec.md`.

## UC-36

### plan.md check

Technical context looks plausible.

Constitution check is aligned with the intended stack and architecture: the plan uses the required React frontend + Node.js backend split, keeps SQLite ownership unchanged for identity/profile/social/leaderboard data, keeps Neo4j ownership unchanged for NHL graph and teammate-evidence metadata, and treats metadata display state as session-domain or match-domain gameplay data.

Architecture refinement was needed before pass:

- The original structure decision implied service-layer ownership but did not restate MVC separation explicitly enough. `plan.md` was refined to state that backend API/controller responsibilities live in `api`, business logic in `services`/`validation`, and data shapes in `models`.

After refinement, the architectural decisions and tech stack match constitutional intent:

- frontend/backend remain in separate top-level folders
- MVC separation is explicit
- RBAC roles (`registered_user`, `guest_user`, `admin`) are preserved
- live metadata, reconnect/resync playback, and history replay remain server-authoritative
- frontend per-component folder expectations with tests and Storybook are explicit
- documentation/testing gates remain aligned with the constitution

No constitution violations remain for UC-36.

### data_model.md check

`data-model.md` is congruent with the current functional requirements in `spec.md`:

- `AcceptedConnectionMetadataSnapshot` aligns with FR-003, FR-003a, FR-011, and FR-012 for the authoritative stored snapshot used across live display and history replay.
- `AlternateEvidenceContext` aligns with FR-005, FR-005a, FR-006, FR-006a, and FR-007 for primary-context stability, alternate valid-context review, and empty-result handling.
- `MetadataReviewFlag` aligns with FR-008, FR-008a, FR-009, FR-009a, and FR-010 for incomplete-metadata review, missing-field identification, transparency behavior, and no-fabrication rules.
- `MatchHistoryMetadataEntry` aligns with FR-004, FR-011, FR-013, and FR-013a for post-match participant review scope and stable snapshot replay.

One data-model refinement was applied before pass:

- The contract exposed `historyRecorded` in the live accepted metadata event, but `LiveAcceptedMetadataResult` did not model that persisted-state guarantee. `data-model.md` was refined to add `historyRecorded` with an explicit validation rule.

No data-model anomalies remain after refinement.

### contracts interfaces check

`contracts/connection-metadata-api.md` is congruent with the current functional requirements:

- live accepted metadata event covers FR-001, FR-002, FR-002a, FR-003, FR-003a, FR-008 through FR-010, and FR-014/FR-014a
- additional-context retrieval covers FR-005 through FR-007 and FR-013/FR-013a, including empty-result behavior when no alternate contexts exist
- historical metadata retrieval covers FR-003, FR-003a, FR-004, FR-011, FR-012, and FR-013/FR-013a
- policy rules now align with snapshot stability, no fabrication, authorized audience boundaries, and history replay semantics
- direct FR traceability annotations make each contract surface mappable back to the spec

No contract anomalies remain for UC-36.

Overall validation result: **pass after refinement**.

Conclusion: UC-36 `plan.md` now matches the constitution’s architectural intent, and `data-model.md` plus `contracts/connection-metadata-api.md` are congruent with the current functional requirements in `spec.md`.

## UC-37

### plan.md check

Technical context looks plausible.

Constitution check is aligned with the intended stack and architecture: the plan uses the required React frontend + Node.js backend split, preserves SQLite ownership for identity/social/leaderboards, keeps Neo4j as the owner of NHL player-graph gameplay data, and keeps graph-maintenance behavior in backend-owned services.

One architectural refinement was needed before pass:

- `plan.md` claimed secrets handling was documented, but the technical context did not explicitly state the constitution-required `.env` or managed secret-store rule. The constraints section was updated to make secret handling for graph credentials, session validation, and operational alerts explicit.

After refinement, the architectural decisions and tech stack match constitutional intent:

- frontend/backend remain in separate top-level folders
- MVC separation is explicit through backend `api`/`services`/`graph`/`jobs` and no unnecessary frontend feature work is introduced
- SQLite/Neo4j ownership boundaries remain consistent with the constitution
- privileged graph-ingestion and recovery operations are RBAC-scoped to approved backend services and `admin`
- server-authoritative validation behavior is preserved during indexing lag and recovery
- testing, traceability, and documentation gates remain aligned with the constitution

No constitution violations remain for UC-37.

### data_model.md check

`data-model.md` is congruent with the current functional requirements in `spec.md`:

- `NormalizedPlayerRecord` and `NormalizedRelationshipEvidenceRecord` align with FR-001a, FR-003a, and FR-004a by defining the required ingestion inputs and evidence fields.
- `CanonicalPlayerRecord` aligns with FR-002, FR-002a, FR-007, and FR-008 for canonical node creation/update and duplicate-identity prevention.
- `TeammateRelationshipRecord` aligns with FR-003, FR-003a, FR-004, FR-005, FR-006, and FR-006b for qualifying same-game relationships, duplicate-evidence consolidation, active-query semantics, and audit-visible inactive relationships.
- `RelationshipUpdateBatch` aligns with FR-009, FR-009a, FR-013, FR-013a, FR-015, and FR-017a for batch status semantics, query-ready timing thresholds, and degraded indexing handling.
- `FailedRelationshipRecord` aligns with FR-010, FR-010a, FR-011, and FR-011a for diagnostics, retry state, and manual-intervention visibility.
- `IndexingLagIncident` aligns with FR-014a, FR-014b, FR-014c, and FR-015a for degraded validation-read mode, lag observability, mixed-readiness query handling, and recovery timing.

No data-model anomalies remain that conflict with the UC-37 functional requirements.

### contracts interfaces check

`contracts/player-relationship-graph-api.md` is congruent with the current functional requirements:

- the batch-submission interface covers FR-001 through FR-009a, including normalized input requirements, qualifying teammate-evidence constraints, stale-relationship reconciliation, conflict isolation, and duplicate-evidence consolidation
- the batch-status interface covers FR-009a, FR-010, FR-010a, FR-013, FR-014, and FR-014b by surfacing lifecycle status, failed-record diagnostics, lag visibility, and validation read mode
- the retry interface covers FR-011 and FR-011a by making retry behavior and unresolved-record visibility explicit
- the validation-safe query interface covers FR-005, FR-006a, FR-006b, FR-012, FR-014a, FR-014c, and FR-015 by restricting results to active relationships from the correct query-ready state and excluding stale or partially indexed data
- role boundaries in the contract remain consistent with CR-003 and the constitution’s RBAC requirements
- contract traceability annotations map the interfaces back to the corresponding FR groups in the spec

No contract anomalies remain for UC-37.

Overall validation result: **pass after refinement**.

Conclusion: UC-37 `plan.md` now matches the constitution’s architectural intent, and `data-model.md` plus `contracts/player-relationship-graph-api.md` are congruent with the current functional requirements in `spec.md`.

## UC-38

### plan.md check

Technical context looks plausible.

Constitution check looks good. The plan uses the constitution-required React frontend + Node.js backend split, keeps SQLite ownership unchanged for identity/social/leaderboard scope, keeps Neo4j ownership unchanged for NHL relationship-validation data, preserves backend ownership for scheduled refresh orchestration and dataset-version routing, and keeps MVC separation explicit.

Architecture decisions were close to constitutional intent, but one structural refinement was needed before pass: the planned source tree still implied nested `frontend/tests` and `backend/tests` directories instead of emphasizing the constitution’s frontend component-folder discipline and the project’s shared top-level contract/integration test ownership.

Refinement applied:

- Removed nested `frontend/tests` and `backend/tests` from the planned source tree.
- Updated the structure decision so shared integration/contract coverage is explicitly owned by top-level `tests/`, while any future frontend work must stay in per-component folders with code, tests, and Storybook files.

After refinement, `plan.md` is aligned with the constitution and the intended project architecture.

### data_model.md check

The data model covers the feature’s core FR set:

- scheduled and manual-recovery refresh initiation semantics
- source cutoff and publication-change tracking
- candidate dataset validation/integrity gating
- published dataset freshness and last-known-good fallback semantics
- active match dataset bindings during overlap
- operator-visible refresh failure alerts

Congruence refinements were needed:

- `data-model.md` still had duplicate `Description` lines for `DailyRefreshRun` and `PublishedDatasetVersion`.
- Traceability references lagged the refined FR set and did not explicitly cover `FR-001a`, `FR-003a`, `FR-007a`, or `FR-014b`.
- `DailyRefreshRun` did not yet model the spec-required distinction between a newly published active dataset and a last-known-good active dataset after the run.

Refinement applied:

- Removed the duplicated description remnants and kept the refined canonical descriptions.
- Expanded traceability references to cover the newer FRs added during clarification and checklist refinement.
- Added `activeDatasetStateAfterRun` to `DailyRefreshRun` with validation rules that distinguish `newly_published` from `last_known_good`.

After refinement, `data-model.md` is congruent with the current FR set in `spec.md`.

### contracts interfaces check

The contract is now congruent with the current functional requirements:

- `Start Daily Refresh Run` covers scheduled cadence, approved manual recovery runs, exact cutoff policy, no-change behavior, and eligible source-change scope.
- `Get Daily Refresh Run Status` covers publication change visibility, failure outcomes, and authoritative post-run dataset state.
- `Get Active Validation Dataset` covers active-match binding preservation, new-match adoption, and authoritative published-dataset-only routing.

Congruence refinements were needed:

- Contract traceability annotations lagged the refined FR set and did not explicitly reference `FR-001a`, `FR-003a`, `FR-006a`, `FR-007a`, or `FR-014b`.
- The status response exposed the post-run active dataset version but did not explicitly expose whether that active dataset was newly published or last-known-good, which the refined spec now requires for operator visibility.

Refinement applied:

- Expanded contract traceability annotations to cover the refined FR set.
- Added `activeDatasetStateAfterRun` to the refresh-run status response schema.

Overall validation result: **pass after refinement**. The architectural decisions and tech stack in `plan.md` now match the constitutional intent, and `data-model.md` plus `contracts/daily-connection-refresh-api.md` are congruent with the current functional requirements in `spec.md`.

## UC-39

### plan.md check

Technical context looks plausible.

Constitution check looks good. The plan uses the constitution-required React frontend + Node.js backend split, keeps SQLite ownership unchanged for identity/profile/social/leaderboard scope, keeps Neo4j ownership unchanged for NHL relationship-validation data, preserves backend ownership for authoritative explanation generation and history retrieval, and keeps MVC separation explicit.

Architecture decisions were largely aligned with constitutional intent on the first pass:

- frontend/backend remain separated at the top level
- explanation generation and supporting-record selection stay backend-owned
- frontend work is scoped to per-component folders with tests and Storybook
- RBAC, real-time integrity, quality, and traceability gates are explicit

No constitution violations were found in `plan.md`.

### data_model.md check

The data model covers the feature’s core FR set:

- accepted explanation snapshot persistence
- supporting evidence and supporting-record review data
- post-validation warning records
- authoritative live accepted-result payload state
- history replay state for accepted explanations

Congruence refinement was needed:

- `LiveAcceptedExplanationResult` did not yet encode the `nextTurnReady` guarantee that appears in the contract and is required by `FR-015`.

Refinement applied:

- Added `nextTurnReady` to `LiveAcceptedExplanationResult` with a validation rule that confirms explanation publication does not block authoritative next-turn progression.

After refinement, `data-model.md` is congruent with the current FR set in `spec.md`.

### contracts interfaces check

The contract is now congruent with the current functional requirements:

- the live accepted-explanation event covers accepted explanation delivery, warning semantics, and next-turn readiness
- the supporting-record retrieval interface covers participant-scoped review of additional supporting records and explicit empty-result behavior
- the history retrieval interface covers replay of the accepted explanation snapshot and warning context

Congruence refinements were needed:

- Contract traceability annotations lagged the refined FR set and did not explicitly reference `FR-001b`, `FR-001c`, `FR-004c`, `FR-008c`, `FR-008d`, `FR-013a`, or `FR-014b`.

Refinement applied:

- Expanded contract support annotations on the live event, supporting-record retrieval, and historical explanation retrieval interfaces to cover the current FR set.

Overall validation result: **pass after refinement**. The architectural decisions and tech stack in `plan.md` match the constitutional intent, and `data-model.md` plus `contracts/connection-explanation-api.md` are congruent with the current functional requirements in `spec.md`.

## UC-40

### plan.md check

Technical context looks plausible.

Constitution check looks good (retrieved correct use case and acceptance test, uses correct languages/framework split: React frontend + Node.js backend, SQLite ownership for identity/profile unchanged, and Neo4j ownership unchanged for gameplay graph).

Architecture decisions look plausible. Uses correct languages. Splits source code from tests and keeps frontend/backend boundaries explicit. Security/RBAC, real-time integrity, quality, and traceability gates are present and aligned with constitutional intent.

No constitution violations caught.

### data_model.md check

Includes authoritative real-time entities and lifecycle state aligned with the FR set: ordered versioned match state, fixed 100 ms batching behavior, reconnect/resync behavior, conflict resolution outcome, outage rejection disposition, stale-version suppression, timer-driven disconnection loss, and operational signal modeling.

Data model is congruent for FR-001 through FR-016 coverage intent, including FR-014 validity constraints and FR-015 stale/out-of-order rejection behavior.

Congruence gap remains: FR-017 has explicit quantified degraded-network thresholds (5-minute degradation interval, resync within 10 seconds in at least 95% of validated sessions), but those quantified thresholds are not explicitly encoded as normative modeled policy values in `data-model.md`.

### contracts interfaces check

Contract covers subscription updates, action submission, outage rejection semantics with retry condition, rejoin/resync behavior, and client version-guard rule.

Contract is congruent for FR-001 through FR-013 and FR-015 in externally visible behavior (ordered updates, batching policy, outage rejection, conflict outcome broadcast, timer-driven rejoin boundary, stale-version rejection).

Congruence gaps remain:

- FR-014 validity criteria are not explicitly enumerated in contract behavioral semantics (turn ownership, timer-state eligibility, session validity, gameplay-rule constraints at receive time).
- FR-016 requires operational signals to be available for post-match review, but contract does not define an explicit retrieval/query interface or explicit externally visible availability semantics for those signals.
- FR-017 quantified degraded-network reliability target is not represented as a contract-level quantified guarantee or interface-observable policy.

Overall validation result: **did not pass yet**. The branch is close, but not fully congruent with all current FR details in `spec.md`. Rerun/refine plan generation so `data-model.md` and `contracts/live-match-sync-api.md` explicitly encode FR-017 quantitative policy values and FR-014/FR-016 contract-level semantics.

### UC-40 rerun/refinement

Status: **pass after refinement**

Gap closure check:

- FR-014 validity criteria are now explicitly enumerated at contract level in `contracts/live-match-sync-api.md` under **Action Validity Semantics (FR-014)** and represented in modeled data via `ActionValidityEvaluation` in `data-model.md`.
- FR-016 operational signals are now explicitly externally available through `GET /api/matches/{matchId}/operational-signals` with post-match review semantics, and are represented as queryable modeled records (`MatchOperationalSignal`).
- FR-017 quantified degraded-network reliability policy values are now explicitly encoded in `data-model.md` (`ReliabilityPolicyProfile`, `MatchReliabilityReview`) and exposed at contract level via `GET /api/matches/{matchId}/reliability-summary` with policy + observed metrics.

Conclusion: previously reported UC-40 congruence gaps are fixed.

## UC-41

### plan.md check

Technical context looks plausible.

Constitution check looks good (retrieved correct use case and acceptance test, uses correct languages/framework split: React frontend + Node.js backend, SQLite ownership unchanged for identity/profile, and Neo4j ownership unchanged for gameplay graph).

Architecture decisions look plausible. Uses correct languages. Splits source code from tests and keeps frontend/backend boundaries explicit. Security/RBAC, real-time integrity, quality, and traceability gates are present and aligned with constitutional intent.

No constitution violations caught.

### data_model.md check

Includes core matchmaking lifecycle entities and transitions aligned with much of the FR set: request intake state (`pending/queued/matched/expired/failed`), FIFO queue semantics with deterministic tie-break, outage availability modes, 5-minute queue expiry, explicit notification entities, and match isolation boundaries.

Data model is congruent for FR-001/FR-001a, FR-002, FR-005/FR-007/FR-007a, FR-008/FR-008a, FR-009, FR-012, and FR-013 coverage intent.

Congruence gaps remain against the current `spec.md` FR set:

- FR-001b terminal-transition duplicate behavior is not explicitly modeled as a normative duplicate-resolution rule.
- FR-004a declared operational envelope (up to 100 simultaneous requests and 100 active matches) is not encoded as explicit modeled policy limits.
- FR-005b and FR-005c quantified threshold/hysteresis policy values (85%/70%, two consecutive 1-minute windows) are not modeled as explicit policy state.
- FR-008b assignment-versus-expiry same-cycle precedence is not represented in state-transition rules.
- FR-010b/FR-010c post-recovery retry-guidance content + 5-minute non-retry closure semantics are not explicitly modeled.
- FR-011a quantified failure-rate constraint (<=1% under normal load excluding planned unavailability) is not modeled as normative reliability policy data.
- FR-014 explicit precedence hierarchy (correctness/fairness over speed; retry rules only for non-terminal requests) is not modeled as policy constraints.

### contracts interfaces check

Contract covers request submission, status polling, explicit retry endpoint after outage recovery, event-stream messaging, and admin operational summary. It is congruent with key baseline behaviors including idempotent active-request handling, FIFO queueing, 5-minute queue expiry feedback intent, explicit outage messaging, and role boundaries.

Congruence gaps remain against current `spec.md` FR details:

- FR-001b terminal-transition duplicate semantics are not explicit at interface/behavioral guarantee level.
- FR-004a declared operational envelope is not represented as contract-level policy/guarantee.
- FR-005b/FR-005c quantified entry/exit threshold policy and anti-oscillation hysteresis are not explicit in contract policy rules.
- FR-008b expiry-versus-assignment boundary precedence is not explicit in contract semantics.
- FR-010b retry-guidance required content (`service restored`, explicit retry action, prior-request eligibility state) is not explicitly constrained in response/event schema.
- FR-010c non-retry-after-recovery timeout closure (5-minute close/expire + fresh request required) is not explicit in interface behavior.
- FR-011a quantified normal-load failure-rate constraint is not represented as contract-level quality guarantee or explicit policy output.
- FR-014 explicit precedence rules across fairness/correctness, speed goals, and recovery retry eligibility are not represented in contract policy semantics.

Overall validation result: **did not pass yet**. The branch is close, but not fully congruent with all current FR details in `spec.md`. Rerun/refine plan generation so `data-model.md` and `contracts/matchmaking-concurrency-api.md` explicitly encode FR-001b, FR-004a, FR-005b, FR-005c, FR-008b, FR-010b, FR-010c, FR-011a, and FR-014 semantics.

### UC-41 rerun/refinement

Status: **pass after refinement**

Gap closure check:

- FR-001b is now explicit in both `data-model.md` (`DuplicateResolutionRecord`, terminal reflection rule) and `contracts/matchmaking-concurrency-api.md` (terminal-transition duplicate response semantics).
- FR-004a declared operational envelope (100 simultaneous requests, 100 active matches) is now explicit in data model policy fields and contract policy-profile response.
- FR-005b/FR-005c quantified threshold and anti-oscillation hysteresis are now explicit in data model policy/state transitions and contract policy rules/profile output.
- FR-008b expiry-versus-assignment boundary precedence is now explicit in data model queue boundary rule and contract policy semantics.
- FR-010b retry-guidance required content (`serviceRestored`, required retry action, prior-request eligibility) is now explicit in notification payload schema.
- FR-010c non-retry-after-recovery timeout closure (5-minute window, close/expire, fresh request required) is now explicit in request state model and contract retry-window-closed behavior.
- FR-011a quantified normal-load failure-rate constraint (<=1%, planned-unavailability excluded) is now explicit in data-model reliability snapshot and contract operational summary outputs.
- FR-014 explicit precedence rules (fairness/correctness over speed, retry only for non-terminal requests) are now explicit in data-model precedence policy and contract policy rules.

Conclusion: previously reported UC-41 congruence gaps are fixed; plan/design artifacts are now congruent with FR-001b, FR-004a, FR-005b, FR-005c, FR-008b, FR-010b, FR-010c, FR-011a, and FR-014.

## UC-42

### plan.md check

Technical context looks plausible.

Constitution check looks good (retrieved correct use case and acceptance test, uses correct languages/framework split: React frontend + Node.js backend, real-time multiplayer transport (WebSocket channel), match-state service, session/token validation utilities, SQLite ownership unchanged for identity/profile, Neo4j ownership unchanged for gameplay graph, turn/timer sync state as session-domain runtime data).

Architecture decisions look plausible. Uses correct languages. Splits source code from tests and keeps frontend/backend boundaries explicit. Real-time integrity, security/RBAC, quality, and traceability gates are present and aligned with constitutional intent.

No constitution violations caught.

### data_model.md check

Includes core synchronization entities aligned with functional requirements: `MatchSynchronizationState` with monotonic `stateVersion`, `SynchronizationUpdateEvent` with `fromVersion`/`toVersion` and event-type separation (turn_changed, timer_updated, resync_snapshot), `ParticipantConnectionSession` with connection-state transitions and 30-second reconnect-window semantics, `ReconnectAttemptRecord` with exponential-backoff tracking, `DesynchronizationIncident` with resolution outcomes and time-to-resync measurement, and `TurnOutcomeDecision` with timer-expiry-driven turn-loss policy.

Data model is congruent for FR-001 through FR-008a, FR-009/FR-009a stale-update rejection via version ordering, FR-008b timer-driven turn-outcome precedence, and FR-011 observability entity modeling.

Congruence gap remains: FR-009b defines "persistent desynchronization" operationally as ">3 seconds without resolution after receiving newer update," but the data model does not explicitly encode this 3-second threshold as a normative policy value in `DesynchronizationIncident` or its validation rules.

### contracts interfaces check

Contract covers turn/timer update events with version metadata (`fromVersion`, `toVersion`), resync-snapshot behavior, connection-state event stream with reconnect-window countdown, turn-outcome determination policy with timer-expiry precedence, and synchronization diagnostics query endpoints.

Contract is congruent for FR-001 live connection establishment (WebSocket subscription implied), FR-002/FR-003 separate turn/timer update events with authoritative semantics, FR-004 immediate UI update within 1 second (measurable via `publishedAt` timestamp), FR-006/FR-006a exponential-backoff reconnect policy with 30-second window, FR-007 resync-snapshot resynchronization, FR-008/FR-008a/FR-008b timer-driven turn-loss policy during disconnect, FR-009/FR-009a stale-update rejection via version ordering, FR-010 per-match isolation via `matchId` scoping, and FR-011 observability via diagnostics endpoints and incident feed.

No major contract congruence gaps found for UC-42 FR details. Contract explicitly models ordering/version safeguards, reconnect policy, timer-driven outcomes, and diagnostics availability.

Overall validation result: **pass**. Plan architecture/tech-stack decisions align with constitutional intent, and `data-model.md` plus `contracts/turn-timer-sync-api.md` are congruent with the current UC-42 functional requirements in `spec.md`.

### UC-42 rerun/refinement

Status: **pass after refinement**

Gap closure check:

- FR-009b persistent-desynchronization threshold is now explicitly encoded in `data-model.md` under `DesynchronizationIncident` as normative policy field `persistentDesyncThresholdMs = 3000`.
- `DesynchronizationIncident` validation rules now explicitly classify incidents as persistent when unresolved duration exceeds the 3000 ms policy threshold after newer authoritative update receipt.
- Contract diagnostics now expose policy visibility through `persistentDesyncThresholdMs = 3000` in `GET /api/matches/{matchId}/sync-diagnostics`, with incident-level timestamp support for threshold evaluation.
- Quickstart validation flow now includes explicit checks for the 3000 ms persistent-desync policy behavior.

Conclusion: previously reported UC-42 congruence gap is fixed; plan/design artifacts are now congruent with FR-009b semantics.

## UC-43

### plan.md check

Technical context looks plausible.

Constitution check looks good (retrieved correct use case and acceptance test, uses correct languages/framework split: JavaScript/Node.js backend + React frontend, session-domain runtime data for authoritative match state with SQLite/Neo4j ownership unchanged).

Architecture decisions look plausible. Uses correct languages. Splits source code from tests and keeps frontend/backend boundaries explicit with real-time broadcast transport. Security/RBAC, real-time integrity, quality, and traceability gates are present and aligned with constitutional intent.

No constitution violations caught.

### data_model.md check

Includes core authoritative-state entities aligned with the FR set: AuthoritativeMatchState with monotonic stateVersion, ClientActionSubmission with fingerprint for replay detection, ActionValidationOutcome with distinct rejection classes (invalid, out_of_turn, suspicious, replay), ReplayProtectionWindow with fixed 100ms policy, SuspiciousActionAuditRecord with severity classification, SuspiciousThresholdPolicy with quantified high-severity criteria (5 within 10 minutes per player/session), and ReconnectResynchronizationSnapshot.

Data model is congruent for FR-001 through FR-010a server-authoritative mutation and rejection semantics, FR-007a/FR-007b/FR-007c/FR-007d/FR-007e replay-protection handling, FR-013/FR-013a suspicious-audit thresholds, FR-011/FR-012 disconnect/reconnect resync, and FR-008 no-partial-update guarantees.

Congruence gap remains: FR-010a explicitly requires "deterministic per-submission validation outcomes so valid actions can commit while invalid actions are rejected without rollback side effects" when valid and invalid submissions arrive close together. The data model defines rejection classes and state transitions, but does not explicitly model concurrent submission arrival ordering semantics or explicit deterministic processing guarantees (e.g., first-arrival-wins, all-valid-wins, or strict ordering rule) that would prevent rollback side effects under simultaneous submission conditions. This aligns with the CHK021 gap identified in the checklist validation.

### contracts interfaces check

Contract covers action submission, authoritative state broadcast stream, reconnect resynchronization, and suspicious-action audit interfaces. It is congruent with key baseline behaviors including 202 Accepted for valid actions, 409/422 Conflict for rejections with stateChanged=false and partialStateApplied=false, distinct rejected\_\* status classes, deterministic rejection feedback, and replay window policy.

Congruence gaps remain:

- FR-010a deterministic concurrent submission processing semantics are not explicitly specified in contract behavioral guarantees or endpoint policies. The contract defines rejection semantics for individual submissions but does not explicitly guarantee deterministic ordering when valid and invalid submissions are processed in rapid succession (e.g., "first-arrival wins" or "all-valid commits, all-invalid rejects in isolation").

- FR-009a rejection feedback completeness is partially satisfied. The contract defines validationStatus and reasonCode in rejection responses, but does not explicitly enumerate required "next action guidance" field in the rejection payload (e.g., "retry allowed", "wait for profile refresh", "action now allowed").

Overall validation result: **did not pass yet**. The branch is close, but not fully congruent with FR-010a and FR-009a details in `spec.md`. Rerun/refine plan generation so `data-model.md` and `contracts/server-authoritative-state-api.md` explicitly:

1. Define deterministic concurrent submission processing semantics for FR-010a (e.g., first-arrival-wins, timestamp-based ordering, or explicit precedence rule).
2. Include explicit "nextActionGuidance" or "suggestedAction" field in rejection response payload for FR-009a completeness.

### UC-43 rerun/refinement (after checklist fix)

After the simultaneous valid/invalid submission edge case (CHK021) is resolved in the specification, rerun plan generation to ensure:

1. Data model explicitly encodes the deterministic ordering/conflict resolution rule for concurrent submissions.
2. Contract explicitly guarantees deterministic per-submission processing outcomes in policy-rules section.
3. Rejection response includes actionable next-action guidance field aligned with FR-009a.

Status: **Not ready to proceed** until specification clarifies CHK021 (concurrent submission ordering) and plan artifacts are refined accordingly.

### UC-43 rerun/refinement

Status: **pass after refinement**

Gap closure check:

- FR-010a deterministic concurrent-submission semantics are now explicitly encoded in `data-model.md` via `ConcurrentSubmissionResolutionPolicy`, including normative ordering rule `server_receive_time_then_ingress_sequence`, tie-break behavior, and per-submission isolation guarantee with no rollback side effects on committed valid actions.
- FR-010a contract-level behavior is now explicit in `contracts/server-authoritative-state-api.md` under policy rules and behavioral guarantees, defining deterministic ordering and explicit per-submission outcome guarantees for near-simultaneous valid/invalid submissions.
- FR-009a rejection feedback completeness is now explicit in `contracts/server-authoritative-state-api.md` by requiring `nextActionGuidance` in rejection response payloads.
- `ActionValidationOutcome` in `data-model.md` now requires `nextActionGuidance`, ensuring modeled congruence between data design and contract payload semantics.

Conclusion: previously reported UC-43 congruence gaps are fixed; plan/design artifacts are now congruent with FR-010a and FR-009a semantics.

## UC-44

### plan.md check

Technical context looks plausible.

Constitution check looks good (retrieved correct use case and acceptance test, uses correct languages/framework split: React frontend + Node.js backend, session-domain runtime validation/turn state, and keeps SQLite/Neo4j ownership boundaries unchanged).

Architecture decisions look plausible. Uses correct languages. Splits source code from tests and keeps frontend/backend boundaries explicit. Security/RBAC, real-time integrity, quality, and traceability gates are present and aligned with constitutional intent.

No constitution violations caught.

### data_model.md check

Includes core UC-44 entities aligned with much of the FR set: submission attempt lifecycle, validation outcome with multi-message failures, timer-state integrity, retry-window tracking, and error-display lifecycle.

Data model is congruent for FR-001 through FR-016 baseline behavior (validation-before-acceptance, reason-specific rejection messaging, no state advance on rejection/cancel, timer-continuation, and temporary-unavailable retry-window modeling).

Congruence gaps remain against current `spec.md` FR details:

- FR-017 replacement semantics for overlapping rejection-message groups are not explicitly modeled as normative lifecycle behavior (group-level replacement + dismissal timer restart).
- FR-018 explicit normalization policy (spaces/case normalization before validation) and guidance-selection rule are not encoded as modeled validation policy state.
- FR-019 exact retry-boundary semantics (auto-retry allowed through 30.000 seconds, manual retry required immediately after) are not represented as explicit inclusive/exclusive policy rule fields.
- FR-020 required operational signals (`rejected reason category`, `timer-integrity outcome`, `retry terminal outcome`) are not explicitly modeled as a dedicated observability entity/output contract.

### contracts interfaces check

Contract covers submission validation outcomes, multi-error rejected responses, timer behavior invariants, validation-unavailable handling, retry-status query, cancellation endpoint, and realtime rejection feedback events.

Contract is congruent for FR-001 through FR-016 baseline externally visible behavior (separate `errors[]` entries, timer unchanged on rejection, auto-retry window, cancellation without validation, corrected resubmission support).

Congruence gaps remain against current `spec.md` FR details:

- FR-017 message-group replacement semantics are not explicit at interface/behavioral guarantee level when a new rejection occurs before previous auto-dismiss.
- FR-018 normalization behavior and guidance-selection expectations are not explicit in request-policy rules or response semantics.
- FR-019 exact 30.000-second retry boundary semantics are not explicit (contract gives 30-second window, but not precise boundary interpretation).
- FR-020 observability outputs are not exposed as explicit interface/query/event guarantees for required operational signals.

Overall validation result: **did not pass yet**. The branch is close, but not fully congruent with all current FR details in `spec.md`. Rerun/refine plan generation so `data-model.md` and `contracts/invalid-player-errors-api.md` explicitly encode FR-017, FR-018, FR-019, and FR-020 semantics.

### UC-44 rerun/refinement

### plan.md check

Technical context aligns with constitutional architecture intent and includes explicit constraints for FR-017..FR-020 semantics (message-group replacement, normalization/guidance policy, exact retry-boundary semantics, and operational observability outputs).

Constitution gates are filled and pass pre-research and post-design.

### data_model.md check

Gap closure is explicit:

- FR-017 is now modeled through group-level lifecycle fields/rules in `ErrorDisplayLifecycle` (`messageGroupId`, replacement behavior, dismissal timer restart).
- FR-018 is now modeled through `InputNormalizationPolicy` and `GuidanceSelectionPolicy` entities plus validation rules tying guidance class to rejection reason.
- FR-019 is now modeled through explicit inclusive/exclusive boundary fields in `ValidationRetryWindow` (`boundaryInclusiveMs=30000`, manual retry when elapsed ms `>30000`).
- FR-020 is now modeled through dedicated `ObservabilitySignalRecord` entity and required signal emission rules.

No remaining data-model congruence gaps found for FR-017..FR-020.

### contracts interfaces check

Gap closure is explicit:

- FR-017 now appears in rejected-response semantics (`messageGroupId`, replacement flags, timer restart semantics) and policy rules.
- FR-018 now appears in request policy and response semantics (`nextStepClass` guidance classification plus normalization rules).
- FR-019 now appears with exact boundary semantics (`<=30000` auto-retry, `>30000` manual retry required) and boundary fields in unavailable + retry-status responses.
- FR-020 now appears as explicit interface availability via `GET /api/matches/{matchId}/submissions/{submissionId}/operational-signals` and signal payload guarantees.

No remaining contract congruence gaps found for FR-017..FR-020.

Overall validation result: **pass after refinement**.

## UC-45

### plan.md check

Technical context looks plausible.

Constitution check looks good (retrieved correct use case and acceptance test, uses correct languages/framework split: React frontend + Node.js backend, session-domain runtime data for duplicate/submission state, and keeps SQLite/Neo4j ownership boundaries unchanged).

Architecture decisions look plausible. Uses correct languages. Splits source code from tests and keeps frontend/backend boundaries explicit. Security/RBAC, real-time integrity, quality, and traceability gates are present and aligned with constitutional intent.

No constitution violations caught.

### data_model.md check

Includes core UC-45 entities aligned with most functional requirements: session-scoped submission lifecycle (`pending/accepted/rejected_duplicate/rejected_unavailable/canceled`), match-wide canonical used-player set, conflict-resolution record, and progress snapshot preservation semantics.

Data model is congruent for FR-001..FR-014 baseline behavior (duplicate detection, fail-closed unavailable handling, cancellation behavior, state-preservation guarantees, canonical identity matching, and shared multiplayer duplicate pool).

Congruence gaps remain against current `spec.md` FR details:

- FR-015 deterministic tie-break semantics are not explicitly modeled (earliest server acceptance timestamp, then lexicographic `submissionId` tie-break at equal timestamp granularity).
- FR-016 temporary-unavailable guidance content requirements are not fully modeled as structured requirement outputs (reason + immediate next step + unchanged-state expectation).
- D-001/D-002/D-003 dependency semantics are only implicit in model transitions and not represented as explicit verifiable dependency-policy entities/constraints.

### contracts interfaces check

Contract covers submit/cancel interfaces and realtime feedback semantics, and is congruent with key baseline behaviors: canonical identity checks, match-wide duplicate scope, duplicate and unavailable rejection outcomes, cancellation without state mutation, and conflict handling at a high level.

Congruence gaps remain against current `spec.md` FR details:

- FR-015 deterministic conflict semantics are underspecified in contract policy rules (it states `first accepted wins` but does not encode explicit timestamp precedence and `submissionId` tie-break behavior).
- FR-016 temporary-unavailable messaging requirements are only partially explicit (`message` + `manual_retry_allowed`) and do not guarantee all required guidance components in one response contract (reason, immediate retry step, unchanged-state expectation).
- D-001/D-002/D-003 dependency guarantees and fallback trigger conditions are not explicit at contract policy level.
- FR-to-validation traceability added in spec is stronger than contract-level traceability annotations; major FR policy guarantees are not explicitly mapped in contract sections.

Overall validation result: **did not pass yet**. The branch is close, but not fully congruent with all current FR/dependency details in `spec.md`. Rerun/refine plan generation so `data-model.md` and `contracts/duplicate-player-submission-api.md` explicitly encode FR-015, FR-016, and D-001..D-003 semantics.

Suggested rerun/refinement focus:

- Encode FR-015 deterministic conflict precedence as normative model + contract policy (timestamp precedence and lexicographic `submissionId` tie-break).
- Encode FR-016 temporary-unavailable guidance payload guarantees as structured required semantics.
- Promote D-001..D-003 dependency/fallback rules from implicit assumptions to explicit modeled/contractual constraints.

### UC-45 rerun/refinement

Status: **pass after refinement**

Gap closure check:

- FR-015 deterministic precedence is now explicitly encoded in `data-model.md` via `ConflictPrecedencePolicy` validation rules (primary `serverAcceptedAt`, secondary lexicographic `submissionId`) and in `contracts/duplicate-player-submission-api.md` request policy + duplicate-rejection metadata.
- FR-016 temporary-unavailable guidance is now explicitly encoded as structured required semantics in `data-model.md` (`UnavailableGuidancePayload`) and in contract `503` response (`guidance.reason*`, `guidance.nextStep*`, `guidance.stateExpectation*`).
- D-001/D-002/D-003 are now promoted from implicit assumptions to explicit modeled and contractual policy constraints via `DependencyPolicy` and `DependencyEvaluationRecord` entities plus contract-level dependency policy guarantees and dependency-evaluation query endpoint.
- Contract-level traceability is now explicit via `## FR Traceability Annotations`, aligning major FR policy guarantees with contract sections.

Conclusion: previously reported UC-45 congruence gaps are fixed; `plan.md`, `data-model.md`, and `contracts/duplicate-player-submission-api.md` are now congruent with FR-015, FR-016, and D-001..D-003 semantics in `spec.md`.

## UC-46

### plan.md check

Technical context looks plausible.

Constitution check looks good (retrieved correct use case and acceptance test, uses correct languages/framework split: React frontend + Node.js backend, session-domain runtime lifecycle state for disconnect/reconnect/timeout handling, and keeps SQLite/Neo4j ownership boundaries unchanged).

Architecture decisions look plausible. Uses correct languages. Splits source code from tests and keeps frontend/backend boundaries explicit. Security/RBAC, real-time integrity, quality, and traceability gates are present and aligned with constitutional intent.

No constitution violations caught.

### data_model.md check

Includes core UC-46 lifecycle entities aligned with most functional requirements: `MatchSession`, `PlayerParticipationState`, `ReconnectAttempt`, `ResyncSnapshot`, `TimeoutOutcomeRecord`, and `ConnectionStatusNotification`.

Data model is congruent for FR-001 through FR-006 and FR-008 through FR-015 baseline behavior (disconnect/unresponsive handling, reconnect identity validation, resync-before-action-eligibility, timer-driven timeout outcomes including both-disconnected precedence, and opponent status identity/state signaling).

Congruence gap remains against current `spec.md` FR details:

- FR-007 requires final match result delivery to remaining players within 2 seconds after timeout resolution finalization, but `data-model.md` does not explicitly encode this 2-second delivery policy as normative modeled timing constraints/validation semantics.

### contracts interfaces check

Contract covers connection status events, reconnect endpoint semantics (including identity mismatch rejection), resync snapshot event, timeout outcome event, and diagnostics summary.

Contract is congruent for FR-001 through FR-006 and FR-008 through FR-015 externally visible behavior (disconnect/reconnect status messaging with subject identity, reconnect gating, resync publication, timeout outcome reasoning, fallback compatibility, and identity-safe reconnect rejection).

Congruence gap remains against current `spec.md` FR details:

- FR-007 quantified timing is not explicit in contract behavioral guarantees. The timeout outcome event is defined, but there is no explicit contract-level guarantee that final result delivery reaches remaining players within 2 seconds after timeout resolution finalization.

Overall validation result: **did not pass yet**. The branch is close, but not fully congruent with all current FR details in `spec.md`. Rerun/refine plan generation so `data-model.md` and `contracts/disconnect-handling-api.md` explicitly encode FR-007’s 2-second final-result delivery semantics.

Suggested rerun/refinement focus:

- Add normative modeled timing policy for timeout-result dissemination (FR-007) in `data-model.md`.
- Add explicit contract behavioral guarantee and observable timing semantics for timeout-result delivery within 2 seconds in `contracts/disconnect-handling-api.md`.

### UC-46 rerun/refinement

Status: **pass after refinement**

Gap closure check:

- FR-007 2-second timeout-result dissemination policy is now explicitly modeled in `data-model.md` via `TimeoutResultDeliveryRecord` with normative validation rule `deliveryLatencyMs <= 2000` per remaining participant.
- `TimeoutOutcomeRecord` now includes `resolutionFinalizedAt`, enabling explicit timing anchor semantics for dissemination validation.
- Contract-level FR-007 timing guarantee is now explicit in `contracts/disconnect-handling-api.md` behavioral guarantees: final result delivery to each remaining player MUST occur within 2000 ms of `resolutionFinalizedAt`.
- Timeout outcome event payload now includes observable timing fields (`resolutionFinalizedAt`, `deliveryDeadlineMs`, `deliveryLatencyMs`) for contract-level timing conformance checks.
- Quickstart now includes explicit FR-007 verification flow for <=2000 ms timeout-result delivery latency.

Conclusion: previously reported UC-46 congruence gaps are fixed; `plan.md`, `data-model.md`, and `contracts/disconnect-handling-api.md` are now congruent with FR-007 timing semantics in `spec.md`.

### UC-46 implementation validation

Status: **implementation complete; repository-wide final test gate pending manual user run**

Evidence checklist:
- Frontend component tests added for `frontend/src/components/gameplay/ConnectionStatusBanner.test.tsx` and `frontend/src/components/gameplay/ReconnectStatusNotice.test.tsx`.
- Storybook stories added for `frontend/src/components/gameplay/ConnectionStatusBanner.stories.tsx` and `frontend/src/components/gameplay/ReconnectStatusNotice.stories.tsx`.
- Auth/RBAC checks enforced via `matchSessionGuard.requireParticipant()` on `POST /api/matches/{matchId}/reconnect` and `matchSessionGuard.requireReviewAccess()` on `GET /api/matches/{matchId}/disconnect-diagnostics`.
- Server-authoritative rules implemented for disconnect detection, turn-timer continuity, reconnect resync gating, and timeout resolution/delivery with FR-007 timing metadata.
- Contract automation: `tests/contract/test_disconnect_handling_contract.js`.
- Integration automation: `tests/integration/disconnect-handling/*.js` covering AT-46-01 through AT-46-06, SC-005, SC-006, and FR-007.
- Traceability links updated in `specs/046-graceful-disconnect-handling/quickstart.md` and UC-46 references already present in `specs/046-graceful-disconnect-handling/spec.md`.

Manual follow-up retained per user request:
- Run `npm test -- tests/contract/test_disconnect_handling_contract.js` and `npm test -- tests/integration/disconnect-handling` locally to capture final command evidence.
LTS backend + React frontend; SQLite for identity/social data; Neo4j unchanged for gameplay graph — matches constitutional intent and repo-wide conventions.

- Project structure and source split (separate `frontend/` and `backend/` directories) are explicitly called out and preserve the React/Node boundaries required by the constitution.
- Performance goals and constraints (95% list views <= 2s, 95% request delivery <=5s, 100% accepted requests visible <=5s) are present and reasonable for SC verification.
- Constitution gates (Architecture, Secur

## UC-42 implementation validation

Status: **implementation complete; repository-wide final test gate pending manual user run**

Implementation evidence recorded on 2026-03-25:

- Backend UC-42 models, services, middleware, routes, and channel router were added under `backend/src/models/sync/`, `backend/src/services/sync/`, `backend/src/api/middleware/`, `backend/src/api/routes/`, and `backend/src/api/websocket/`.
- Frontend live-sync service and UC-42 sync UI components were added under `frontend/src/services/sync/` and `frontend/src/components/`.
- Contract automation exists in `backend/tests/contract/uc42/` for turn/timer payloads, reconnect/resync payloads, diagnostics payloads, RBAC failures, and structured loss-of-sync feedback semantics.
- Integration automation exists in `backend/tests/integration/uc42/` for multi-turn synchronization, reconnect recovery, stale-update correction, reconnect-window plus timer-expiry precedence, and prolonged disconnect feedback.
- Additional branch-coverage support exists in `backend/tests/unit/uc42-sync-services.test.js` and frontend component/service tests for the UC-42 UI layer.
- Traceability mapping is recorded in `specs/042-synchronize-turn-timers/traceability-implementation.md`.

Manual follow-up retained per user request:

- Run the new UC-42 test slices and the full workspace gates locally, including `npm test`, `npm run lint`, and any desired workspace coverage commands.
