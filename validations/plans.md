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

### UC-01 rerun/refinement (2026-03-01)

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

### UC-03 rerun/refinement (2026-03-01)

Status: **pass after refinement**

Gap closure check:
- FR-012b is now explicit in contract semantics: invalid MFA response includes retryability + challenge status, and behavioral guarantees explicitly permit retry with valid one-time code while challenge remains pending/unexpired.
- FR-016a is now explicit in contract semantics: profile-unavailable response explicitly marks login as retryable with retry condition requiring restored full profile availability.
- FR-017a is now explicit in data model + contract semantics: required profile field groups (`identity`, `progress`, `elo`) are modeled as normative completeness criteria and surfaced in profile-unavailable response payload (`requiredFieldGroups`, `missingRequiredGroups`).

Conclusion: previously reported UC-03 congruence gaps are fixed; plan/design artifacts are now congruent with FR-012b, FR-016a, and FR-017a.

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

### UC-40 rerun/refinement (2026-03-01)

Status: **pass after refinement**

Gap closure check:
- FR-014 validity criteria are now explicitly enumerated at contract level in `contracts/live-match-sync-api.md` under **Action Validity Semantics (FR-014)** and represented in modeled data via `ActionValidityEvaluation` in `data-model.md`.
- FR-016 operational signals are now explicitly externally available through `GET /api/matches/{matchId}/operational-signals` with post-match review semantics, and are represented as queryable modeled records (`MatchOperationalSignal`).
- FR-017 quantified degraded-network reliability policy values are now explicitly encoded in `data-model.md` (`ReliabilityPolicyProfile`, `MatchReliabilityReview`) and exposed at contract level via `GET /api/matches/{matchId}/reliability-summary` with policy + observed metrics.

Conclusion: previously reported UC-40 congruence gaps are fixed.
