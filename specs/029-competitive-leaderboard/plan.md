# Implementation Plan: View Competitive Leaderboard

**Branch**: `029-competitive-leaderboard` | **Date**: 2026-03-08 | **Spec**: [/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/029-competitive-leaderboard/spec.md](/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/029-competitive-leaderboard/spec.md)
**Input**: Feature specification from `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/029-competitive-leaderboard/spec.md`

## Summary

Implement UC-29 so players can open a competitive leaderboard, view ordered standings with rank, player name, ELO, and win-loss record, switch among global, regional, and seasonal leaderboard views, see their own standing when signed in, recover cleanly from temporary retrieval failures with both automatic and manual retry, and handle empty leaderboard filters without losing access to other available views, while keeping persistent leaderboard and account data owned by SQLite, leaving Neo4j gameplay-graph ownership unchanged, and preserving the constitution-mandated React frontend plus Node.js backend split.

## Technical Context

**Language/Version**: JavaScript (Node.js 20 LTS backend), JavaScript/TypeScript (React frontend)  
**Primary Dependencies**: Node.js backend web framework, leaderboard retrieval service, account/profile rating retrieval service, session/token validation utilities, leaderboard ranking-policy evaluation, React leaderboard page and entry-list UI components, Storybook for constitution-required frontend component documentation  
**Storage**: SQLite owns identity, profile, ELO, win-loss, and leaderboard-facing ranking data; leaderboard request and retry coordination state is transient request-domain runtime data; Neo4j ownership for NHL teammate graph validation remains unchanged  
**Testing**: `npm test`, `npm run lint`, and the project build command(s) required by CI, plus integration coverage for UC-29 / SC-29 / AT-29 main and extension flows, contract tests for leaderboard retrieval, filter switching, own-rank visibility, empty-state handling, and temporary failure recovery behavior  
**Target Platform**: Linux-hosted browser-based multiplayer web game platform  
**Project Type**: Web application (React frontend + Node.js backend split)  
**Performance Goals**: At least 95% of populated leaderboard loads show visible results within 3 seconds of opening or switching views; 100% of loaded rows follow ranking policy order; 100% of temporary retrieval failures expose retryable error feedback without presenting stale data as current; 100% schedule the first automatic retry within 5 seconds of a temporary failure while manual retry remains available; 100% of empty filters preserve access to another available leaderboard view  
**Constraints**: Backend and frontend remain in separate top-level folders; frontend work must stay in per-component folders with code, tests, and Storybook files; MVC separation must be preserved; `registered_user` and `guest_user` may view leaderboard content, but only signed-in recognized players receive own-rank context; each visible leaderboard row must show rank, player name, current ELO, and win-loss record; regional and seasonal views require explicit qualifiers while global views do not; leaderboard failures must expose both automatic and manual retry; overlapping retry or view-switch requests must preserve a single canonical current result; player-visible leaderboard, empty-state, and temporary-error wording must use canonical accessible and localization-safe message keys; leaderboard data is read-only in this feature and must not recalculate ratings or alter moderation outcomes; `admin` remains limited to the same player-facing read-only leaderboard surface as other viewers unless a separate feature expands that scope  
**Scale/Scope**: UC-29 / SC-29 / AT-29 only; covers leaderboard read access, ordered result display, summary-stat display, own-rank highlighting or separate-rank context, view switching across global/regional/seasonal filters, retryable temporary failures, empty-state handling, and explicit FR-to-scenario/test traceability

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- [x] **Architecture Gate**: Plan preserves the constitution-mandated React frontend + Node.js backend split, keeps persistent leaderboard and player-rating ownership in SQLite, treats request and retry coordination as transient runtime state, and leaves Neo4j gameplay-validation ownership unchanged.
- [x] **Security Gate**: AuthN/AuthZ scope is defined for `admin`, `registered_user`, and `guest_user`; leaderboard visibility is read-only for registered and guest players, signed-in identity is required for own-rank context, and secrets handling remains `.env`/secret-store based.
- [x] **Real-Time Integrity Gate**: This feature introduces no new authoritative turn, timer, or move-validation behavior; retry and view-refresh behavior remains backend-authoritative for current leaderboard state and does not alter existing multiplayer authority boundaries.
- [x] **Quality Gate**: Required integration tests per user story, contract tests for externally visible leaderboard-read behavior, observability review for temporary failures and stale-result suppression, and CI build/test/lint validation expectations are specified.
- [x] **Traceability Gate**: Requirement coverage remains anchored to [/home/kaidenleslie/ECE493Project/ece493_2026w_group09/UCs/UC-29.md](/home/kaidenleslie/ECE493Project/ece493_2026w_group09/UCs/UC-29.md), [/home/kaidenleslie/ECE493Project/ece493_2026w_group09/SCs/SC-29.md](/home/kaidenleslie/ECE493Project/ece493_2026w_group09/SCs/SC-29.md), and [/home/kaidenleslie/ECE493Project/ece493_2026w_group09/ATs/AT-29.md](/home/kaidenleslie/ECE493Project/ece493_2026w_group09/ATs/AT-29.md).
- [x] **Documentation Gate**: Plan includes research, data model, contract, quickstart, and agent-context update obligations, with file-header updates, function-level documentation, Storybook, canonical player-visible wording, and user-facing leaderboard messaging impacts called out for changed frontend components.

