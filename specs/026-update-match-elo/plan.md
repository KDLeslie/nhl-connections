# Implementation Plan: Update ELO After Match Outcomes

**Branch**: `026-update-match-elo` | **Date**: 2026-03-08 | **Spec**: [/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/026-update-match-elo/spec.md](/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/026-update-match-elo/spec.md)
**Input**: Feature specification from `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/026-update-match-elo/spec.md`

## Summary

Implement UC-26 so a finalized head-to-head ranked match outcome triggers one fair, outcome-driven ELO update per participating `registered_user`, using standard or provisional rating policy as appropriate, persisting updated ratings to SQLite-backed account/profile data, surfacing pending or adjudication states when invalidation, missing participant rating state, or write failure prevents final completion, keeping post-match visibility scoped to each requesting player's own rating delta and updated ELO, and leaving Neo4j gameplay validation ownership and live match authority unchanged.

## Technical Context

**Language/Version**: JavaScript (Node.js 20 LTS backend), JavaScript/TypeScript (React frontend)  
**Primary Dependencies**: Node.js backend web framework, authoritative match finalization service, account/profile service, session/token validation utilities, post-match result presentation layer, React post-match and competitive-rating UI components  
**Storage**: SQLite-backed account/profile data owns persistent ELO and match-linked rating update records; repository-backed orchestration and reconciliation services coordinate in-flight processing state and pending recovery without introducing a separate runtime data store for this feature; Neo4j ownership for NHL player-graph gameplay validation remains unchanged  
**Testing**: `npm test` and `npm run lint`, plus integration coverage for UC-26 / SC-26 / AT-26 main and extension flows, contract tests for rating-processing and post-match rating-outcome interfaces, failure-mode coverage for invalidation rollback, whole-match hold on missing participant rating state, self-only visibility, retrieval before processing, duplicate-application prevention, adjudication-resolution resume behavior, and operational-event validation for failed persistence and adjudication holds  
**Target Platform**: Linux-hosted browser-based web game platform  
**Project Type**: Web application (React frontend + Node.js backend split)  
**Performance Goals**: At least 95% of valid post-match rating outcomes become visible to each participant within 5 seconds of match finalization under normal operation; 100% of repeated processing attempts for the same finalized result apply at most one rating change per participant; 100% of missing-rating-state scenarios hold the entire match in a non-final state  
**Constraints**: Backend and frontend remain in separate top-level folders; frontend work must stay in per-component folders with code, tests, and Storybook files; MVC separation must be preserved; rating updates must use only authoritative finalized match outcomes; this iteration covers two-player head-to-head ranked matches only; `guest_user` sessions remain ineligible for persistent ranked ELO updates; if any participant rating state is unavailable, the entire match's ELO update must remain non-final; if invalidation occurs mid-processing, already-applied writes must be reversed and the related processing records neutralized; post-match results may show only the requesting player's own rating delta and updated ELO; retryable persistence failures may continue automatically until success or adjudication, while adjudication holds and missing-rating-state holds require explicit resolution before processing resumes; contested or abandoned results remain out of scope unless upstream finalization normalizes them first; turn state, timers, disconnect handling, and gameplay validation remain server-authoritative and are not redefined by this feature  
**Scale/Scope**: UC-26 / SC-26 / AT-26 only; covers post-match ELO retrieval and delta application, provisional participant handling, adjudication withholding and resumption, persistence-failure pending and retry behavior, duplicate-application prevention, retrieval-before-processing pending behavior, self-only post-match visibility, and explicit FR-to-scenario/test traceability

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- [x] **Architecture Gate**: Plan preserves the constitution-mandated React frontend + Node.js backend split, keeps persistent ELO in SQLite-backed account/profile ownership, and leaves Neo4j gameplay validation ownership unchanged.
- [x] **Security Gate**: AuthN/AuthZ scope is defined for `registered_user`, `guest_user`, and `admin`; post-match rating access is account-scoped to participating players, and secrets handling remains `.env`/secret-store based.
- [x] **Real-Time Integrity Gate**: Rating updates are driven only by server-authoritative finalized match outcomes, and this feature does not weaken turn, timer, validation, disconnect, or resynchronization authority.
- [x] **Quality Gate**: Required integration tests per user story and contract tests for externally visible rating-processing and rating-outcome interfaces are specified.
- [x] **Traceability Gate**: Requirement coverage remains anchored to `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/UCs/UC-26.md`, `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/SCs/SC-26.md`, and `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/ATs/AT-26.md`.
- [x] **Documentation Gate**: Plan includes research, data model, contract, quickstart, and agent-context update obligations, with Storybook, in-product player guidance, and documentation impacts called out for changed frontend post-match rating components.

