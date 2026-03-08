# Implementation Plan: Match Players Using ELO

**Branch**: `028-elo-matchmaking` | **Date**: 2026-03-08 | **Spec**: [/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/028-elo-matchmaking/spec.md](/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/028-elo-matchmaking/spec.md)
**Input**: Feature specification from `/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/028-elo-matchmaking/spec.md`

## Summary

Implement UC-28 so eligible ranked players can enter an ELO-based matchmaking queue, be matched against opponents inside an active allowed rating band, prefer the best connection-quality opponent when multiple in-band choices exist, widen the search band over time when no initial match is available, apply provisional matchmaking rules for provisional or unrated players, and recover from match-creation failure by returning selected players to queue with preserved wait progress, while keeping persistent ELO ownership in SQLite-backed account/profile data, leaving Neo4j gameplay validation ownership unchanged, and preserving server-authoritative multiplayer behavior.

## Technical Context

**Language/Version**: JavaScript (Node.js 20 LTS backend), JavaScript/TypeScript (React frontend)  
**Primary Dependencies**: Node.js backend web framework, ranked matchmaking service, account/profile rating retrieval service, session/token validation utilities, match session creation service, real-time notification transport plus reconnect or resync orchestration for queue and assignment updates, React queue-status and matchmaking feedback components, Storybook for constitution-required frontend component documentation  
**Storage**: SQLite-backed account/profile data owns persistent ELO retrieval and provisional or unrated status; matchmaking request, search-band, reservation, and assignment-attempt state are session-domain runtime data; Neo4j ownership for NHL teammate graph validation remains unchanged  
**Testing**: `npm test`, `npm run lint`, and the project build command(s) required by CI, plus integration coverage for UC-28 / SC-28 / AT-28 main and extension flows, contract tests for ranked queue request, ranked-access denial, queue-status polling plus event delivery consistency, queue-notification reconnect or resync recovery, timeout-without-match, timeout re-entry as a fresh request, provisional matchmaking behavior, match-creation failure recovery, duplicate-assignment prevention, and clarified connection-priority behavior within the active ELO band  
**Target Platform**: Linux-hosted browser-based multiplayer web game platform  
**Project Type**: Web application (React frontend + Node.js backend split)  
**Performance Goals**: At least 95% of ranked queue entries with an immediately eligible opponent produce a created match within 15 seconds under normal operation; 100% of matches use opponents who remain inside the active allowed ELO band at assignment time; 100% of simulated match-creation failures return selected players to queue with preserved wait progress within 5 seconds; 0% of overlapping searches assign the same player to more than one active match assignment attempt; 100% of simulated queue-notification disconnects during active requests recover the current canonical queue state within 5 seconds of reconnect without duplicate or contradictory outcomes  
**Constraints**: Backend and frontend remain in separate top-level folders; frontend work must stay in per-component folders with code, tests, and Storybook files; MVC separation must be preserved; ranked ELO matchmaking is limited to authenticated `registered_user` players with eligible competitive profiles; guest sessions remain outside ranked matchmaking scope; connection quality is the tie-breaker only after candidates satisfy the active ELO band, and equal top connection-quality outcomes fall back to the smallest ELO difference among tied candidates; provisional or unrated players prefer provisional opponents first but may match established opponents when provisional rules allow it; no match may be forced after timeout; match creation failure must return players to the same queue request with preserved wait progress and unchanged remaining timeout window, then resume search on the next matchmaking cycle without manual rejoin; queue state must remain available through an authoritative status read path and through real-time notifications that use the same canonical state terms; if notification delivery is interrupted, reconnect or resync must recover the current canonical request state without duplicate or contradictory queue outcomes; player-facing queue messaging must remain accessible and localization-safe; matchmaking must remain server-authoritative and must not mutate player ratings as part of match formation  
**Scale/Scope**: UC-28 / SC-28 / AT-28 only; covers ranked solo-queue head-to-head matchmaking, initial and widened ELO-band search, compatible connection-constraint evaluation, provisional or unrated handling, queue timeout, player notification, match-creation failure recovery, duplicate-assignment prevention, and explicit FR-to-scenario/test traceability

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- [x] **Architecture Gate**: Plan preserves the constitution-mandated React frontend + Node.js backend split, keeps persistent ELO ownership in SQLite-backed account/profile flows, treats matchmaking queue and assignment state as session-domain runtime data, and leaves Neo4j gameplay validation ownership unchanged.
- [x] **Security Gate**: AuthN/AuthZ scope is defined for `registered_user`, `guest_user`, and `admin`; ranked matchmaking is limited to eligible authenticated account holders, `guest_user` is excluded from persistent ranked matchmaking, and secrets handling remains `.env`/secret-store based.
- [x] **Real-Time Integrity Gate**: Matchmaking decisions, player reservation, match creation, and retry or recovery behavior remain server-authoritative; the feature does not alter turn, timer, or move-validation ownership, and queue or assignment notifications are read-only player feedback rather than client-owned authority.
- [x] **Quality Gate**: Required integration tests per user story, contract tests for externally visible ranked matchmaking request and recovery behavior, and CI build/test/lint validation expectations are specified.
- [x] **Traceability Gate**: Requirement coverage remains anchored to [/home/kaidenleslie/ECE493Project/ece493_2026w_group09/UCs/UC-28.md](/home/kaidenleslie/ECE493Project/ece493_2026w_group09/UCs/UC-28.md), [/home/kaidenleslie/ECE493Project/ece493_2026w_group09/SCs/SC-28.md](/home/kaidenleslie/ECE493Project/ece493_2026w_group09/SCs/SC-28.md), and [/home/kaidenleslie/ECE493Project/ece493_2026w_group09/ATs/AT-28.md](/home/kaidenleslie/ECE493Project/ece493_2026w_group09/ATs/AT-28.md).
- [x] **Documentation Gate**: Plan includes research, data model, contract, quickstart, and agent-context update obligations, with Storybook and player-facing queue-guidance impacts called out for changed frontend components.