## Project Structure

### Documentation (this feature)

```text
/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/029-competitive-leaderboard/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── competitive-leaderboard-api.md
└── tasks.md
```

### Source Code (repository root)

```text
/home/kaidenleslie/ECE493Project/ece493_2026w_group09/
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   └── leaderboard/
│   │   │       ├── CompetitiveLeaderboard/
│   │   │       │   ├── CompetitiveLeaderboard.tsx
│   │   │       │   ├── CompetitiveLeaderboard.test.tsx
│   │   │       │   └── CompetitiveLeaderboard.stories.tsx
│   │   │       ├── LeaderboardEntryRow/
│   │   │       │   ├── LeaderboardEntryRow.tsx
│   │   │       │   ├── LeaderboardEntryRow.test.tsx
│   │   │       │   └── LeaderboardEntryRow.stories.tsx
│   │   │       ├── LeaderboardFilterTabs/
│   │   │       │   ├── LeaderboardFilterTabs.tsx
│   │   │       │   ├── LeaderboardFilterTabs.test.tsx
│   │   │       │   └── LeaderboardFilterTabs.stories.tsx
│   │   │       ├── OwnRankSummary/
│   │   │       │   ├── OwnRankSummary.tsx
│   │   │       │   ├── OwnRankSummary.test.tsx
│   │   │       │   └── OwnRankSummary.stories.tsx
│   │   │       └── LeaderboardStatusNotice/
│   │   │           ├── LeaderboardStatusNotice.tsx
│   │   │           ├── LeaderboardStatusNotice.test.tsx
│   │   │           └── LeaderboardStatusNotice.stories.tsx
│   │   ├── pages/
│   │   │   └── CompetitiveLeaderboardPage.tsx
│   │   ├── services/
│   │   └── state/
├── backend/
│   ├── src/
│   │   ├── api/
│   │   ├── models/
│   │   ├── services/
│   │   ├── repositories/
│   │   └── policies/
└── tests/
    ├── integration/
    └── contract/
```

**Structure Decision**: Keep the constitution-mandated web-app split with `frontend/`, `backend/`, and top-level `tests/`. Frontend leaderboard surfaces remain in per-component folders with code, tests, and Storybook files. Backend request handlers, read-only leaderboard services, persistence access, and ranking-policy evaluation remain separated to preserve MVC boundaries. This repository snapshot is planning-focused, so the directories above define intended implementation landing zones rather than confirmed existing folders.

## Phase 0: Research and Decisions

