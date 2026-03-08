# Implementation Plan: View Opponents' ELO in Match

**Branch**: `027-view-opponent-elo` | **Date**: 2026-03-08 | **Spec**: [/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/027-view-opponent-elo/spec.md](/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/027-view-opponent-elo/spec.md)
**Input**: Feature specification from `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/027-view-opponent-elo/spec.md`

## Summary

Implement UC-27 so match participants can open a pre-match roster or in-game participant panel and retrieve opponent rating context for the current match only, showing exact ELO in ranked modes, `rating hidden` in non-ranked or privacy-restricted modes, provisional or unrated labels when no established rating exists, and temporary-unavailable states with both automatic and manual retry when retrieval fails, while keeping ELO ownership in SQLite-backed account/profile data, preserving server-authoritative multiplayer behavior, and leaving Neo4j gameplay validation ownership unchanged.

## Technical Context

**Language/Version**: JavaScript (Node.js 20 LTS backend), JavaScript/TypeScript (React frontend)  
**Primary Dependencies**: Node.js backend web framework, match session service, account/profile rating retrieval service, session/token validation utilities, existing reconnect/resync orchestration utilities, React match-roster and participant-panel UI components  
**Storage**: SQLite-backed account/profile data owns persistent ELO retrieval and provisional or unrated status; session-domain match roster context determines which participants are in scope for the request; Neo4j ownership for NHL player-graph gameplay validation remains unchanged  
**Testing**: `npm test`, `npm run lint`, and the project build command(s) required by CI, plus integration coverage for UC-27 / SC-27 / AT-27 main and extension flows, contract tests for match participant rating-view retrieval and retry responses, and validation for participant-scoping, `registered_user` / `guest_user` allow-paths, `admin` override denial, restricted-display suppression, participant-identity alignment, reconnect-triggered reload, temporary-unavailable operational-event behavior, and SC-006 player-comprehension evidence capture  
**Target Platform**: Linux-hosted browser-based web game platform  
**Project Type**: Web application (React frontend + Node.js backend split)  
**Performance Goals**: At least 95% of ranked-match participant rating loads show visible rating context within 3 seconds of opening the roster or participant panel under normal operation; 100% of restricted-mode loads replace exact values with `rating hidden`; 100% of temporary-unavailable results keep participant names visible, already available participant rating states readable, panel open and close behavior operable, and both automatic and manual retry behavior available  
**Constraints**: Backend and frontend remain in separate top-level folders; frontend work must stay in per-component folders with code, tests, and Storybook files; MVC separation must be preserved; exact opponent ELO is shown only in ranked modes; non-ranked or privacy-restricted modes show only `rating hidden`; rating context is limited to participants in the current pre-match room or active match and must not become a public roster; viewing is read-only and must not create, recalculate, or update any participant ELO; reconnect or resync must restore policy-compliant participant rating context without changing turn state, timers, or move validation; temporary retrieval failure must trigger both automatic and manual retry; no secrets or hidden values may appear in player-visible failure messaging  
**Scale/Scope**: UC-27 / SC-27 / AT-27 only; covers match-scoped participant rating retrieval, ranked exact display, restricted-mode `rating hidden` display, provisional or unrated labeling, temporary-unavailable handling with automatic and manual retry, reconnect-triggered reload, participant-identity alignment, and explicit FR-to-scenario/test traceability

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- [x] **Architecture Gate**: Plan preserves the constitution-mandated React frontend + Node.js backend split, keeps persistent ELO ownership in SQLite-backed account/profile flows, uses match-session scope only to determine participant visibility, and leaves Neo4j gameplay validation ownership unchanged.
- [x] **Security Gate**: AuthN/AuthZ scope is defined for `registered_user`, `guest_user`, and `admin`; match-scoped access limits visibility to the current roster only, and secrets handling remains `.env`/secret-store based.
- [x] **Real-Time Integrity Gate**: Participant rating context remains read-only reference data, and reconnect/resync behavior reloads policy-compliant roster state without altering authoritative turn, timer, validation, or disconnect outcomes.
- [x] **Quality Gate**: Required integration tests per user story, contract tests for externally visible participant-rating retrieval behavior, and CI build/test/lint validation expectations are specified.
- [x] **Traceability Gate**: Requirement coverage remains anchored to `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/UCs/UC-27.md`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/SCs/SC-27.md`, and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/ATs/AT-27.md`.
- [x] **Documentation Gate**: Plan includes research, data model, contract, quickstart, and agent-context update obligations, with Storybook and actual player-facing roster-guidance/help-surface impacts called out for changed frontend components.

