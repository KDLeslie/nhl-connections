# Implementation Plan: Maintain Player ELO Rating

**Branch**: `025-maintain-player-elo` | **Date**: 2026-03-08 | **Spec**: [/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/025-maintain-player-elo/spec.md](/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/025-maintain-player-elo/spec.md)
**Input**: Feature specification from `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/025-maintain-player-elo/spec.md`

## Summary

Implement UC-25 so each `registered_user` has exactly one persistent competitive ELO record available in competitive profile, ranked queue, and active ranked match context; first-time access lazily creates the baseline ELO when needed, existing ratings are reused without reset, unreadable existing ELO records surface a temporary-unavailable outcome instead of being re-baselined, guest users are denied persistent rating creation, and temporary storage failures show a ranking-availability warning while blocking ranked queue and ranked match entry until persistence succeeds, all while keeping ELO ownership in SQLite-backed account/profile data and leaving Neo4j gameplay validation unchanged.

## Technical Context

**Language/Version**: JavaScript (Node.js 20 LTS backend), JavaScript/TypeScript (React frontend)  
**Primary Dependencies**: Node.js backend web framework, account/profile service, session/token validation utilities, ranked entry/queue service, React competitive profile and ranked-context UI components  
**Storage**: SQLite-backed account/profile data owns persistent ELO; Neo4j ownership for NHL player-graph gameplay validation remains unchanged  
**Testing**: `npm test` and `npm run lint`, plus integration coverage for UC-25 / SC-25 / AT-25 main and extension flows, contract tests for competitive-rating ensure/read interfaces, guest restriction, temporary-unavailable handling, and invalid-existing-rating behavior, and validation of operational-event requirements for outage and duplicate-init suppression  
**Target Platform**: Linux-hosted browser-based web game platform  
**Project Type**: Web application (React frontend + Node.js backend split)  
**Performance Goals**: At least 95% of first-time or returning competitive-rating requests complete with visible rating availability within 3 seconds and 100% within 5 seconds under normal operation; 100% of validated duplicate-init scenarios end with exactly one persistent ELO record  
**Constraints**: Backend and frontend remain in separate top-level folders; frontend display work must live in per-component folders with code, tests, and Storybook files; MVC separation must be preserved; ELO visibility is limited to the requesting player's competitive profile, ranked queue, and active ranked match context; guest users must not receive persistent ELO; unresolved first-time persistence during competitive-profile access may show a warning without granting ranked play; unresolved first-time persistence during ranked queue or ranked match entry must block ranked entry; unreadable existing ELO records must not be silently replaced by a new baseline; post-match ELO changes remain out of scope for this feature  
**Scale/Scope**: UC-25 / SC-25 / AT-25 only; covers baseline ELO creation, existing-rating retrieval, display across the three approved contexts, duplicate-initialization prevention, guest restriction, temporary storage-unavailable behavior, and explicit FR-to-scenario/test traceability

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- [x] **Architecture Gate**: Plan preserves the constitution-mandated React frontend + Node.js backend split, keeps persistent ELO in SQLite-backed account/profile flows, and leaves Neo4j gameplay validation ownership unchanged.
- [x] **Security Gate**: AuthN/AuthZ scope is defined for `registered_user`, `guest_user`, and `admin`; account-scoped ELO access is explicit and secrets handling remains `.env`/secret-store based.
- [x] **Real-Time Integrity Gate**: This feature is read-only with respect to live match state; any active-match ELO display is server-authoritative reference data and does not alter turn flow, timers, or validation.
- [x] **Quality Gate**: Required integration tests per user story and contract tests for externally visible rating interfaces are specified.
- [x] **Traceability Gate**: Requirement coverage remains anchored to `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/UCs/UC-25.md`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/SCs/SC-25.md`, and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/ATs/AT-25.md`.
- [x] **Documentation Gate**: Plan includes research, data model, contract, quickstart, and agent-context update obligations, with Storybook/documentation impacts called out for changed frontend competitive-rating components.

## Project Structure

### Documentation (this feature)

```text
/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/025-maintain-player-elo/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── competitive-rating-api.md
└── tasks.md
```

### Source Code (repository root)

```text
/home/kaidenleslie/ECE493Project/ece493_2026w_group09/
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   └── competitiveRating/
│   │   │       ├── CompetitiveRatingBadge/
│   │   │       │   ├── CompetitiveRatingBadge.tsx
│   │   │       │   ├── CompetitiveRatingBadge.test.tsx
│   │   │       │   └── CompetitiveRatingBadge.stories.tsx
│   │   │       ├── CompetitiveRatingWarning/
│   │   │       │   ├── CompetitiveRatingWarning.tsx
│   │   │       │   ├── CompetitiveRatingWarning.test.tsx
│   │   │       │   └── CompetitiveRatingWarning.stories.tsx
│   │   ├── pages/
│   │   │   ├── CompetitiveProfilePage.tsx
│   │   │   ├── RankedQueuePage.tsx
│   │   │   └── MatchPage.tsx
│   │   ├── services/
│   │   └── state/
├── backend/
│   ├── src/
│   │   ├── api/
│   │   ├── models/
│   │   ├── services/
│   │   └── repositories/
└── tests/
    ├── integration/
    └── contract/
```