- Completed in `research.md`.
- All Technical Context items are resolved; no `NEEDS CLARIFICATION` items remain.
- Key decisions cover SQLite-owned leaderboard and rating reads, read-only leaderboard retrieval contracts, visible summary-stat fields, signed-in-only own-rank context, automatic-plus-manual retry behavior with first automatic retry within 5 seconds, stable ordering under ranking-policy ties, explicit qualifier rules for regional and seasonal views, observability for temporary failures and stale-result suppression, and canonical handling for empty filters and overlapping requests.

## Phase 1: Design and Contracts

- `data-model.md` defines the canonical design entities for leaderboard view requests, leaderboard views, leaderboard entries, own-rank context, retrieval attempts, and player-visible result states, including validation rules and state transitions.
- `contracts/competitive-leaderboard-api.md` defines externally visible behavior for loading leaderboard views, switching filters, applying qualifier rules, returning own-rank context when allowed, retrying temporary failures, and preserving empty-state recovery without stale-data leakage.
- `quickstart.md` defines step-by-step validation mapped to AT-29 acceptance tests plus clarified checks for summary-stat visibility, signed-in own-rank gating, automatic-plus-manual retry timing, overlapping-request consistency, accessibility-safe wording, and stable handling of empty filters.
- Agent context updated via `.specify/scripts/bash/update-agent-context.sh codex`.

## Phase 2: Planning Readiness

- Planning prerequisites complete for `/speckit.tasks`.
- Constitution gates remain satisfied post-design.
- No unresolved clarifications or gate violations remain.

## Implementation Notes (2026-03-17)

- Backend UC-29 implementation is wired through `backend/src/api/leaderboards/competitiveLeaderboardController.js`, `backend/src/services/leaderboards/competitiveLeaderboardService.js`, `backend/src/repositories/leaderboards/competitiveLeaderboardRepository.js`, `backend/src/policies/leaderboards/competitiveLeaderboardPolicy.js`, and `backend/src/models/leaderboards/` helpers, with route registration in `backend/src/api/server.js`.
- Frontend UC-29 implementation is wired through `frontend/src/services/competitiveLeaderboardApi.ts`, `frontend/src/state/competitiveLeaderboardState.ts`, `frontend/src/components/leaderboard/`, and `frontend/src/pages/CompetitiveLeaderboardPage.tsx`.
- UC-29 backend contract/integration suites are implemented in `tests/contract/leaderboards/` and `tests/integration/leaderboards/`, with reusable fixture support in `tests/helpers/uc29-test-harness.js`.
- CI workflow coverage for UC-29 feature suites is registered in `.github/workflows/ci.yml` for push and pull-request validation.

## Post-Design Constitution Re-Check

- [x] **Architecture Gate**: Design artifacts preserve backend-owned leaderboard retrieval and ranking-policy evaluation, frontend-only leaderboard presentation, SQLite-only ownership for persistent leaderboard and rating values, and unchanged Neo4j ownership for NHL graph validation.
- [x] **Security Gate**: Contracts explicitly scope public leaderboard viewing to `registered_user` and `guest_user`, reserve personalized own-rank context for signed-in identity, and add no new privileged administrative override path.
- [x] **Real-Time Integrity Gate**: Design keeps leaderboard retrieval and retry behavior read-only and backend-authoritative for current results, uses no client-owned authority, and leaves authoritative gameplay turn, timer, disconnect, and validation behavior unchanged.
- [x] **Quality Gate**: Design artifacts call for integration tests per user story, contract tests for all externally visible leaderboard outcomes, operational-event review for temporary failures and stale-result suppression, and CI build/test/lint validation, including failure recovery, empty-filter handling, own-rank context, and stale-data suppression paths.
- [x] **Traceability Gate**: Plan, research, quickstart, and contract artifacts explicitly reference UC-29 / SC-29 / AT-29 and the clarification-driven summary-stat, retry, and access-scope rules.
- [x] **Documentation Gate**: Required Phase 0 and Phase 1 artifacts are generated and ready for task generation, with file-header updates, function-level documentation, Storybook, user-facing leaderboard wording, and accessibility-safe terminology impacts identified for changed frontend components and messaging surfaces.

## Complexity Tracking

No constitutional violations requiring justification.