## Project Structure

### Documentation (this feature)

```text
/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/027-view-opponent-elo/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── match-participant-rating-api.md
└── tasks.md
```

### Source Code (repository root)

```text
/home/kaidenleslie/ECE493Project/ece493_2026w_group09/
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   └── matchRoster/
│   │   │       ├── ParticipantRatingBadge/
│   │   │       │   ├── ParticipantRatingBadge.tsx
│   │   │       │   ├── ParticipantRatingBadge.test.tsx
│   │   │       │   └── ParticipantRatingBadge.stories.tsx
│   │   │       ├── ParticipantRatingStatusNotice/
│   │   │       │   ├── ParticipantRatingStatusNotice.tsx
│   │   │       │   ├── ParticipantRatingStatusNotice.test.tsx
│   │   │       │   └── ParticipantRatingStatusNotice.stories.tsx
│   │   ├── pages/
│   │   │   ├── PreMatchRoomPage.tsx
│   │   │   └── MatchPage.tsx
│   │   ├── services/
│   │   └── state/
├── backend/
│   ├── src/
│   │   ├── api/
│   │   ├── models/
│   │   ├── services/
│   │   ├── repositories/
│   │   └── realtime/
└── tests/
    ├── integration/
    └── contract/
```

**Structure Decision**: Keep the constitution-mandated web-app split with `frontend/`, `backend/`, and top-level `tests/`. Frontend participant-rating presentation remains in per-component folders with code, tests, and Storybook files. Backend request handlers, business services, roster-scope checks, persistence access, and reconnect-aware orchestration remain separated to preserve MVC boundaries. This repository snapshot is planning-focused, so the directories above define intended implementation landing zones rather than confirmed existing folders.

## Phase 0: Research and Decisions

- Completed in `research.md`.
- All Technical Context unknowns are resolved; no `NEEDS CLARIFICATION` items remain.
- Key policy decisions cover ranked-only exact display, `rating hidden` restricted display, match-scoped roster access, read-only retrieval over existing account/profile rating data, automatic plus manual retry after temporary failure, reconnect-triggered reload, and participant-identity alignment requirements.

## Phase 1: Design and Contracts

- `data-model.md` defines the canonical design entities for match participant rating view requests, participant rating view items, visibility policy evaluation, retrieval attempts, and operational events, including validation rules and state transitions.
- `contracts/match-participant-rating-api.md` defines externally visible behavior for retrieving current match participant rating context, including ranked exact display, restricted-mode `rating hidden`, provisional or unrated labels, temporary-unavailable outcomes, retry semantics, and account-scoped access rules.
- `quickstart.md` defines step-by-step validation mapped to AT-27 acceptance tests plus clarified policy checks for ranked-only exact display, `rating hidden` restricted display, both retry paths, reconnect reload, participant-identity alignment, mixed-state roster handling, and the evidence expected for player-comprehension review.
- Agent context updated via `.specify/scripts/bash/update-agent-context.sh codex`.

## Phase 2: Planning Readiness

- Planning prerequisites complete for `/speckit.tasks`.
- Constitution gates remain satisfied post-design.
- No unresolved clarifications or gate violations remain.

## Post-Design Constitution Re-Check

- [x] **Architecture Gate**: Design artifacts preserve backend-owned participant-rating retrieval and visibility-policy evaluation, frontend-only roster presentation, and SQLite-only ownership for persistent rating values.
- [x] **Security Gate**: Contracts explicitly scope roster rating visibility to the current match roster, permit only policy-compliant participant context, and add no new `admin` player-facing override path.
- [x] **Real-Time Integrity Gate**: Design keeps opponent rating context read-only, uses reconnect-triggered reload instead of client-owned state mutation, and leaves authoritative turn, timer, validation, and disconnect outcomes unchanged.
- [x] **Quality Gate**: Design artifacts call for integration tests per user story, contract tests for all externally visible participant-rating retrieval outcomes, and CI build/test/lint validation, including restricted-display and temporary-unavailable paths.
- [x] **Traceability Gate**: Plan, research, quickstart, and contract artifacts explicitly reference UC-27 / SC-27 / AT-27 and the clarification-driven ranked-only exact display, `rating hidden`, and retry rules.
- [x] **Documentation Gate**: Required Phase 0 and Phase 1 artifacts are generated and ready for task generation, with Storybook and player-facing roster-help impacts identified for changed frontend components and end-user guidance surfaces.

## Complexity Tracking

No constitutional violations requiring justification.
