<!--
Sync Impact Report
- Version change: N/A -> 1.0.0
- Modified principles:
  - N/A -> I. Full-Stack Boundary Enforcement
  - N/A -> II. Security and Access Control by Default
  - N/A -> III. Authoritative Real-Time Gameplay Integrity
  - N/A -> IV. Test and CI Gates Are Mandatory
  - N/A -> V. Maintainable Code and Documentation Discipline
- Added sections:
  - Technical and Operational Constraints
  - Development Workflow and Quality Gates
- Removed sections:
  - None
- Templates requiring updates:
  - ✅ updated: .specify/templates/plan-template.md
  - ✅ updated: .specify/templates/spec-template.md
  - ✅ updated: .specify/templates/tasks-template.md
  - ⚠ pending: .specify/templates/commands/*.md (directory not present in repository)
- Follow-up TODOs:
  - None
-->

# ECE493 NHL Connections Constitution

## Core Principles

### I. Full-Stack Boundary Enforcement
All feature work MUST preserve the project architecture boundaries: React frontend,
Node.js backend, SQLite for identity/social/leaderboard data, and Neo4j for NHL-player
graph data. Backend and frontend MUST remain in separate top-level folders. Frontend
components MUST live in per-component subfolders that include component code, tests,
and Storybook files. MVC separation MUST be maintained so data access, business logic,
and presentation are not coupled.
Rationale: strict boundaries prevent accidental cross-layer coupling and keep the game
maintainable as feature complexity grows.

### II. Security and Access Control by Default
Authentication MUST be enforced for profile-specific data and privileged actions.
Authorization MUST use role-based access control with explicit roles:
`admin`, `registered_user`, and `guest_user`. Passwords MUST be stored using strong,
one-way hashing; plaintext credentials are forbidden. Secrets (API keys, tokens,
database passwords) MUST be loaded from `.env` or managed secret stores and MUST NOT
be committed to version control.
Rationale: account safety and competitive integrity require enforceable security rules,
not best-effort controls.

### III. Authoritative Real-Time Gameplay Integrity
Real-time match state, timers, turn progression, and move validation MUST be
server-authoritative. Client submissions MUST be validated against canonical NHL
relationship data before state transitions. Multiplayer transport MUST support
real-time synchronization (for example, WebSockets), and disconnect handling MUST be
deterministic and specified per feature. This includes timeout outcomes and
resynchronization behavior represented in use cases and acceptance tests.
Rationale: authoritative validation and deterministic state transitions prevent
cheating, race conditions, and inconsistent match outcomes.

### IV. Test and CI Gates Are Mandatory
Every feature and bug fix MUST include automated tests that cover the behavior change
and relevant regressions. Integration tests are mandatory per user story. Contract
changes (HTTP or WebSocket) MUST include contract tests. CI pipelines MUST run build
and test checks on every push and on every pull request merge before deployment. Code
that fails CI MUST NOT be merged.
Rationale: multiplayer systems and graph-validated gameplay have high regression risk
without strict automated gates.

### V. Maintainable Code and Documentation Discipline
Code MUST follow DRY principles and avoid known code smells. JavaScript MUST follow
`style_guides/google_js_style_guide.md`; React code MUST follow
`style_guides/react_style_guide.md`; naming MUST use camelCase unless framework
conventions require otherwise. Every source file MUST start with a short purpose
comment. Non-trivial functions MUST include concise function-level documentation.
Complex logic MUST include targeted explanatory comments.
Rationale: consistent style and documentation improve team velocity and reduce defects
in a multi-contributor project.

## Technical and Operational Constraints

- Development and production environments MUST both exist, and features MUST be
  validated in development before production release.
- Each feature MUST be implemented on a dedicated branch and merged through pull
  request review.
- Deployment targets MUST remain free and easily accessible for students.
- The project MUST support account-based and guest-player flows.
- Feature planning MUST preserve traceability across user stories, `UCs/`, `SCs/`, and
  acceptance tests in `ATs/`.

## Development Workflow and Quality Gates

- Feature specs MUST map requirements to user stories and identify impacts on security,
  real-time behavior, and data integrity.
- Implementation plans MUST pass Constitution Check gates before research/design and
  again before task generation.
- Task lists MUST include explicit tasks for authentication/authorization,
  server-authoritative validation, automated tests, and documentation updates when
  those concerns are in scope.
- Pull requests MUST document constitutional compliance and include evidence of passing
  CI checks.

## Governance

This constitution overrides conflicting local workflow preferences for this repository.
Amendments require: (1) a documented change proposal, (2) approval by project
maintainers, and (3) updates to affected templates and guidance files in the same
change set.

Versioning policy:
- MAJOR for removing or redefining principles in backward-incompatible ways.
- MINOR for adding principles/sections or materially expanding governance requirements.
- PATCH for non-semantic clarifications, wording improvements, or typo fixes.

Compliance review policy:
- Every feature plan MUST include a Constitution Check with pass/fail evidence.
- Every pull request review MUST verify compliance with all core principles.
- Requirement traceability MUST be maintained from user stories to UC/SC artifacts and
  related acceptance tests.
- Violations MUST be recorded in plan complexity tracking with explicit justification
  and remediation tasks.

**Version**: 1.0.0 | **Ratified**: 2026-02-28 | **Last Amended**: 2026-02-28