**Structure Decision**: Keep the constitution-mandated web-app split with `frontend/`, `backend/`, and top-level `tests/`. Frontend competitive-rating presentation stays in per-component folders with code, tests, and Storybook files. Backend request handlers, business services, persistence models, and repository/data-access concerns remain separated to preserve MVC boundaries. This repository snapshot is planning-focused, so the directories above define intended implementation landing zones rather than confirmed existing folders.

## Phase 0: Research Plan

- Confirm the persistent ELO ownership boundary so baseline rating creation and retrieval stay in SQLite-backed account/profile data and do not alter Neo4j ownership.
- Confirm the initialization trigger pattern so first-time competitive profile or ranked access can lazily ensure one baseline ELO without overwriting an existing rating.
- Confirm the contract split between a write-capable ensure operation and a read-only retrieval operation so first-time initialization does not hide a state-changing write behind a plain read.
- Confirm temporary storage-outage behavior so profile view can show a warning while ranked queue and ranked match entry remain blocked until persistence succeeds.
- Confirm handling of unreadable existing ELO records so the feature surfaces temporary unavailability instead of treating the player as a brand-new account.
- Confirm compatibility with existing registration/login/profile features so previously initialized ELO values are reused and not re-baselined.
- Confirm the minimum observability requirement for temporary-unavailable incidents, unreadable existing-rating detection, and duplicate-init suppression.

## Phase 1: Design Plan

- Produce `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/025-maintain-player-elo/data-model.md` for ELO records, ensure attempts, access outcomes, unreadable-existing-rating handling, operational events, and context-specific display projections.
- Produce `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/025-maintain-player-elo/contracts/competitive-rating-api.md` for ensure/retrieve behavior, guest restriction, invalid-existing-rating handling, and temporary-unavailable outcomes that distinguish profile access from ranked-entry blocking.
- Produce `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/025-maintain-player-elo/quickstart.md` covering AT-25 main success, existing-rating retrieval, invalid-existing-rating handling, temporary storage outage handling, guest restriction, duplicate-initialization prevention, cross-context consistency validation, and operational-event evidence.
- Run `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/.specify/scripts/bash/update-agent-context.sh codex`.

## Phase 2: Implementation Execution Plan

- Implement backend competitive-rating ensure logic that checks for existing ELO, creates one baseline ELO when missing, persists exactly one rating record per account, and reuses existing values without reset.
- Implement backend availability handling that returns guest-restricted outcomes for `guest_user`, surfaces temporary-unavailable outcomes for unreadable existing ratings, and blocks ranked queue and ranked match entry until persistence succeeds.
- Implement a server-authoritative read-only active-match projection so the ranked match context can display the requesting player's current ELO without introducing client-owned match-state mutation.
- Integrate frontend competitive profile, ranked queue, and active ranked match surfaces so they display the same current ELO and the same temporary warning state where applicable, using per-component folders with tests and Storybook files.
- Deliver integration tests for each user story plus contract tests for ensure success, existing-rating reuse, unreadable-existing-rating handling, duplicate-init suppression, guest restriction, temporary-unavailable responses, and active-match read-only projection behavior.
- Add operational-event coverage so temporary-unavailable creation failures, unreadable existing-rating incidents, and duplicate-init suppression are reviewable without exposing secrets.
- Validate the 3-second/5-second visibility targets and record acceptance evidence for competitive-rating response timing across the approved contexts.
- Update documentation and validation evidence so CI and pull-request review can verify UC-25 / SC-25 / AT-25 congruence, including Storybook coverage for changed competitive-rating UI components and constitution-required file/function documentation updates.

## Post-Design Constitution Re-Check

- [x] **Architecture Gate**: Design artifacts preserve backend ELO initialization/retrieval logic, frontend presentation boundaries, and SQLite-only ownership for persistent competitive rating data.
- [x] **Security Gate**: Contracts explicitly scope ELO access to the requesting account, deny guest persistence, and keep `admin` out of any new player-facing rating-management path.
- [x] **Real-Time Integrity Gate**: Design keeps active-match ELO display read-only and server-authoritative, with no effect on turn state, timers, or gameplay validation.
- [x] **Quality Gate**: Design artifacts call for integration tests per user story and contract tests for every externally visible rating outcome.
- [x] **Traceability Gate**: Plan, research, quickstart, and contract artifacts explicitly reference UC-25 / SC-25 / AT-25 and the clarification-driven display-scope and ranked-entry-blocking rules.
- [x] **Documentation Gate**: Required Phase 0 and Phase 1 artifacts are generated and ready for task generation.

## Complexity Tracking

No constitutional violations requiring justification.