## Project Structure

### Documentation (this feature)

```text
/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/026-update-match-elo/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── match-rating-outcome-api.md
└── tasks.md
```

### Source Code (repository root)

```text
/home/kaidenleslie/ECE493Project/ece493_2026w_group09/
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   └── competitiveRating/
│   │   │       ├── PostMatchRatingOutcome/
│   │   │       │   ├── PostMatchRatingOutcome.tsx
│   │   │       │   ├── PostMatchRatingOutcome.test.tsx
│   │   │       │   └── PostMatchRatingOutcome.stories.tsx
│   │   │       ├── RatingPendingStatus/
│   │   │       │   ├── RatingPendingStatus.tsx
│   │   │       │   ├── RatingPendingStatus.test.tsx
│   │   │       │   └── RatingPendingStatus.stories.tsx
│   │   ├── pages/
│   │   │   └── MatchResultsPage.tsx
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

**Structure Decision**: Keep the constitution-mandated web-app split with `frontend/`, `backend/`, and top-level `tests/`. Frontend post-match rating presentation stays in per-component folders with code, tests, and Storybook files. Backend request handlers, business services, orchestration, persistence models, and repository/data-access concerns remain separated to preserve MVC boundaries. This repository snapshot is planning-focused, so the directories above define intended implementation landing zones rather than confirmed existing folders.

## Phase 0: Research and Decisions

- Completed in `research.md`.
- All Technical Context unknowns are resolved; no `NEEDS CLARIFICATION` items remain.
- Key policy decisions cover match-scoped idempotent rating processing, whole-match hold behavior when any participant rating state is unavailable, self-only post-match visibility, exact reversal plus neutralization after mid-processing invalidation, adjudication-resolution resumption, and persistence-retry handling that avoids silent data loss.

## Phase 1: Design and Contracts

- `data-model.md` defines the canonical design entities for ranked match rating updates (`MatchRatingProcessingRequest`), participant rating state, delta computations, post-match visibility state, pending reconciliation items, operational events, and FR-ID traceability back to the spec.
- `contracts/match-rating-outcome-api.md` defines externally visible behavior for triggering match-result rating processing from authoritative result finalization and retrieving a participant's own post-match rating outcome, with FR-ID traceability for every externally visible rule family.
- `quickstart.md` defines step-by-step validation mapped to AT-26 acceptance tests plus clarified policy checks for self-only visibility, whole-match hold, retrieval before processing, rollback on invalidation, adjudication-resolution resumption, duplicate-application prevention, and player-facing guidance for finalized, pending, adjudication, and provisional outcomes.
- Agent context updated via `.specify/scripts/bash/update-agent-context.sh codex`.

## Phase 2: Planning Readiness

- Planning prerequisites complete for `/speckit.tasks`.
- Constitution gates remain satisfied post-design.
- No unresolved clarifications or gate violations remain.

## Post-Design Constitution Re-Check

- [x] **Architecture Gate**: Design artifacts preserve backend-owned rating calculation, persistence, reconciliation, and frontend-only presentation boundaries while keeping SQLite and Neo4j ownership split intact.
- [x] **Security Gate**: Contracts explicitly scope player-visible rating outcomes to the requesting participant, keep `guest_user` out of persistent ranked ELO flows, and add no new `admin` player-facing override path.
- [x] **Real-Time Integrity Gate**: Design uses only authoritative finalized match outcomes as input, and clarified failure handling does not let client-visible post-match state alter live turn, timer, or validation logic.
- [x] **Quality Gate**: Design artifacts call for integration tests per user story and contract tests for all externally visible processing and retrieval outcomes, including clarified failure and rollback paths.
- [x] **Traceability Gate**: Plan, research, quickstart, and contract artifacts explicitly reference UC-26 / SC-26 / AT-26 and the clarification-driven hold, rollback, and visibility rules.
- [x] **Documentation Gate**: Required Phase 0 and Phase 1 artifacts are generated and ready for task generation, with Storybook, in-product player guidance, and documentation impacts identified for changed frontend components.

## Complexity Tracking

No constitutional violations requiring justification.