## Project Structure

### Documentation (this feature)

```text
/home/kaidenleslie/ECE493Project/ece493_2026w_group09/specs/028-elo-matchmaking/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── elo-matchmaking-api.md
└── tasks.md
```

### Source Code (repository root)

```text
/home/kaidenleslie/ECE493Project/ece493_2026w_group09/
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   └── matchmaking/
│   │   │       ├── RankedQueueStatus/
│   │   │       │   ├── RankedQueueStatus.tsx
│   │   │       │   ├── RankedQueueStatus.test.tsx
│   │   │       │   └── RankedQueueStatus.stories.tsx
│   │   │       └── MatchAssignmentNotice/
│   │   │           ├── MatchAssignmentNotice.tsx
│   │   │           ├── MatchAssignmentNotice.test.tsx
│   │   │           └── MatchAssignmentNotice.stories.tsx
│   │   ├── pages/
│   │   │   └── RankedQueuePage.tsx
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

**Structure Decision**: Keep the constitution-mandated web-app split with `frontend/`, `backend/`, and top-level `tests/`. Frontend queue-status and match-assignment feedback remain in per-component folders with code, tests, and Storybook files. Backend request handlers, business services, runtime queue state, persistent rating access, and assignment-notification orchestration remain separated to preserve MVC boundaries. This repository snapshot is planning-focused, so the directories above define intended implementation landing zones rather than confirmed existing folders.

## Phase 0: Research and Decisions

- Completed in `research.md`.
- All Technical Context unknowns are resolved; no `NEEDS CLARIFICATION` items remain.
- Key policy decisions cover SQLite-owned ELO retrieval, server-authoritative ranked queue entry and assignment, connection-quality priority within the active ELO band with tied-quality fallback to closest ELO difference, widening-search and timeout behavior, provisional-opponent preference, preserved wait progress plus unchanged timeout on match-creation failure, duplicate-assignment prevention, and combined status-read plus real-time notification surfaces with deterministic reconnect or resync recovery for queue updates.

## Phase 1: Design and Contracts

- `data-model.md` defines the canonical design entities for ranked matchmaking requests, rating context snapshots, active search policy, match candidates, assignment attempts, and player-visible queue or assignment notifications, including validation rules and state transitions.
- `contracts/elo-matchmaking-api.md` defines externally visible behavior for entering the ranked queue, retrieving queue status, receiving assignment or delay notifications, handling timeout-without-match outcomes, denying ineligible ranked access, recovering canonical queue state after notification interruption, and recovering from match-creation failures without duplicating assignments.
- `quickstart.md` defines step-by-step validation mapped to AT-28 acceptance tests plus clarified policy checks for connection-quality tie-breaking inside the active ELO band, provisional-opponent preference, preserved wait progress plus unchanged timeout after match-creation failure, ranked-access denial, queue-notification reconnect or resync recovery, timeout re-entry as a fresh request, duplicate-assignment suppression, and player-comprehension validation for canonical queue terminology.
- Agent context updated via `.specify/scripts/bash/update-agent-context.sh codex`.

## Phase 2: Planning Readiness

- Planning prerequisites complete for `/speckit.tasks`.
- Constitution gates remain satisfied post-design.
- No unresolved clarifications or gate violations remain.

## Post-Design Constitution Re-Check

- [x] **Architecture Gate**: Design artifacts preserve backend-owned matchmaking evaluation and assignment, frontend-only queue presentation, SQLite-only ownership for persistent rating values, and unchanged Neo4j ownership for NHL graph validation.
- [x] **Security Gate**: Contracts explicitly scope ranked queue entry to eligible authenticated account holders, preserve `guest_user` exclusion from ranked matchmaking, and add no new privileged `admin` matchmaking override path.
- [x] **Real-Time Integrity Gate**: Design keeps queue entry, candidate reservation, assignment, recovery, and queued reconnect or resync behavior server-authoritative, uses notifications only for player feedback, and leaves authoritative gameplay turn, timer, and move-validation behavior unchanged.
- [x] **Quality Gate**: Design artifacts call for integration tests per user story, contract tests for all externally visible ranked matchmaking outcomes, and CI build/test/lint validation, including ranked-access denial, reconnect or resync recovery, timeout re-entry, timeout, provisional, duplicate-assignment, and match-creation-failure recovery paths.
- [x] **Traceability Gate**: Plan, research, quickstart, and contract artifacts explicitly reference UC-28 / SC-28 / AT-28 and the clarification-driven connection-priority, provisional-preference, and preserved-wait-progress rules.
- [x] **Documentation Gate**: Required Phase 0 and Phase 1 artifacts are generated and ready for task generation, with Storybook, player-facing queue-guidance, localization-safe terminology, and reconnect or resync guidance impacts identified for changed frontend components and end-user messaging surfaces.

## Complexity Tracking

No constitutional violations requiring justification.
